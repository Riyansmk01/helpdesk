import express, { Request, Response, NextFunction } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureSeeded } from './prisma/seed.ts';
import { INDO_DAYS } from './src/utils/dateUtils.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rawDbUrl = process.env.DATABASE_URL?.trim() || '';
const normalizedDbUrl =
  rawDbUrl.includes(':6543') && !rawDbUrl.includes('pgbouncer=true')
    ? `${rawDbUrl}${rawDbUrl.includes('?') ? '&' : '?'}pgbouncer=true`
    : rawDbUrl;

const prisma = normalizedDbUrl
  ? new PrismaClient({ datasources: { db: { url: normalizedDbUrl } } })
  : new PrismaClient();
const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 3000;
const AUTH_SECRET = process.env.AUTH_SECRET || 'helpdesk-it-dev-secret-change-in-production';
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
const GROQ_API_KEY = process.env.GROQ_API_KEY?.trim() || '';
const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';
const SESSION_COOKIE_NAME = 'helpdesk_session';

app.use(
  express.json({
    limit: '5mb',
    verify: (req, _res, buf) => {
      (req as AuthedRequest & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  })
);

// --- Session Token Helpers (HMAC-SHA256 Signed HttpOnly Cookie) ---
interface SessionPayload {
  id: string;
  username: string;
  email?: string | null;
  name: string;
  role: 'admin' | 'operator' | 'user';
  exp: number;
}

function isStaffRole(role?: string | null): boolean {
  return role === 'admin' || role === 'operator';
}

function setSessionCookie(
  res: Response,
  user: { id: string; username: string; email?: string | null; name: string; role: string },
  remember = true
) {
  const normalizedRole: 'admin' | 'operator' | 'user' =
    user.role === 'admin' ? 'admin' : user.role === 'operator' ? 'operator' : 'user';
  const maxAgeMs = remember ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const token = signSessionToken({
    id: user.id,
    username: user.username,
    email: user.email || null,
    name: user.name,
    role: normalizedRole,
    exp: Date.now() + maxAgeMs,
  });

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    ...(remember ? { maxAge: maxAgeMs } : {}),
  });
}

function signSessionToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      map[k] = v;
    }
  }
  return map;
}

interface AuthedRequest extends Request {
  user?: SessionPayload | null;
}

function attachAuthUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const token = cookieToken || bearerToken;
  req.user = token ? verifySessionToken(token) : null;
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sesi login tidak valid atau telah berakhir. Silakan masuk terlebih dahulu.' });
  }
  next();
}

function requireStaff(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sesi login tidak valid atau telah berakhir. Silakan masuk terlebih dahulu.' });
  }
  if (!isStaffRole(req.user.role)) {
    return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus Petugas atau Administrator.' });
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Autentikasi diperlukan.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus Administrator.' });
  }
  next();
}

app.use(attachAuthUser);

// Ensure master seed runs lazily on serverless cold-starts (skip non-DB & health routes)
let seedInitPromise: Promise<void> | null = null;
app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
  if (
    req.path === '/health' ||
    req.path === '/events' ||
    req.path === '/auth/google/status' ||
    req.path === '/auth/google'
  ) {
    return next();
  }
  try {
    if (!seedInitPromise) {
      seedInitPromise = ensureSeeded(prisma).catch((err) => {
        seedInitPromise = null;
        throw err;
      });
    }
    await seedInitPromise;
    next();
  } catch (err: any) {
    console.error('Database initialization error:', err);
    return res.status(500).json({
      error:
        'Database belum siap/terhubung. Pastikan DATABASE_URL (PostgreSQL Supabase) sudah disetel dengan benar.',
      detail: err?.message || String(err),
    });
  }
});

// --- REALTIME SERVER-SENT EVENTS (SSE) ---
const sseClients = new Set<Response>();

function broadcastRealtime(event: string, data: Record<string, unknown> = {}) {
  const payload = `event: ${event}\ndata: ${JSON.stringify({ ...data, at: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

app.get('/api/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ at: Date.now() })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) return { skipped: true as const };

  const from = process.env.RESEND_FROM_EMAIL?.trim() || 'Helpdesk IT <helpdesk@himatifpolkam.com>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      ...(params.text ? { text: params.text } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`Resend HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

// Optional Webhook & Resend Email Notification Helper
async function dispatchNotificationWebhook(event: string, ticket: any) {
  const contact = String(ticket?.reporterContact || '').trim();
  if (contact.includes('@') && process.env.RESEND_API_KEY?.trim()) {
    const isCompleted = event === 'ticket.completed';
    const subject = isCompleted
      ? `[Helpdesk IT] Tiket ${ticket.ticketNumber} Selesai Ditangani`
      : `[Helpdesk IT] Tiket Pengaduan ${ticket.ticketNumber} Diterima`;
    const html = `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#18181b">
        <h2 style="color:#6d28d9;margin-bottom:8px">${escapeHtml(subject)}</h2>
        <p>Halo <strong>${escapeHtml(ticket.reporterName)}</strong>,</p>
        <p>${
          isCompleted
            ? 'Pengaduan IT Anda telah selesai ditangani. Silakan masuk ke portal Helpdesk untuk melihat ringkasan dan memberi penilaian kepuasan.'
            : 'Pengaduan IT Anda telah masuk ke antrean real-time Helpdesk IT.'
        }</p>
        <table style="border-collapse:collapse;width:100%;margin:12px 0;font-size:14px">
          <tr><td style="padding:6px 0;color:#71717a">No. Tiket</td><td><strong>${escapeHtml(ticket.ticketNumber)}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#71717a">Keluhan</td><td>${escapeHtml(ticket.problemTitle)}</td></tr>
          <tr><td style="padding:6px 0;color:#71717a">Status</td><td><strong>${escapeHtml(ticket.status)}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#71717a">Teknisi</td><td>${escapeHtml(ticket.technicianName || 'Belum Ditugaskan')}</td></tr>
        </table>
      </div>`;
    sendResendEmail({ to: contact, subject, html }).catch((err) => {
      console.warn('Resend ticket notification warning:', err?.message || err);
    });
  }

  const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL;
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        timestamp: new Date().toISOString(),
        ticket: {
          ticketNumber: ticket.ticketNumber,
          status: ticket.status,
          priority: ticket.priority,
          category: ticket.category,
          problemTitle: ticket.problemTitle,
          reporterName: ticket.reporterName,
          reporterDept: ticket.reporterDept,
          reporterContact: ticket.reporterContact,
          technicianName: ticket.technicianName,
        },
      }),
    });
  } catch (err) {
    console.warn('Webhook dispatch warning:', err);
  }
}

// Initialize Google GenAI & Groq AI availability
const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || '';
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;
const hasAnyAi = Boolean(ai || GROQ_API_KEY);

async function generateNextTicketNumber(year: number, month: number): Promise<string> {
  const prefix = `TKT-${year}${String(month).padStart(2, '0')}-`;
  const existing = await prisma.ticket.findMany({
    where: { ticketNumber: { startsWith: prefix } },
    select: { ticketNumber: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = row.ticketNumber.slice(prefix.length);
    const num = parseInt(suffix, 10);
    if (!isNaN(num) && num > maxSeq) maxSeq = num;
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

async function computeGlobalQueueMap(): Promise<Map<string, number>> {
  const openTickets = await prisma.ticket.findMany({
    where: { deletedAt: null, status: { not: 'Selesai' } },
    orderBy: [{ createdAt: 'asc' }],
    select: { id: true },
  });
  const map = new Map<string, number>();
  openTickets.forEach((t, idx) => map.set(t.id, idx + 1));
  return map;
}

// --- AUTHENTICATED COMPLAINT SUBMISSION ---
app.post('/api/complaints', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const {
      reporterName,
      reporterDept,
      reporterContact,
      category,
      subCategory,
      problemTitle,
      problemDescription,
      attachmentName,
      attachmentData,
    } = req.body;

    if (
      !reporterName?.trim() ||
      !reporterDept?.trim() ||
      !category?.trim() ||
      !subCategory?.trim() ||
      !problemTitle?.trim() ||
      !problemDescription?.trim()
    ) {
      return res.status(400).json({
        error: 'Semua kolom wajib diisi: Nama, Unit, Kategori, Subkategori, Judul, dan Deskripsi.',
      });
    }

    if (attachmentData && typeof attachmentData === 'string') {
      if (!attachmentData.startsWith('data:image/')) {
        return res.status(400).json({ error: 'Lampiran harus berupa file gambar yang valid (PNG/JPG/WEBP).' });
      }
      if (attachmentData.length > 3 * 1024 * 1024) {
        return res.status(400).json({ error: 'Ukuran gambar lampiran melebihi batas maksimal 2 MB.' });
      }
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayName = INDO_DAYS[now.getDay()];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
    const ticketNumber = await generateNextTicketNumber(year, month);

    const kop = await prisma.kopSurat.findUnique({ where: { id: 'default' } });

    const created = await prisma.ticket.create({
      data: {
        ticketNumber,
        date: dateStr,
        dayName,
        time: timeStr,
        reporterName: reporterName.trim(),
        reporterDept: reporterDept.trim(),
        reporterContact: reporterContact?.trim() || null,
        category: category.trim(),
        subCategory: subCategory.trim(),
        priority: 'Sedang',
        problemTitle: problemTitle.trim(),
        problemDescription: problemDescription.trim(),
        attachmentName: attachmentName?.trim() || null,
        attachmentData: attachmentData || null,
        technicianName: 'Belum Ditugaskan',
        durationMinutes: 0,
        durationFormatted: '-',
        rootCause: '',
        actionTaken: '',
        preventiveAction: '',
        status: 'Baru',
        resolutionDate: null,
        institutionContext: kop?.unit_kerja || 'Unit Kerja TI',
        assignedToId: null,
        createdById: req.user?.id || null,
        source: 'complaint',
        histories: {
          create: {
            actorName: reporterName.trim(),
            action: 'Tiket Dibuat',
            detail: `Pengaduan baru dikirim (${category.trim()} / ${subCategory.trim()})`,
          },
        },
      },
    });

    const queueMap = await computeGlobalQueueMap();
    dispatchNotificationWebhook('ticket.created', created);
    broadcastRealtime('tickets:changed', { ticketId: created.id, action: 'created' });

    return res.status(201).json({
      message: `Pengaduan berhasil dikirim dengan nomor tiket ${created.ticketNumber}.`,
      ticket: {
        ...created,
        attachmentData: null,
        hasAttachment: Boolean(created.attachmentData),
        queueNumber: queueMap.get(created.id) ?? null,
      },
    });
  } catch (err: any) {
    console.error('Error creating public complaint:', err);
    return res.status(500).json({ error: 'Gagal menyimpan pengaduan ke database.' });
  }
});

// --- TICKETS READ (Strict Privacy: non-staff only receive their own tickets; omits attachmentData on list) ---
app.get('/api/tickets', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { year, month, source, includeDeleted } = req.query;
    const isStaff = isStaffRole(req.user?.role);
    const currentUserId = req.user!.id;
    const showDeletedOnly = includeDeleted === 'true' && req.user?.role === 'admin';

    const where: any = {
      deletedAt: showDeletedOnly ? { not: null } : null,
      ...(!isStaff ? { createdById: currentUserId } : {}),
    };

    if (year) {
      if (month && month !== 'all' && month !== '0') {
        where.date = { startsWith: `${year}-${String(month).padStart(2, '0')}` };
      } else {
        where.date = { startsWith: `${year}-` };
      }
    }

    if (source === 'real' && isStaff) {
      where.source = { in: ['complaint', 'manual'] };
    } else if (source === 'ai' && isStaff) {
      where.source = { in: ['gemini-ai', 'fallback', 'seed'] };
    }

    // Omit attachmentData from list query for high performance
    const rawTickets = await prisma.ticket.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        ticketNumber: true,
        date: true,
        dayName: true,
        time: true,
        reporterName: true,
        reporterDept: true,
        reporterContact: isStaff,
        category: true,
        subCategory: true,
        priority: true,
        problemTitle: true,
        problemDescription: true,
        attachmentName: true,
        technicianName: true,
        assignedToId: true,
        createdById: Boolean(currentUserId),
        durationMinutes: true,
        durationFormatted: true,
        rootCause: isStaff,
        actionTaken: isStaff,
        preventiveAction: isStaff,
        status: true,
        resolutionDate: true,
        institutionContext: true,
        csatRating: true,
        csatComment: true,
        source: true,
        deletedAt: true,
        createdAt: true,
      },
    });

    const queueMap = showDeletedOnly ? new Map<string, number>() : await computeGlobalQueueMap();

    const tickets = rawTickets.map((t: any) => ({
      ...t,
      hasAttachment: Boolean(t.attachmentName),
      attachmentData: null,
      queueNumber: queueMap.get(t.id) ?? null,
    }));

    return res.json({ tickets });
  } catch (err) {
    console.error('Error fetching tickets from Prisma:', err);
    return res.status(500).json({ error: 'Gagal membaca data tiket dari database.' });
  }
});

// Lazy-load single ticket detail (Strict Privacy: owner or staff only)
app.get('/api/tickets/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const isStaff = isStaffRole(req.user?.role);

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        comments: {
          where: isStaff ? undefined : { isInternal: false },
          orderBy: { createdAt: 'asc' },
        },
        histories: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!ticket || (ticket.deletedAt && req.user?.role !== 'admin')) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }

    const isOwner = Boolean(ticket.createdById && ticket.createdById === req.user!.id);
    if (!isStaff && !isOwner) {
      return res.status(403).json({
        error: 'Akses ditolak. Tiket ini bersifat privat dan hanya dapat diakses oleh pemiliknya atau petugas.',
      });
    }

    const queueMap = ticket.deletedAt ? new Map<string, number>() : await computeGlobalQueueMap();

    return res.json({
      ticket: {
        ...ticket,
        rootCause: isStaff ? ticket.rootCause : '',
        preventiveAction: isStaff ? ticket.preventiveAction : '',
        actionTaken: isStaff
          ? ticket.actionTaken
          : ticket.status === 'Selesai'
          ? ticket.actionTaken || `Penanganan telah diselesaikan oleh ${ticket.technicianName}.`
          : '',
        hasAttachment: Boolean(ticket.attachmentData || ticket.attachmentName),
        queueNumber: queueMap.get(ticket.id) ?? null,
      },
    });
  } catch (err) {
    console.error('Error fetching ticket detail:', err);
    return res.status(500).json({ error: 'Gagal memuat detail tiket.' });
  }
});

// --- STAFF-ONLY TICKET MUTATIONS ---
app.post('/api/tickets', requireStaff, async (req: AuthedRequest, res: Response) => {
  try {
    const newTicket = req.body;
    if (!newTicket || !newTicket.problemTitle || !newTicket.reporterName) {
      return res.status(400).json({ error: 'Data tiket tidak lengkap.' });
    }

    const dateParts = (newTicket.date || '').split('-');
    const yr = Number(dateParts[0]) || new Date().getFullYear();
    const mo = Number(dateParts[1]) || new Date().getMonth() + 1;

    let ticketNumber = newTicket.ticketNumber?.trim();
    if (!ticketNumber) {
      ticketNumber = await generateNextTicketNumber(yr, mo);
    } else {
      const exists = await prisma.ticket.findUnique({ where: { ticketNumber } });
      if (exists) {
        ticketNumber = await generateNextTicketNumber(yr, mo);
      }
    }

    const created = await prisma.ticket.create({
      data: {
        id: newTicket.id || undefined,
        ticketNumber,
        date: newTicket.date || `${yr}-${String(mo).padStart(2, '0')}-01`,
        dayName: newTicket.dayName || 'Senin',
        time: newTicket.time || '09:00 WIB',
        reporterName: newTicket.reporterName,
        reporterDept: newTicket.reporterDept || 'Umum',
        reporterContact: newTicket.reporterContact || null,
        category: newTicket.category || 'Jaringan & Internet',
        subCategory: newTicket.subCategory || '',
        priority: newTicket.priority || 'Sedang',
        problemTitle: newTicket.problemTitle,
        problemDescription: newTicket.problemDescription || '',
        technicianName: newTicket.technicianName || 'Tim Support IT',
        assignedToId: newTicket.assignedToId || null,
        durationMinutes: Number(newTicket.durationMinutes) || 0,
        durationFormatted: newTicket.durationFormatted || '-',
        rootCause: newTicket.rootCause || '',
        actionTaken: newTicket.actionTaken || '',
        preventiveAction: newTicket.preventiveAction || '',
        status: newTicket.status || 'Selesai',
        resolutionDate: newTicket.resolutionDate || null,
        institutionContext: newTicket.institutionContext || null,
        source: newTicket.source || 'manual',
        histories: {
          create: {
            actorName: req.user?.name || 'Petugas',
            action: 'Tiket Ditambahkan Manual',
            detail: `Status: ${newTicket.status || 'Selesai'} • Prioritas: ${newTicket.priority || 'Sedang'}`,
          },
        },
      },
    });

    broadcastRealtime('tickets:changed', { ticketId: created.id, action: 'created' });

    return res.status(201).json({
      message: 'Tiket berhasil disimpan ke database.',
      ticket: created,
    });
  } catch (err: any) {
    console.error('Error creating ticket in Prisma:', err);
    return res.status(500).json({ error: err.message || 'Gagal menyimpan tiket ke database.' });
  }
});

app.put('/api/tickets/:id', requireStaff, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const updatedData = req.body;

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan di database.' });
    }

    const nextStatus = updatedData.status ?? existing.status;
    const nextPriority = updatedData.priority ?? existing.priority;
    const nextTech = updatedData.technicianName ?? existing.technicianName;

    const changes: string[] = [];
    if (nextStatus !== existing.status) changes.push(`Status: ${existing.status} → ${nextStatus}`);
    if (nextPriority !== existing.priority) changes.push(`Prioritas: ${existing.priority} → ${nextPriority}`);
    if (nextTech !== existing.technicianName) changes.push(`Teknisi: ${existing.technicianName} → ${nextTech}`);

    let resolutionDate = updatedData.resolutionDate !== undefined ? updatedData.resolutionDate : existing.resolutionDate;
    if (nextStatus === 'Selesai' && existing.status !== 'Selesai' && !updatedData.resolutionDate) {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const hh = String(now.getHours()).padStart(2, '0');
      const min = String(now.getMinutes()).padStart(2, '0');
      resolutionDate = `${yyyy}-${mm}-${dd} ${hh}:${min} WIB`;
    }

    const updated = await prisma.ticket.update({
      where: { id },
      data: {
        ticketNumber: updatedData.ticketNumber ?? existing.ticketNumber,
        date: updatedData.date ?? existing.date,
        dayName: updatedData.dayName ?? existing.dayName,
        time: updatedData.time ?? existing.time,
        reporterName: updatedData.reporterName ?? existing.reporterName,
        reporterDept: updatedData.reporterDept ?? existing.reporterDept,
        reporterContact:
          updatedData.reporterContact !== undefined
            ? updatedData.reporterContact
            : existing.reporterContact,
        category: updatedData.category ?? existing.category,
        subCategory: updatedData.subCategory ?? existing.subCategory,
        priority: nextPriority,
        problemTitle: updatedData.problemTitle ?? existing.problemTitle,
        problemDescription: updatedData.problemDescription ?? existing.problemDescription,
        technicianName: nextTech,
        assignedToId: updatedData.assignedToId !== undefined ? updatedData.assignedToId : existing.assignedToId,
        durationMinutes:
          updatedData.durationMinutes !== undefined
            ? Number(updatedData.durationMinutes)
            : existing.durationMinutes,
        durationFormatted: updatedData.durationFormatted ?? existing.durationFormatted,
        rootCause: updatedData.rootCause ?? existing.rootCause,
        actionTaken: updatedData.actionTaken ?? existing.actionTaken,
        preventiveAction: updatedData.preventiveAction ?? existing.preventiveAction,
        status: nextStatus,
        resolutionDate,
        institutionContext:
          updatedData.institutionContext !== undefined
            ? updatedData.institutionContext
            : existing.institutionContext,
        histories:
          changes.length > 0
            ? {
                create: {
                  actorName: req.user?.name || 'Petugas',
                  action: 'Pembaruan Tiket',
                  detail: changes.join(' | '),
                },
              }
            : {
                create: {
                  actorName: req.user?.name || 'Petugas',
                  action: 'Edit Rincian Tiket',
                  detail: 'Memperbarui catatan analisis atau detail tiket.',
                },
              },
      },
    });

    if (nextStatus === 'Selesai' && existing.status !== 'Selesai') {
      dispatchNotificationWebhook('ticket.completed', updated);
    }
    broadcastRealtime('tickets:changed', { ticketId: updated.id, action: 'updated' });

    return res.json({
      message: 'Tiket berhasil diperbarui di database.',
      ticket: updated,
    });
  } catch (err: any) {
    console.error('Error updating ticket in Prisma:', err);
    return res.status(500).json({ error: 'Gagal memperbarui tiket di database.' });
  }
});

// Soft delete ticket
app.delete('/api/tickets/:id', requireStaff, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.ticket.findUnique({ where: { id } });

    if (!existing || existing.deletedAt) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }

    await prisma.ticket.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        histories: {
          create: {
            actorName: req.user?.name || 'Petugas',
            action: 'Dipindahkan ke Arsip Terhapus',
            detail: `Tiket ${existing.ticketNumber} dihapus (soft delete).`,
          },
        },
      },
    });
    broadcastRealtime('tickets:changed', { ticketId: id, action: 'deleted' });
    return res.json({ message: 'Tiket dipindahkan ke arsip terhapus.' });
  } catch (err) {
    console.error('Error soft-deleting ticket in Prisma:', err);
    return res.status(500).json({ error: 'Gagal menghapus tiket.' });
  }
});

// Restore soft-deleted ticket (Admin only)
app.post('/api/tickets/:id/restore', requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }
    const restored = await prisma.ticket.update({
      where: { id },
      data: {
        deletedAt: null,
        histories: {
          create: {
            actorName: req.user?.name || 'Admin',
            action: 'Tiket Dipulihkan',
            detail: `Tiket ${existing.ticketNumber} dipulihkan dari arsip terhapus.`,
          },
        },
      },
    });
    broadcastRealtime('tickets:changed', { ticketId: id, action: 'restored' });
    return res.json({ message: 'Tiket berhasil dipulihkan.', ticket: restored });
  } catch (err) {
    console.error('Error restoring ticket:', err);
    return res.status(500).json({ error: 'Gagal memulihkan tiket.' });
  }
});

// Permanent delete (Admin only)
app.delete('/api/tickets/:id/permanent', requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }
    await prisma.ticket.delete({ where: { id } });
    broadcastRealtime('tickets:changed', { ticketId: id, action: 'purged' });
    return res.json({ message: 'Tiket dihapus permanen dari database.' });
  } catch (err) {
    console.error('Error permanently deleting ticket:', err);
    return res.status(500).json({ error: 'Gagal menghapus tiket secara permanen.' });
  }
});

// --- TICKET COMMENTS (Owner or Staff only) ---
app.post('/api/tickets/:id/comments', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const ticketId = String(req.params.id);
    const { message, isInternal } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Isi komentar tidak boleh kosong.' });
    }

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket || ticket.deletedAt) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }

    const isStaff = isStaffRole(req.user?.role);
    if (!isStaff && ticket.createdById !== req.user!.id) {
      return res.status(403).json({ error: 'Anda tidak berhak memberi komentar pada tiket milik pengguna lain.' });
    }

    const internalFlag = isStaff ? Boolean(isInternal) : false;
    const finalAuthor = req.user!.name;
    const finalRole = req.user!.role;

    const comment = await prisma.ticketComment.create({
      data: {
        ticketId,
        authorName: finalAuthor,
        authorRole: finalRole,
        message: message.trim(),
        isInternal: internalFlag,
      },
    });

    await prisma.ticketHistory.create({
      data: {
        ticketId,
        actorName: finalAuthor,
        action: internalFlag ? 'Catatan Internal Ditambahkan' : 'Komentar Baru',
        detail: message.trim().slice(0, 120),
      },
    });

    broadcastRealtime('tickets:changed', { ticketId, action: 'commented' });
    return res.status(201).json({ comment });
  } catch (err) {
    console.error('Error creating ticket comment:', err);
    return res.status(500).json({ error: 'Gagal menyimpan komentar.' });
  }
});

// --- AI TICKET ANALYZER (Groq + Gemini with automatic fallback, Staff Only) ---
async function analyzeWithGroq(prompt: string) {
  if (!GROQ_API_KEY) return null;
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      response_format: { type: 'json_object' },
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content:
            'Balas HANYA dalam JSON valid dengan key persis: akarMasalah, solusiTeknis, tindakanPencegahan, estimasiWaktu, tingkatKesulitan ("Mudah"|"Menengah"|"Kompleks"), rekomendasiEskalasi (semua string bahasa Indonesia).',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Groq returned empty content');
  const raw = JSON.parse(content) as Record<string, unknown>;
  const asText = (v: unknown) => (Array.isArray(v) ? v.map(String).join('\n') : String(v ?? ''));
  return {
    akarMasalah: asText(raw.akarMasalah),
    solusiTeknis: asText(raw.solusiTeknis),
    tindakanPencegahan: asText(raw.tindakanPencegahan),
    estimasiWaktu: asText(raw.estimasiWaktu) || '45 Menit',
    tingkatKesulitan: asText(raw.tingkatKesulitan) || 'Menengah',
    rekomendasiEskalasi: asText(raw.rekomendasiEskalasi),
    source: 'groq-ai',
    model: GROQ_MODEL,
  };
}

async function analyzeWithGemini(prompt: string) {
  if (!ai) return null;
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          akarMasalah: { type: Type.STRING },
          solusiTeknis: { type: Type.STRING },
          tindakanPencegahan: { type: Type.STRING },
          estimasiWaktu: { type: Type.STRING },
          tingkatKesulitan: { type: Type.STRING },
          rekomendasiEskalasi: { type: Type.STRING },
        },
        required: ['akarMasalah', 'solusiTeknis', 'tindakanPencegahan', 'estimasiWaktu', 'tingkatKesulitan'],
      },
    },
  });
  return { ...JSON.parse(response.text || '{}'), source: 'gemini-ai', model: GEMINI_MODEL };
}

app.post('/api/analyze-ticket', requireStaff, async (req: Request, res: Response) => {
  const { problemTitle, problemDescription, category, priority } = req.body;

  if (!problemTitle && !problemDescription) {
    return res.status(400).json({ error: 'Judul atau deskripsi masalah harus diisi.' });
  }

  const prompt = `Sebagai seorang IT Incident Response Specialist & Senior Technical Architect, analisislah deskripsi aduan gangguan IT berikut dan berikan solusi teknis terstruktur secara otomatis.

Data Tiket Aduan:
- Judul Gangguan: ${problemTitle || '-'}
- Kategori: ${category || 'Umum'}
- Tingkat Urgensi: ${priority || 'Sedang'}
- Deskripsi Gangguan Lengkap: ${problemDescription || '-'}

Instruksi Output (Bahasa Indonesia praktis siap eksekusi):
1. akarMasalah
2. solusiTeknis (step-by-step termasuk CLI/tool jika relevan)
3. tindakanPencegahan
4. estimasiWaktu
5. tingkatKesulitan ('Mudah' / 'Menengah' / 'Kompleks')
6. rekomendasiEskalasi`;

  if (GROQ_API_KEY) {
    try {
      const groqResult = await analyzeWithGroq(prompt);
      if (groqResult) return res.json(groqResult);
    } catch (err: any) {
      console.warn('Groq AI error, trying fallback:', err?.message || err);
    }
  }

  if (ai) {
    try {
      const geminiResult = await analyzeWithGemini(prompt);
      if (geminiResult) return res.json(geminiResult);
    } catch (err: any) {
      console.warn('Gemini AI error, falling back to template:', err?.message || err);
    }
  }

  return res.json({
    solusiTeknis: `1. Lakukan diagnosa konektivitas dan log sistem terkait ${category || 'gangguan'}.\n2. Verifikasi status servis background dan hak akses pengguna.\n3. Uji coba perbaikan sebelum merilis ulang layanan produksi.`,
    akarMasalah: `Ketidaksesuaian konfigurasi atau gangguan pada komponen/layanan ${category || 'IT'}.`,
    tindakanPencegahan: 'Terapkan monitoring otomatis dan review berkala SOP operasional.',
    estimasiWaktu: '45 Menit',
    tingkatKesulitan: 'Menengah',
    rekomendasiEskalasi: 'Eskalasi ke Network/System Administrator jika tidak terselesaikan dalam 60 menit.',
    source: 'fallback',
  });
});

// --- RBAC AUTHENTICATION (bcrypt + Google OAuth / Supabase Auth + HttpOnly Signed Cookie) ---
function getGoogleOAuthConfig(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const explicitRedirect = process.env.GOOGLE_REDIRECT_URI?.trim() || '';
  const redirectUri =
    explicitRedirect || `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
  const isSupabaseCallback = redirectUri.includes('/auth/v1/callback');
  return {
    enabled: Boolean(clientId && clientSecret && !isSupabaseCallback),
    clientId,
    clientSecret,
    redirectUri,
  };
}

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL?.trim() || '').replace(/\/+$/, '');
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || '';
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() || '';
  return {
    enabled: Boolean(url && (publishableKey || secretKey)),
    url,
    publishableKey,
    secretKey,
  };
}

async function isSupabaseGoogleEnabled(): Promise<boolean> {
  const supa = getSupabaseConfig();
  if (!supa.enabled) return false;
  try {
    const res = await fetch(`${supa.url}/auth/v1/settings`, {
      headers: { apikey: supa.publishableKey || supa.secretKey },
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(json.external?.google);
  } catch {
    return false;
  }
}

async function findOrCreateGoogleUser(params: {
  email: string;
  googleId: string;
  name?: string;
}) {
  const email = params.email.trim().toLowerCase();
  const googleId = params.googleId.trim();

  let account = await prisma.user.findFirst({
    where: { OR: [{ googleId }, { email }] },
  });

  if (account && isStaffRole(account.role)) {
    return { error: 'admin_requires_password' as const };
  }

  if (!account) {
    const baseUsername =
      email
        .split('@')[0]
        .replace(/[^a-z0-9._-]/g, '')
        .slice(0, 24) || 'user';
    let uniqueUsername = baseUsername;
    const existingByUsername = await prisma.user.findUnique({ where: { username: uniqueUsername } });
    if (existingByUsername) {
      uniqueUsername = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
    }

    account = await prisma.user.create({
      data: {
        username: uniqueUsername,
        email,
        googleId,
        authProvider: 'google',
        name: params.name?.trim() || uniqueUsername,
        password: bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10),
        role: 'user',
      },
    });
  } else if (!account.googleId) {
    account = await prisma.user.update({
      where: { id: account.id },
      data: { googleId, authProvider: 'google' },
    });
  }

  return { account };
}

app.get('/api/auth/google/status', async (req: Request, res: Response) => {
  const supa = getSupabaseConfig();
  if (supa.enabled) {
    const supaGoogle = await isSupabaseGoogleEnabled();
    if (supaGoogle) {
      return res.json({
        enabled: true,
        mode: 'supabase',
        supabaseConfigured: true,
      });
    }
  }
  const cfg = getGoogleOAuthConfig(req);
  if (cfg.enabled) {
    return res.json({ enabled: true, mode: 'direct', supabaseConfigured: supa.enabled });
  }
  return res.json({ enabled: false, mode: 'none', supabaseConfigured: supa.enabled });
});

app.get('/api/auth/google', async (req: Request, res: Response) => {
  const supa = getSupabaseConfig();
  if (supa.enabled) {
    const supaGoogle = await isSupabaseGoogleEnabled();
    if (supaGoogle) {
      const redirectTo = `${req.protocol}://${req.get('host')}/login`;
      return res.redirect(
        `${supa.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`
      );
    }
  }

  const cfg = getGoogleOAuthConfig(req);
  if (cfg.enabled) {
    const state = crypto.randomBytes(16).toString('hex');
    res.cookie('oauth_state', state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: Boolean(process.env.VERCEL),
      path: '/',
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  return res.redirect(
    `/login?googleError=${supa.enabled ? 'supabase_google_disabled' : 'not_configured'}`
  );
});

function safeTimingCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

function verifySupabaseHookRequest(req: AuthedRequest & { rawBody?: string }, secret: string): boolean {
  const authHeader = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const hookHeader = String(
    req.headers['x-supabase-hook-secret'] || req.headers['x-hook-secret'] || ''
  ).trim();
  if ((authHeader && safeTimingCompare(authHeader, secret)) || (hookHeader && safeTimingCompare(hookHeader, secret))) {
    return true;
  }

  // Standard Webhooks verification (used by Supabase Auth "Send Email" Hooks)
  const msgId = String(req.headers['webhook-id'] || '');
  const timestamp = String(req.headers['webhook-timestamp'] || '');
  const sigHeader = String(req.headers['webhook-signature'] || '');
  if (!msgId || !timestamp || !sigHeader || !req.rawBody) return false;

  const normalizedSecret = secret.replace(/^v1,whsec_/, '').replace(/^whsec_/, '');
  const keyBuf = secret.includes('whsec_')
    ? Buffer.from(normalizedSecret, 'base64')
    : Buffer.from(secret, 'utf8');
  const expectedSig = crypto
    .createHmac('sha256', keyBuf)
    .update(`${msgId}.${timestamp}.${req.rawBody}`)
    .digest('base64');

  return sigHeader
    .split(/\s+/)
    .map((part) => part.replace(/^v1,/, '').trim())
    .some((sig) => sig.length > 0 && safeTimingCompare(sig, expectedSig));
}

async function handleSupabaseAuthEmailHook(req: AuthedRequest & { rawBody?: string }, res: Response) {
  try {
    const hookSecret = process.env.SUPABASE_HOOK_SECRET?.trim() || '';
    if (!hookSecret) {
      return res.status(503).json({ error: 'SUPABASE_HOOK_SECRET belum dikonfigurasi.' });
    }
    if (!verifySupabaseHookRequest(req, hookSecret)) {
      return res.status(401).json({ error: 'Signature atau secret Supabase Hook tidak valid.' });
    }

    const email = String(req.body?.user?.email || '').trim();
    const emailData = req.body?.email_data || {};
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Email penerima tidak valid.' });
    }

    const actionType = String(emailData.email_action_type || 'signup');
    const token = String(emailData.token || '');
    const tokenHash = String(emailData.token_hash || '');
    const supaBase = (emailData.site_url || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
    const redirectTo = String(emailData.redirect_to || '');
    const verifyUrl = tokenHash && supaBase
      ? `${supaBase}/auth/v1/verify?token=${encodeURIComponent(tokenHash)}&type=${encodeURIComponent(actionType)}${
          redirectTo ? `&redirect_to=${encodeURIComponent(redirectTo)}` : ''
        }`
      : '';

    const subjectMap: Record<string, string> = {
      signup: 'Verifikasi Akun Helpdesk IT',
      recovery: 'Reset Kata Sandi Akun Helpdesk IT',
      magiclink: 'Tautan Masuk Helpdesk IT',
      email_change: 'Konfirmasi Perubahan Email Helpdesk IT',
      invite: 'Undangan Bergabung Helpdesk IT',
    };
    const subject = subjectMap[actionType] || 'Notifikasi Autentikasi Helpdesk IT';

    const html = `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#18181b">
        <h2 style="color:#6d28d9">${escapeHtml(subject)}</h2>
        <p>Gunakan tautan atau kode verifikasi di bawah ini untuk melanjutkan proses autentikasi akun Helpdesk IT Anda:</p>
        ${
          verifyUrl
            ? `<p style="margin:20px 0"><a href="${escapeHtml(verifyUrl)}" style="background:#6d28d9;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block">Verifikasi Sekarang</a></p>`
            : ''
        }
        ${
          token
            ? `<p>Kode OTP Verifikasi: <strong style="font-size:18px;letter-spacing:2px;color:#6d28d9">${escapeHtml(token)}</strong></p>`
            : ''
        }
        <p style="font-size:12px;color:#71717a">Abaikan email ini jika Anda tidak merasa melakukan permintaan ini.</p>
      </div>`;

    await sendResendEmail({ to: email, subject, html });
    return res.status(200).json({});
  } catch (err: any) {
    console.error('Supabase email hook error:', err);
    return res.status(500).json({ error: err?.message || 'Gagal mengirim email verifikasi.' });
  }
}

app.post('/api/webhooks/supabase-auth-email', handleSupabaseAuthEmailHook);
app.post('/api/auth/supabase-email-hook', handleSupabaseAuthEmailHook);

app.post('/api/auth/supabase-session', async (req: Request, res: Response) => {
  try {
    const supa = getSupabaseConfig();
    const accessToken = String(req.body?.accessToken || '').trim();
    if (!supa.enabled || !accessToken) {
      return res.status(400).json({ error: 'Token sesi Supabase tidak valid.' });
    }

    const userRes = await fetch(`${supa.url}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: supa.secretKey || supa.publishableKey,
      },
    });
    if (!userRes.ok) {
      return res.status(401).json({ error: 'Sesi Google Supabase gagal diverifikasi.' });
    }

    const supaUser = (await userRes.json()) as {
      id?: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string };
    };
    if (!supaUser.email || !supaUser.id) {
      return res.status(400).json({ error: 'Email akun Google tidak tersedia.' });
    }

    const result = await findOrCreateGoogleUser({
      email: supaUser.email,
      googleId: supaUser.id,
      name: supaUser.user_metadata?.full_name || supaUser.user_metadata?.name,
    });
    if ('error' in result) {
      return res.status(403).json({
        error: 'Akun Administrator wajib masuk menggunakan alamat Gmail dan kata sandi melalui form login.',
      });
    }

    setSessionCookie(res, result.account, true);
    const { password: _, ...userInfo } = result.account;
    return res.json({ message: 'Login Google berhasil.', user: userInfo });
  } catch (err) {
    console.error('Supabase session verification error:', err);
    return res.status(500).json({ error: 'Gagal memverifikasi sesi Google Supabase.' });
  }
});

app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
  try {
    const cfg = getGoogleOAuthConfig(req);
    if (!cfg.enabled) {
      return res.redirect('/login?googleError=not_configured');
    }

    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    const cookies = parseCookies(req.headers.cookie);
    res.clearCookie('oauth_state', { path: '/' });

    if (!code || !state || cookies.oauth_state !== state) {
      return res.redirect('/login?googleError=invalid_state');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect('/login?googleError=token_exchange_failed');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return res.redirect('/login?googleError=token_missing');
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      return res.redirect('/login?googleError=userinfo_failed');
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
    };
    const email = profile.email?.trim().toLowerCase();
    const googleId = profile.sub?.trim();

    if (!email || !googleId) {
      return res.redirect('/login?googleError=missing_email');
    }

    const result = await findOrCreateGoogleUser({ email, googleId, name: profile.name });
    if ('error' in result) {
      return res.redirect(`/login?googleError=${result.error}`);
    }

    setSessionCookie(res, result.account, true);
    return res.redirect('/user');
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return res.redirect('/login?googleError=oauth_failed');
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { identifier, username, password, remember = true } = req.body;
    const rawId = String(identifier || username || '').trim().toLowerCase();
    if (!rawId || !password) {
      return res.status(400).json({ error: 'Email / username dan kata sandi wajib diisi.' });
    }

    const matched = await prisma.user.findFirst({
      where: {
        OR: [{ email: rawId }, { username: rawId }],
      },
    });

    if (!matched) {
      return res.status(401).json({ error: 'Akun atau kata sandi tidak sesuai.' });
    }

    // Admin harus login menggunakan alamat email (Gmail) + password
    if (matched.role === 'admin' && (!rawId.includes('@') || matched.email?.toLowerCase() !== rawId)) {
      return res.status(401).json({
        error: 'Akun Administrator wajib masuk menggunakan alamat Gmail / Email terdaftar dan kata sandi.',
      });
    }

    const valid = /^\$2[aby]\$\d{2}\$/.test(matched.password)
      ? bcrypt.compareSync(password, matched.password)
      : matched.password === password;

    if (!valid) {
      return res.status(401).json({ error: 'Akun atau kata sandi tidak sesuai.' });
    }

    setSessionCookie(res, matched, Boolean(remember));

    const { password: _, ...userInfo } = matched;
    return res.json({
      message: 'Login berhasil.',
      user: userInfo,
    });
  } catch (err) {
    console.error('Error in login:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan saat memverifikasi login.' });
  }
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { username, name, password, email } = req.body;
    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;

    if (!cleanUsername || !cleanName || !password) {
      return res.status(400).json({ error: 'Username, nama lengkap, dan kata sandi wajib diisi.' });
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Username harus 3–30 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
    }

    const existing = await prisma.user.findFirst({
      where: cleanEmail
        ? { OR: [{ username: cleanUsername }, { email: cleanEmail }] }
        : { username: cleanUsername },
    });
    if (existing) {
      return res.status(400).json({ error: 'Username atau email sudah terdaftar.' });
    }

    const created = await prisma.user.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        name: cleanName,
        password: bcrypt.hashSync(String(password), 10),
        role: 'user',
        authProvider: 'local',
      },
      select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
    });

    setSessionCookie(res, created, true);
    return res.status(201).json({
      message: 'Registrasi berhasil. Selamat datang!',
      user: created,
    });
  } catch (err) {
    console.error('Error registering user:', err);
    return res.status(500).json({ error: 'Gagal mendaftarkan akun user.' });
  }
});

app.get('/api/auth/me', async (req: AuthedRequest, res: Response) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
  });
  return res.json({ user: dbUser || null });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  return res.json({ message: 'Berhasil logout.' });
});

app.put('/api/auth/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { name, username, email } = req.body;
    const target = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!target) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    const cleanName = typeof name === 'string' ? name.trim() : target.name;
    const cleanUsername =
      typeof username === 'string' ? username.trim().toLowerCase() : target.username;
    const cleanEmail =
      email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : target.email;

    if (!cleanName) {
      return res.status(400).json({ error: 'Nama lengkap tidak boleh kosong.' });
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Username harus 3–30 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).',
      });
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Format alamat email tidak valid.' });
    }
    if (target.role === 'admin' && !cleanEmail) {
      return res.status(400).json({ error: 'Akun Administrator wajib memiliki alamat email.' });
    }

    const conflict = await prisma.user.findFirst({
      where: {
        id: { not: target.id },
        OR: cleanEmail
          ? [{ username: cleanUsername }, { email: cleanEmail }]
          : [{ username: cleanUsername }],
      },
    });
    if (conflict) {
      return res.status(400).json({ error: 'Username atau email tersebut sudah digunakan akun lain.' });
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: {
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
      },
      select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
    });

    setSessionCookie(res, updated, true);
    return res.json({ message: 'Profil akun berhasil diperbarui.', user: updated });
  } catch (err) {
    console.error('Error updating profile:', err);
    return res.status(500).json({ error: 'Gagal memperbarui profil akun.' });
  }
});

app.put('/api/auth/password', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).trim().length < 6) {
      return res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    const isPureGoogleFirstSetup = user.authProvider === 'google';
    if (!isPureGoogleFirstSetup) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Kata sandi saat ini wajib diisi.' });
      }
      const valid = /^\$2[aby]\$\d{2}\$/.test(user.password)
        ? bcrypt.compareSync(currentPassword, user.password)
        : user.password === currentPassword;

      if (!valid) {
        return res.status(401).json({ error: 'Kata sandi saat ini tidak sesuai.' });
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        password: bcrypt.hashSync(String(newPassword).trim(), 10),
        authProvider: isPureGoogleFirstSetup ? 'google+local' : user.authProvider,
      },
      select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
    });

    return res.json({
      message: isPureGoogleFirstSetup
        ? 'Kata sandi lokal berhasil dibuat. Anda kini bisa login via Google maupun Username/Email.'
        : 'Kata sandi Anda berhasil diperbarui.',
      user: updated,
    });
  } catch (err) {
    console.error('Error changing password:', err);
    return res.status(500).json({ error: 'Gagal mengubah kata sandi.' });
  }
});

// --- STAFF TECHNICIANS LIST (Staff Only) ---
app.get('/api/users/technicians', requireStaff, async (_req: Request, res: Response) => {
  try {
    const technicians = await prisma.user.findMany({
      where: { role: { in: ['admin', 'operator'] } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, username: true, role: true },
    });
    return res.json({ technicians });
  } catch (err) {
    console.error('Error loading technicians:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar teknisi.' });
  }
});

// --- USER MANAGEMENT (Admin Only) ---
app.get('/api/users', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
    });
    return res.json({ users });
  } catch (err) {
    console.error('Error loading users:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar user dari database.' });
  }
});

app.post('/api/users', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { username, email, name, password, role } = req.body;

    if (!username || !name || !password || !role) {
      return res.status(400).json({ error: 'Seluruh kolom (username, nama, password, role) wajib diisi.' });
    }

    if (role !== 'admin' && role !== 'operator' && role !== 'user') {
      return res.status(400).json({ error: 'Role harus berupa admin, operator, atau user.' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;
    if (role === 'admin' && (!cleanEmail || !cleanEmail.includes('@'))) {
      return res.status(400).json({ error: 'Akun Admin wajib memiliki alamat email (Gmail).' });
    }

    const existing = await prisma.user.findFirst({
      where: cleanEmail
        ? { OR: [{ username: cleanUsername }, { email: cleanEmail }] }
        : { username: cleanUsername },
    });
    if (existing) {
      return res.status(400).json({ error: `Username atau email "${username}" sudah digunakan.` });
    }

    const newUser = await prisma.user.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        name: name.trim(),
        password: bcrypt.hashSync(password.trim(), 10),
        role,
      },
      select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
    });

    return res.status(201).json({
      message: `User ${newUser.username} berhasil dibuat.`,
      user: newUser,
    });
  } catch (err) {
    console.error('Error creating user:', err);
    return res.status(500).json({ error: 'Gagal membuat user di database.' });
  }
});

app.put('/api/users/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, email, password, role } = req.body;

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    if (role && role !== 'admin' && role !== 'operator' && role !== 'user') {
      return res.status(400).json({ error: 'Role harus berupa admin, operator, atau user.' });
    }

    const finalRole = role || target.role;
    const nextEmail =
      email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : target.email;

    if (finalRole === 'admin' && (!nextEmail || !nextEmail.includes('@'))) {
      return res.status(400).json({ error: 'Akun Admin wajib memiliki alamat email (Gmail) yang valid.' });
    }

    if (role && role !== 'admin' && target.role === 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ error: 'Tidak dapat mengubah role admin terakhir di sistem.' });
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: name ? name.trim() : target.name,
        email: nextEmail,
        password: password && password.trim() ? bcrypt.hashSync(password.trim(), 10) : target.password,
        role: finalRole,
      },
      select: { id: true, username: true, email: true, authProvider: true, name: true, role: true, createdAt: true },
    });

    return res.json({
      message: 'User berhasil diperbarui.',
      user: updated,
    });
  } catch (err) {
    console.error('Error updating user:', err);
    return res.status(500).json({ error: 'Gagal memperbarui user.' });
  }
});

app.delete('/api/users/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (id === req.user?.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun Anda sendiri yang sedang aktif.' });
    }
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    if (target.role === 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ error: 'Tidak dapat menghapus admin terakhir pada sistem.' });
      }
    }

    await prisma.user.delete({ where: { id } });
    return res.json({ message: `User ${target.username} berhasil dihapus.` });
  } catch (err) {
    console.error('Error deleting user:', err);
    return res.status(500).json({ error: 'Gagal menghapus user.' });
  }
});

// --- KNOWLEDGE BASE (Pusat Bantuan & Smart FAQ) ---
app.get('/api/kb', async (req: AuthedRequest, res: Response) => {
  try {
    const showAll = req.query.all === 'true' && isStaffRole(req.user?.role);
    const rows = await prisma.knowledgeArticle.findMany({
      where: showAll ? undefined : { isPublished: true },
      orderBy: [{ views: 'desc' }, { updatedAt: 'desc' }],
    });
    const articles = rows.map((r) => {
      let parsedSteps: string[] = [];
      try {
        parsedSteps = JSON.parse(r.steps);
        if (!Array.isArray(parsedSteps)) parsedSteps = [String(r.steps)];
      } catch {
        parsedSteps = String(r.steps)
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return { ...r, steps: parsedSteps };
    });
    return res.json({ articles });
  } catch (err) {
    console.error('Error fetching KB articles:', err);
    return res.status(500).json({ error: 'Gagal memuat artikel Pusat Bantuan.' });
  }
});

app.post('/api/kb', requireStaff, async (req: Request, res: Response) => {
  try {
    const { title, category, keywords, summary, steps, isPublished = true } = req.body;
    if (!title?.trim() || !category?.trim() || !summary?.trim()) {
      return res.status(400).json({ error: 'Judul, kategori, dan ringkasan artikel wajib diisi.' });
    }
    const stepsArray = Array.isArray(steps)
      ? steps.map((s) => String(s).trim()).filter(Boolean)
      : String(steps || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

    const created = await prisma.knowledgeArticle.create({
      data: {
        title: title.trim(),
        category: category.trim(),
        keywords: String(keywords || '').trim(),
        summary: summary.trim(),
        steps: JSON.stringify(stepsArray),
        isPublished: Boolean(isPublished),
      },
    });
    broadcastRealtime('kb:changed', { articleId: created.id });
    return res.status(201).json({ article: { ...created, steps: stepsArray } });
  } catch (err) {
    console.error('Error creating KB article:', err);
    return res.status(500).json({ error: 'Gagal menyimpan artikel.' });
  }
});

app.put('/api/kb/:id', requireStaff, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, category, keywords, summary, steps, isPublished } = req.body;
    const existing = await prisma.knowledgeArticle.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Artikel tidak ditemukan.' });

    const stepsArray = Array.isArray(steps)
      ? steps.map((s) => String(s).trim()).filter(Boolean)
      : typeof steps === 'string'
      ? steps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const updated = await prisma.knowledgeArticle.update({
      where: { id },
      data: {
        title: title?.trim() ?? existing.title,
        category: category?.trim() ?? existing.category,
        keywords: keywords !== undefined ? String(keywords).trim() : existing.keywords,
        summary: summary?.trim() ?? existing.summary,
        steps: stepsArray ? JSON.stringify(stepsArray) : existing.steps,
        isPublished: isPublished !== undefined ? Boolean(isPublished) : existing.isPublished,
      },
    });
    let parsedSteps: string[] = [];
    try {
      parsedSteps = JSON.parse(updated.steps);
    } catch {}
    broadcastRealtime('kb:changed', { articleId: updated.id });
    return res.json({ article: { ...updated, steps: parsedSteps } });
  } catch (err) {
    console.error('Error updating KB article:', err);
    return res.status(500).json({ error: 'Gagal memperbarui artikel.' });
  }
});

app.delete('/api/kb/:id', requireStaff, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.knowledgeArticle.delete({ where: { id } });
    broadcastRealtime('kb:changed', { articleId: id });
    return res.json({ message: 'Artikel berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting KB article:', err);
    return res.status(500).json({ error: 'Gagal menghapus artikel.' });
  }
});

app.post('/api/kb/:id/view', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.knowledgeArticle.update({
      where: { id },
      data: { views: { increment: 1 } },
    });
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: false });
  }
});

// --- MASTER DEPARTMENTS / UNIT KERJA ---
app.get('/api/departments', async (_req: Request, res: Response) => {
  try {
    const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });
    return res.json({ departments });
  } catch (err) {
    console.error('Error loading departments:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar unit kerja.' });
  }
});

app.post('/api/departments', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { name, code } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Nama unit kerja wajib diisi.' });
    }
    const exists = await prisma.department.findUnique({ where: { name: name.trim() } });
    if (exists) {
      return res.status(400).json({ error: 'Unit kerja tersebut sudah terdaftar.' });
    }
    const created = await prisma.department.create({
      data: { name: name.trim(), code: String(code || '').trim().toUpperCase() },
    });
    broadcastRealtime('meta:changed', { type: 'department' });
    return res.status(201).json({ department: created });
  } catch (err) {
    console.error('Error creating department:', err);
    return res.status(500).json({ error: 'Gagal menambahkan unit kerja.' });
  }
});

app.delete('/api/departments/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.department.delete({ where: { id } });
    broadcastRealtime('meta:changed', { type: 'department' });
    return res.json({ message: 'Unit kerja berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting department:', err);
    return res.status(500).json({ error: 'Gagal menghapus unit kerja.' });
  }
});

// --- KOP SURAT CONFIG ---
app.get('/api/kop-surat', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded(prisma);
    const kop = await prisma.kopSurat.findUnique({ where: { id: 'default' } });
    return res.json(kop);
  } catch (err) {
    console.error('Gagal membaca kop surat dari Prisma:', err);
    return res.status(500).json({ message: 'Gagal membaca konfigurasi kop surat.' });
  }
});

app.put('/api/kop-surat', requireAdmin, async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const requiredFields = [
      'nama_instansi',
      'unit_kerja',
      'kota',
      'nama_pimpinan',
      'jabatan_pimpinan',
      'nama_koordinator',
      'jabatan_koordinator',
    ];

    if (
      !data ||
      typeof data !== 'object' ||
      Array.isArray(data) ||
      !requiredFields.every((field) => typeof data[field] === 'string' && data[field].trim().length > 0)
    ) {
      return res.status(400).json({
        message: 'Format data kop surat tidak valid. Pastikan seluruh kolom wajib terisi.',
      });
    }

    const updated = await prisma.kopSurat.upsert({
      where: { id: 'default' },
      update: {
        nama_instansi: data.nama_instansi.trim(),
        unit_kerja: data.unit_kerja.trim(),
        kota: data.kota.trim(),
        nama_pimpinan: data.nama_pimpinan.trim(),
        jabatan_pimpinan: data.jabatan_pimpinan.trim(),
        nip: typeof data.nip === 'string' ? data.nip.trim() : '',
        nama_koordinator: data.nama_koordinator.trim(),
        jabatan_koordinator: data.jabatan_koordinator.trim(),
        nip_koordinator: typeof data.nip_koordinator === 'string' ? data.nip_koordinator.trim() : '',
      },
      create: {
        id: 'default',
        nama_instansi: data.nama_instansi.trim(),
        unit_kerja: data.unit_kerja.trim(),
        kota: data.kota.trim(),
        nama_pimpinan: data.nama_pimpinan.trim(),
        jabatan_pimpinan: data.jabatan_pimpinan.trim(),
        nip: typeof data.nip === 'string' ? data.nip.trim() : '',
        nama_koordinator: data.nama_koordinator.trim(),
        jabatan_koordinator: data.jabatan_koordinator.trim(),
        nip_koordinator: typeof data.nip_koordinator === 'string' ? data.nip_koordinator.trim() : '',
      },
    });

    broadcastRealtime('meta:changed', { type: 'kop_surat' });
    return res.json({
      message: 'Konfigurasi kop surat berhasil disimpan ke database.',
      kop: updated,
    });
  } catch (err) {
    console.error('Gagal menyimpan kop surat ke Prisma:', err);
    return res.status(500).json({ message: 'Gagal menyimpan konfigurasi kop surat.' });
  }
});

// --- CSAT RATING (Owner or Staff only) ---
app.post('/api/tickets/:id/csat', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { rating, comment } = req.body;
    const numRating = Number(rating);

    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating kepuasan harus antara 1 hingga 5 bintang.' });
    }

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }

    const isStaff = isStaffRole(req.user?.role);
    if (!isStaff && existing.createdById !== req.user!.id) {
      return res.status(403).json({ error: 'Anda hanya dapat menilai tiket pengaduan milik Anda sendiri.' });
    }

    if (existing.status !== 'Selesai') {
      return res.status(400).json({ error: 'Penilaian kepuasan hanya tersedia untuk tiket berstatus Selesai.' });
    }

    if (existing.csatRating !== null && !isStaff) {
      return res.status(409).json({ error: 'Penilaian kepuasan untuk tiket ini sudah pernah dikirim.' });
    }

    const updated = await prisma.ticket.update({
      where: { id },
      data: {
        csatRating: numRating,
        csatComment: typeof comment === 'string' ? comment.trim() : null,
        histories: {
          create: {
            actorName: req.user!.name,
            action: 'Penilaian CSAT Dikirim',
            detail: `Rating: ${numRating}/5 bintang`,
          },
        },
      },
    });

    broadcastRealtime('tickets:changed', { ticketId: id, action: 'csat' });

    return res.json({
      message: 'Terima kasih atas penilaian kepuasan layanan Anda.',
      ticket: updated,
    });
  } catch (err) {
    console.error('Error submitting CSAT:', err);
    return res.status(500).json({ error: 'Gagal menyimpan penilaian kepuasan.' });
  }
});

// --- SUMMARY STATS ---
app.get('/api/stats/summary', async (_req: Request, res: Response) => {
  try {
    const all = await prisma.ticket.findMany({
      where: { deletedAt: null },
      select: { status: true, csatRating: true, date: true },
    });
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisMonth = all.filter((t) => t.date.startsWith(monthPrefix));
    const sourceSet = thisMonth.length > 0 ? thisMonth : all;

    const totalTickets = sourceSet.length;
    const completedTickets = sourceSet.filter((t) => t.status === 'Selesai').length;
    const activeTickets = sourceSet.filter((t) => t.status === 'Baru' || t.status === 'Dalam Proses').length;
    const rated = all.filter((t) => typeof t.csatRating === 'number');
    const avgCsat =
      rated.length > 0
        ? Number((rated.reduce((sum, t) => sum + (t.csatRating || 0), 0) / rated.length).toFixed(1))
        : null;

    return res.json({
      totalTickets,
      completedTickets,
      activeTickets,
      completionRate: totalTickets > 0 ? Math.round((completedTickets / totalTickets) * 100) : 0,
      avgCsat,
      ratedCount: rated.length,
      aiAvailable: hasAnyAi,
    });
  } catch (err) {
    console.error('Error fetching summary stats:', err);
    return res.status(500).json({ error: 'Gagal memuat ringkasan statistik.' });
  }
});

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    const ticketCount = await prisma.ticket.count({ where: { deletedAt: null } });
    res.json({
      status: 'ok',
      database: (process.env.DATABASE_URL || '').startsWith('postgres')
        ? 'prisma-postgresql'
        : 'prisma-sqlite',
      ticketCount,
      aiAvailable: hasAnyAi,
      aiProviders: { groq: Boolean(GROQ_API_KEY), gemini: Boolean(ai) },
      aiModel: GROQ_API_KEY ? GROQ_MODEL : GEMINI_MODEL,
      emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      supabaseHookConfigured: Boolean(process.env.SUPABASE_HOOK_SECRET?.trim()),
      time: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
      isPostgresUrl: (process.env.DATABASE_URL || '').startsWith('postgres'),
      error: err?.message || String(err),
    });
  }
});

// Return clean JSON error instead of default Express HTML 500 page for /api routes
app.use('/api', (err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled /api error:', err);
  res.status(500).json({
    error: err?.message || 'Terjadi kesalahan internal pada server API.',
  });
});

async function startServer() {
  await ensureSeeded(prisma);

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Helpdesk IT (Prisma + Auth + Express) running at http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
