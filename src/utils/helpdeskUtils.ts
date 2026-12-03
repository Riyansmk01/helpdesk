import { HelpdeskTicket, KnowledgeArticle, PriorityLevel } from '../types';

export function maskReporterName(name: string): string {
  if (!name) return 'Pengguna';
  if (name.endsWith('***')) return name;
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    const word = parts[0];
    if (word.length <= 2) return `${word[0]}***`;
    return `${word.slice(0, 3)}***`;
  }
  const first = parts[0];
  const lastInitial = parts[parts.length - 1][0] || '';
  return `${first} ${lastInitial}***`;
}

export interface SlaInfo {
  targetLabel: string;
  targetMinutes: number;
  elapsedBusinessMinutes: number;
  statusLabel: string;
  isBreached: boolean;
  isNearBreach: boolean;
  isPaused: boolean;
  tone: 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';
}

// Target SLA dalam menit jam kerja (1 hari kerja = 9 jam: 07:30 - 16:30 WIB)
const SLA_BUSINESS_RULES: Record<PriorityLevel, { minutes: number; label: string }> = {
  Kritis: { minutes: 120, label: 'SLA 2 Jam Kerja' },
  Tinggi: { minutes: 240, label: 'SLA 4 Jam Kerja' },
  Sedang: { minutes: 540, label: 'SLA 1 Hari Kerja' },
  Rendah: { minutes: 1080, label: 'SLA 2 Hari Kerja' },
};

function parseTicketStartDate(dateStr: string, timeStr: string, createdAt?: string): Date | null {
  if (createdAt) {
    const d = new Date(createdAt);
    if (!isNaN(d.getTime())) return d;
  }
  if (!dateStr) return null;
  const timeMatch = (timeStr || '09:00').match(/(\d{1,2}):(\d{2})/);
  const hh = timeMatch ? Number(timeMatch[1]) : 9;
  const mm = timeMatch ? Number(timeMatch[2]) : 0;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2], hh, mm, 0);
}

/**
 * Menghitung menit kerja efektif (Senin - Jumat, 07:30 - 16:30) antara dua timestamp.
 */
export function computeBusinessMinutesBetween(start: Date, end: Date): number {
  if (end <= start) return 0;

  let totalMinutes = 0;
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  let guard = 0;

  while (cursor <= endDay && guard < 365) {
    guard++;
    const dow = cursor.getDay();
    if (dow >= 1 && dow <= 5) {
      const workStart = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 7, 30, 0).getTime();
      const workEnd = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 16, 30, 0).getTime();

      const overlapStart = Math.max(start.getTime(), workStart);
      const overlapEnd = Math.min(end.getTime(), workEnd);
      if (overlapEnd > overlapStart) {
        totalMinutes += Math.floor((overlapEnd - overlapStart) / 60000);
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return totalMinutes;
}

function formatDurationCompact(mins: number): string {
  const abs = Math.abs(Math.round(mins));
  if (abs < 60) return `${abs}m`;
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h >= 9) {
    const days = Math.floor(h / 9);
    const remH = h % 9;
    return remH > 0 ? `${days}hr ${remH}j` : `${days}hr`;
  }
  return m > 0 ? `${h}j ${m}m` : `${h}j`;
}

export function getSlaInfo(ticket: HelpdeskTicket, nowMs: number = Date.now()): SlaInfo {
  const rule = SLA_BUSINESS_RULES[ticket.priority] || SLA_BUSINESS_RULES.Sedang;

  if (ticket.status === 'Selesai') {
    const dur = ticket.durationMinutes || 0;
    const within = dur <= rule.minutes;
    return {
      targetLabel: rule.label,
      targetMinutes: rule.minutes,
      elapsedBusinessMinutes: dur,
      statusLabel: within ? 'Tepat Waktu (SLA)' : 'Melebihi Target SLA',
      isBreached: !within,
      isNearBreach: false,
      isPaused: false,
      tone: within ? 'emerald' : 'amber',
    };
  }

  if (ticket.status === 'Menunggu Part' || ticket.status === 'Eskalasi Vendor') {
    return {
      targetLabel: rule.label,
      targetMinutes: rule.minutes,
      elapsedBusinessMinutes: 0,
      statusLabel: 'SLA Dijeda (Eksternal)',
      isBreached: false,
      isNearBreach: false,
      isPaused: true,
      tone: 'slate',
    };
  }

  const start = parseTicketStartDate(ticket.date, ticket.time, ticket.createdAt);
  if (!start) {
    return {
      targetLabel: rule.label,
      targetMinutes: rule.minutes,
      elapsedBusinessMinutes: 0,
      statusLabel: rule.label,
      isBreached: false,
      isNearBreach: false,
      isPaused: false,
      tone: 'sky',
    };
  }

  const elapsed = computeBusinessMinutesBetween(start, new Date(nowMs));
  const remaining = rule.minutes - elapsed;

  if (remaining <= 0) {
    return {
      targetLabel: rule.label,
      targetMinutes: rule.minutes,
      elapsedBusinessMinutes: elapsed,
      statusLabel: `Lewat SLA (${formatDurationCompact(remaining)})`,
      isBreached: true,
      isNearBreach: false,
      isPaused: false,
      tone: 'rose',
    };
  }

  const isNear = remaining <= Math.max(30, rule.minutes * 0.25);
  return {
    targetLabel: rule.label,
    targetMinutes: rule.minutes,
    elapsedBusinessMinutes: elapsed,
    statusLabel: `Sisa ${formatDurationCompact(remaining)}`,
    isBreached: false,
    isNearBreach: isNear,
    isPaused: false,
    tone: isNear ? 'amber' : 'sky',
  };
}

export interface SmartFaqSuggestion {
  id?: string;
  topic: string;
  steps: string[];
}

export function matchKnowledgeBaseSuggestion(
  title: string,
  articles: KnowledgeArticle[]
): SmartFaqSuggestion | null {
  const q = title.trim().toLowerCase();
  if (q.length < 3) return null;

  for (const art of articles) {
    if (!art.isPublished) continue;
    const kwList = (art.keywords || '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const titleWords = art.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const matched =
      kwList.some((kw) => q.includes(kw)) ||
      titleWords.some((tw) => q.includes(tw));
    if (matched) {
      return {
        id: art.id,
        topic: art.title,
        steps: art.steps,
      };
    }
  }
  return null;
}

export function buildWhatsAppNotificationUrl(ticket: HelpdeskTicket): string | null {
  const contact = (ticket.reporterContact || '').trim();
  const digits = contact.replace(/[^\d+]/g, '');
  if (!digits || digits.length < 8 || contact.includes('@')) return null;

  let phone = digits.replace(/^\+/, '');
  if (phone.startsWith('0')) {
    phone = '62' + phone.slice(1);
  }
  const msg = encodeURIComponent(
    `Halo ${ticket.reporterName}, update tiket Helpdesk IT *${ticket.ticketNumber}* (${ticket.problemTitle}):\nStatus saat ini: *${ticket.status}*\nTeknisi: ${ticket.technicianName}${
      ticket.actionTaken ? `\nCatatan penanganan: ${ticket.actionTaken}` : ''
    }`
  );
  return `https://wa.me/${phone}?text=${msg}`;
}

export function buildEmailNotificationUrl(ticket: HelpdeskTicket): string | null {
  const contact = (ticket.reporterContact || '').trim();
  if (!contact.includes('@')) return null;
  const subject = encodeURIComponent(`[Helpdesk IT] Update Tiket ${ticket.ticketNumber} - ${ticket.status}`);
  const body = encodeURIComponent(
    `Halo ${ticket.reporterName},\n\nBerikut pembaruan status tiket pengaduan Anda:\nNo. Tiket: ${ticket.ticketNumber}\nJudul: ${ticket.problemTitle}\nStatus: ${ticket.status}\nTeknisi: ${ticket.technicianName}\n${
      ticket.actionTaken ? `Penanganan Teknis: ${ticket.actionTaken}\n` : ''
    }\nTerima kasih.`
  );
  return `mailto:${contact}?subject=${subject}&body=${body}`;
}

/**
 * Menghitung nomor urutan antrean real-time (1, 2, 3...) untuk tiket yang belum selesai.
 */
export function computeQueueNumberMap(tickets: HelpdeskTicket[]): Map<string, number> {
  const openTickets = tickets
    .filter((t) => t.status !== 'Selesai' && !t.deletedAt)
    .slice()
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeA - timeB;
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    });

  const map = new Map<string, number>();
  openTickets.forEach((t, idx) => {
    map.set(t.id, idx + 1);
  });
  return map;
}
