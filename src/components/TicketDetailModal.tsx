import React, { useState, useEffect, useCallback } from 'react';
import { HelpdeskTicket, AIAnalysisResult, UserRole } from '../types';
import {
  ArrowLeft,
  Edit2,
  Sparkles,
  Calendar,
  Clock,
  Wrench,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  ShieldAlert,
  Star,
  MessageCircle,
  Mail,
  Image as ImageIcon,
  Send,
  History,
  Lock,
} from 'lucide-react';
import {
  maskReporterName,
  getSlaInfo,
  buildWhatsAppNotificationUrl,
  buildEmailNotificationUrl,
} from '../utils/helpdeskUtils';

interface TicketDetailModalProps {
  ticket: HelpdeskTicket | null;
  liveRefreshTick?: number;
  defaultAuthorName?: string;
  isOwner?: boolean;
  onClose: () => void;
  onEdit?: (ticket: HelpdeskTicket) => void;
  onUpdateTicket: (updated: HelpdeskTicket) => void;
  onTicketPatched?: (patched: HelpdeskTicket) => void;
  userRole?: UserRole;
  onRequireLogin?: () => void;
}

type ModalSubTab = 'detail' | 'comments' | 'history';

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({
  ticket,
  liveRefreshTick = 0,
  defaultAuthorName = '',
  isOwner = false,
  onClose,
  onEdit,
  onUpdateTicket,
  onTicketPatched,
  userRole = 'viewer',
  onRequireLogin,
}) => {
  const [fullTicket, setFullTicket] = useState<HelpdeskTicket | null>(ticket);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<ModalSubTab>('detail');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [appliedNotice, setAppliedNotice] = useState(false);

  // CSAT Rating state
  const [csatRating, setCsatRating] = useState<number>(0);
  const [csatComment, setCsatComment] = useState<string>('');
  const [isSubmittingCsat, setIsSubmittingCsat] = useState(false);
  const [csatSaved, setCsatSaved] = useState(false);
  const [csatError, setCsatError] = useState<string | null>(null);

  // Two-way comments state
  const [commentMessage, setCommentMessage] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const loadFullDetail = useCallback(async (ticketId: string) => {
    setIsLoadingDetail(true);
    setDetailError(null);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setDetailError(
          data?.error ||
            (res.status === 403
              ? 'Anda tidak memiliki akses ke tiket ini.'
              : res.status === 404
              ? 'Tiket tidak ditemukan atau telah dihapus.'
              : 'Gagal memuat detail tiket.')
        );
        return;
      }
      if (data?.ticket) {
        setFullTicket(data.ticket);
        setCsatRating(data.ticket.csatRating || 0);
        setCsatComment(data.ticket.csatComment || '');
      }
    } catch {
      setDetailError('Tidak dapat terhubung ke server untuk memuat detail tiket.');
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  const ticketId = ticket?.id || null;

  useEffect(() => {
    setDetailError(null);
    setAiResult(null);
    setAnalysisError(null);
    setAppliedNotice(false);
    setCsatError(null);
    setCsatSaved(false);
    setCommentMessage('');
    setCommentAuthor(defaultAuthorName || '');
    setIsInternalNote(false);
    setSubTab('detail');
    setFullTicket(ticket);
    if (ticket) {
      setCsatRating(ticket.csatRating || 0);
      setCsatComment(ticket.csatComment || '');
      loadFullDetail(ticket.id);
    }
    // Only reset modal UI state when opening a different ticket
  }, [ticketId, loadFullDetail]);

  useEffect(() => {
    if (ticketId && liveRefreshTick > 0) {
      loadFullDetail(ticketId);
    }
  }, [ticketId, liveRefreshTick, loadFullDetail]);

  if (!ticket || !fullTicket) return null;

  if (!fullTicket.problemTitle && (detailError || isLoadingDetail)) {
    return (
      <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-150">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar</span>
        </button>

        {isLoadingDetail ? (
          <div className="liquid-glass-strong rounded-3xl p-8 space-y-4">
            <div className="h-5 w-40 rounded-lg bg-zinc-200/80 animate-pulse" />
            <div className="h-7 w-3/4 rounded-xl bg-zinc-200/70 animate-pulse" />
            <div className="h-24 w-full rounded-2xl bg-zinc-100 animate-pulse" />
          </div>
        ) : (
          <div className="liquid-glass-strong rounded-3xl p-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-950">
              Tiket Tidak Dapat Dibuka
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto">
              {detailError || 'Tiket tidak ditemukan atau Anda tidak memiliki hak akses.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => loadFullDetail(fullTicket.id)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 cursor-pointer"
              >
                Coba Muat Ulang
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold liquid-btn-primary cursor-pointer"
              >
                Kembali ke Daftar
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const isStaff = userRole === 'admin' || userRole === 'operator';
  const canSeeReporter = isStaff || isOwner;
  const isPublic = !canSeeReporter;
  const sla = getSlaInfo(fullTicket);
  const waUrl = buildWhatsAppNotificationUrl(fullTicket);
  const emailUrl = buildEmailNotificationUrl(fullTicket);

  const hasTechnician =
    fullTicket.technicianName && fullTicket.technicianName !== 'Belum Ditugaskan';
  const isCompleted = fullTicket.status === 'Selesai';
  const isInProgress =
    fullTicket.status === 'Dalam Proses' ||
    fullTicket.status === 'Eskalasi Vendor' ||
    fullTicket.status === 'Menunggu Part' ||
    isCompleted;

  const timelineSteps = [
    { label: 'Tiket Dibuat', done: true, sub: `${fullTicket.date} ${fullTicket.time}` },
    {
      label: 'Ditugaskan ke Teknisi',
      done: hasTechnician || isInProgress,
      sub: hasTechnician ? fullTicket.technicianName : 'Menunggu penugasan',
    },
    {
      label: 'Sedang Ditangani',
      done: isInProgress,
      sub: isInProgress ? fullTicket.status : 'Dalam antrean',
    },
    {
      label: 'Selesai',
      done: isCompleted,
      sub: isCompleted ? fullTicket.resolutionDate || 'Terselesaikan' : 'Belum selesai',
    },
  ];

  const handleRunAiAnalysis = async () => {
    if (!isStaff) {
      if (onRequireLogin) onRequireLogin();
      return;
    }
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAppliedNotice(false);
    try {
      const res = await fetch('/api/analyze-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemTitle: fullTicket.problemTitle,
          problemDescription: fullTicket.problemDescription,
          category: fullTicket.category,
          priority: fullTicket.priority,
        }),
      });

      if (!res.ok) {
        throw new Error('Gagal menghubungi AI service.');
      }

      const data = await res.json();
      setAiResult(data);
    } catch (err: any) {
      setAnalysisError(err.message || 'Terjadi kesalahan saat menganalisis tiket.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyAiSolution = () => {
    if (!aiResult) return;
    const updated: HelpdeskTicket = {
      ...fullTicket,
      rootCause: aiResult.akarMasalah || fullTicket.rootCause,
      actionTaken: aiResult.solusiTeknis || fullTicket.actionTaken,
      preventiveAction: aiResult.tindakanPencegahan || fullTicket.preventiveAction,
      durationFormatted: aiResult.estimasiWaktu || fullTicket.durationFormatted,
    };
    onUpdateTicket(updated);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 4000);
  };

  const handleSubmitCsat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (csatRating < 1 || csatRating > 5) {
      setCsatError('Pilih rating antara 1 hingga 5 bintang.');
      return;
    }
    setIsSubmittingCsat(true);
    setCsatError(null);
    try {
      const res = await fetch(`/api/tickets/${fullTicket.id}/csat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: csatRating, comment: csatComment }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan penilaian.');
      }
      setCsatSaved(true);
      if (onTicketPatched) {
        onTicketPatched(data.ticket);
      } else {
        onUpdateTicket(data.ticket);
      }
      loadFullDetail(fullTicket.id);
    } catch (err: any) {
      setCsatError(err.message || 'Gagal menyimpan penilaian kepuasan.');
    } finally {
      setIsSubmittingCsat(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentMessage.trim()) return;
    setIsSendingComment(true);
    setCommentError(null);
    try {
      const res = await fetch(`/api/tickets/${fullTicket.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: commentMessage.trim(),
          authorName: !isStaff ? commentAuthor.trim() || 'Pelapor' : undefined,
          isInternal: isStaff ? isInternalNote : false,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Gagal mengirim komentar.');
      setCommentMessage('');
      setIsInternalNote(false);
      await loadFullDetail(fullTicket.id);
    } catch (err: any) {
      setCommentError(err?.message || 'Gagal mengirim komentar.');
    } finally {
      setIsSendingComment(false);
    }
  };

  const handleCopySummary = () => {
    const text = `*LOG TIKET HELPDESK IT*
No. Tiket: ${fullTicket.ticketNumber}
Waktu: ${fullTicket.dayName}, ${fullTicket.date} - ${fullTicket.time}
Pelapor: ${isPublic ? maskReporterName(fullTicket.reporterName) : fullTicket.reporterName} (${fullTicket.reporterDept})
Kategori: ${fullTicket.category}${fullTicket.subCategory ? ` / ${fullTicket.subCategory}` : ''} [${fullTicket.priority}]
Status: ${fullTicket.status}

*Keluhan:*
${fullTicket.problemTitle}
${fullTicket.problemDescription}
${
  isStaff
    ? `
*Akar Masalah:*
${fullTicket.rootCause || '-'}

*Solusi & Penanganan Teknis:*
${fullTicket.actionTaken || '-'}

*Tindakan Pencegahan:*
${fullTicket.preventiveAction || '-'}`
    : ''
}
*Teknisi:* ${fullTicket.technicianName}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const commentsList = fullTicket.comments || [];
  const historiesList = fullTicket.histories || [];

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-in fade-in duration-150">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar</span>
        </button>

        {isStaff && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(fullTicket)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold liquid-btn-primary cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit & Tindak Lanjut</span>
          </button>
        )}
      </div>

      <div className="liquid-glass-strong rounded-3xl flex flex-col overflow-hidden">
        {/* Clean Frosted Page Header */}
        <div className="p-5 sm:p-6 liquid-modal-header flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono font-bold text-violet-700 text-xs">
                {fullTicket.ticketNumber}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-600">
                {fullTicket.category}{fullTicket.subCategory ? ` / ${fullTicket.subCategory}` : ''}
              </span>
              <span className="text-slate-300">•</span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  fullTicket.status === 'Selesai'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : fullTicket.status === 'Dalam Proses'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : fullTicket.status === 'Baru'
                    ? 'bg-violet-50 text-violet-700 border-violet-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {fullTicket.status}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-zinc-950">
              {fullTicket.problemTitle}
            </h2>
          </div>
        </div>

        {/* Sub-Tabs inside Modal */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-200/70 bg-slate-50/50 flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setSubTab('detail')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
              subTab === 'detail'
                ? 'bg-violet-700 text-white'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            Ringkasan & Progres
          </button>
          <button
            type="button"
            onClick={() => setSubTab('comments')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              subTab === 'comments'
                ? 'bg-violet-700 text-white'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Diskusi ({commentsList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              subTab === 'history'
                ? 'bg-violet-700 text-white'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat ({historiesList.length})</span>
          </button>
          {isLoadingDetail && (
            <span className="ml-auto text-[11px] text-slate-400">Memuat rincian...</span>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700">
          {subTab === 'detail' && (
            <>
              {/* Timeline Stepper */}
              <div className="p-4 rounded-2xl bg-white/80 border border-slate-200/80">
                <h4 className="font-bold text-slate-800 mb-3 text-xs uppercase tracking-wider">
                  Progres Penanganan Tiket
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {timelineSteps.map((step, idx) => (
                    <div key={step.label} className="relative flex flex-col">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            step.done
                              ? 'bg-violet-700 text-white'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}
                        >
                          {step.done ? '✓' : idx + 1}
                        </span>
                        <span
                          className={`font-semibold text-xs ${
                            step.done ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 pl-8 truncate" title={step.sub}>
                        {step.sub}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Metadata Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80">
                <div>
                  <span className="text-[11px] text-slate-500 block mb-0.5">Hari & Tanggal</span>
                  <span className="font-bold text-slate-900 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {fullTicket.dayName}, {fullTicket.date}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">{fullTicket.time}</span>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-0.5">Pelapor & Unit</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {isPublic ? maskReporterName(fullTicket.reporterName) : fullTicket.reporterName}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate block">
                    {fullTicket.reporterDept}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-0.5">Teknisi PIC</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {fullTicket.technicianName}
                  </span>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {fullTicket.durationFormatted || `${fullTicket.durationMinutes} Menit`}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-0.5">Prioritas & SLA</span>
                  <span className="font-bold text-slate-900 block">
                    {fullTicket.priority}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      sla.tone === 'rose'
                        ? 'text-rose-600'
                        : sla.tone === 'amber'
                        ? 'text-amber-600'
                        : sla.tone === 'emerald'
                        ? 'text-emerald-600'
                        : sla.tone === 'slate'
                        ? 'text-slate-500'
                        : 'text-violet-700'
                    }`}
                  >
                    {sla.statusLabel}
                  </span>
                </div>
              </div>

              {/* Problem Description */}
              <div>
                <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5 text-sm">
                  <AlertCircle className="w-4 h-4 text-slate-500" />
                  Deskripsi Keluhan
                </h4>
                <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 text-slate-800 leading-relaxed whitespace-pre-line">
                  {fullTicket.problemDescription}
                </div>
              </div>

              {/* Lazy-loaded Attached Screenshot */}
              {fullTicket.attachmentData && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5 text-sm">
                    <ImageIcon className="w-4 h-4 text-violet-600" />
                    Lampiran Foto / Screenshot ({fullTicket.attachmentName || 'gambar'})
                  </h4>
                  <div className="p-3 bg-white/80 rounded-2xl border border-slate-200/80">
                    <img
                      src={fullTicket.attachmentData}
                      alt={fullTicket.attachmentName || 'Lampiran pengaduan'}
                      className="max-h-72 rounded-xl object-contain mx-auto border border-slate-200"
                    />
                  </div>
                </div>
              )}

              {isStaff ? (
                <>
                  <div>
                    <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5 text-sm">
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                      Analisis Akar Masalah (Internal)
                    </h4>
                    <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-amber-200 text-amber-950 leading-relaxed whitespace-pre-line">
                      {fullTicket.rootCause || 'Belum diisi oleh teknisi'}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5 text-sm">
                      <Wrench className="w-4 h-4 text-emerald-600" />
                      Tindakan & Solusi Teknis
                    </h4>
                    <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 text-emerald-950 leading-relaxed whitespace-pre-line">
                      {fullTicket.actionTaken || 'Belum ada catatan solusi teknis'}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-violet-600" />
                      Tindakan Pencegahan
                    </h4>
                    <div className="p-3.5 bg-violet-50/70 rounded-2xl border border-violet-200 text-violet-950 leading-relaxed whitespace-pre-line">
                      {fullTicket.preventiveAction || 'Pemeriksaan berkala standar'}
                    </div>
                  </div>

                  {fullTicket.reporterContact && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-800">
                          Kirim Update Status ke Pelapor
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Kontak terdaftar: <span className="font-mono text-slate-700">{fullTicket.reporterContact}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        {emailUrl && (
                          <a
                            href={emailUrl}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-700 hover:bg-violet-800 text-white transition"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* AI Assistant */}
                  <div className="p-4 bg-violet-50/60 rounded-2xl border border-violet-200/80">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-xl bg-violet-700 text-white">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                            Asisten Diagnosa Teknis AI
                          </h4>
                          <p className="text-[11px] text-slate-600">
                            Bantu teknisi menyusun akar masalah dan langkah perbaikan.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleRunAiAnalysis}
                        disabled={isAnalyzing}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold liquid-btn-primary disabled:opacity-50 cursor-pointer self-start sm:self-auto shrink-0"
                      >
                        {isAnalyzing ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Menganalisis...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Analisis Solusi AI</span>
                          </>
                        )}
                      </button>
                    </div>

                    {analysisError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
                        {analysisError}
                      </div>
                    )}

                    {aiResult && (
                      <div className="mt-3 space-y-3 pt-3 border-t border-violet-200 text-xs">
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                            <span className="text-slate-400 block">Tingkat Kesulitan:</span>
                            <span className="font-bold text-slate-800">{aiResult.tingkatKesulitan}</span>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                            <span className="text-slate-400 block">Estimasi Pengerjaan:</span>
                            <span className="font-bold text-slate-800">{aiResult.estimasiWaktu}</span>
                          </div>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <span className="font-bold block mb-1 text-violet-900">Akar Masalah:</span>
                          <p className="text-slate-700">{aiResult.akarMasalah}</p>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <span className="font-bold block mb-1 text-emerald-900">Langkah Solusi Teknis:</span>
                          <p className="text-slate-700 whitespace-pre-line leading-relaxed">{aiResult.solusiTeknis}</p>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <span className="font-bold block mb-1 text-violet-900">Tindakan Pencegahan:</span>
                          <p className="text-slate-700">{aiResult.tindakanPencegahan}</p>
                        </div>

                        <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
                          {appliedNotice && (
                            <span className="text-xs font-semibold text-emerald-700">
                              Solusi teknis berhasil diterapkan ke tiket.
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={handleApplyAiSolution}
                            className="ml-auto flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Terapkan ke Tiket</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                isCompleted &&
                fullTicket.actionTaken && (
                  <div>
                    <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Ringkasan Penyelesaian
                    </h4>
                    <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 text-emerald-950 leading-relaxed">
                      {fullTicket.actionTaken}
                    </div>
                  </div>
                )
              )}

              {/* CSAT Rating Section when ticket is Selesai */}
              {isCompleted && (
                <div className="p-4 rounded-2xl bg-white/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                        Penilaian Kepuasan Layanan (CSAT)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {fullTicket.csatRating
                          ? 'Penilaian kepuasan sudah tercatat untuk tiket ini.'
                          : 'Beri rating penanganan tiket ini untuk peningkatan kualitas layanan ICT.'}
                      </p>
                    </div>
                    {fullTicket.csatRating && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {fullTicket.csatRating} / 5
                      </span>
                    )}
                  </div>

                  {csatError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                      {csatError}
                    </div>
                  )}

                  {csatSaved && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                      Terima kasih! Penilaian kepuasan Anda telah tersimpan.
                    </div>
                  )}

                  {(!fullTicket.csatRating || isStaff) ? (
                    <form onSubmit={handleSubmitCsat} className="space-y-3">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setCsatRating(star)}
                            className="p-1 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                          >
                            <Star
                              className={`w-6 h-6 transition ${
                                star <= csatRating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={csatComment}
                          onChange={(e) => setCsatComment(e.target.value)}
                          placeholder="Tulis ulasan singkat Anda (opsional)..."
                          className="flex-1 px-3 py-2 rounded-xl text-xs text-slate-800 liquid-input"
                        />
                        <button
                          type="submit"
                          disabled={isSubmittingCsat || csatRating === 0}
                          className="px-4 py-2 rounded-xl text-xs font-semibold liquid-btn-primary disabled:opacity-50 cursor-pointer shrink-0"
                        >
                          {isSubmittingCsat ? 'Menyimpan...' : 'Kirim Rating'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    fullTicket.csatComment && (
                      <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                        "{fullTicket.csatComment}"
                      </p>
                    )
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB 2: TWO-WAY COMMENTS & INTERNAL NOTES */}
          {subTab === 'comments' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {commentsList.length === 0 ? (
                  <p className="text-center text-slate-500 py-6 bg-slate-50 rounded-2xl border border-slate-200">
                    Belum ada komentar atau catatan pada tiket ini.
                  </p>
                ) : (
                  commentsList.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3.5 rounded-2xl border ${
                        c.isInternal
                          ? 'bg-amber-50/80 border-amber-200'
                          : c.authorRole === 'viewer' || c.authorRole === 'user'
                          ? 'bg-white border-slate-200'
                          : 'bg-violet-50/70 border-violet-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {isPublic && (c.authorRole === 'viewer' || c.authorRole === 'user')
                              ? maskReporterName(c.authorName)
                              : c.authorName}
                          </span>
                          {c.isInternal && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded-full">
                              <Lock className="w-2.5 h-2.5" /> Catatan Internal
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(c.createdAt).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                        {c.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendComment} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                {commentError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {commentError}
                  </div>
                )}
                {!isStaff && !defaultAuthorName && (
                  <input
                    type="text"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    placeholder="Nama Anda (opsional)"
                    className="w-full px-3 py-2 rounded-xl liquid-input"
                  />
                )}
                <textarea
                  rows={3}
                  required
                  value={commentMessage}
                  onChange={(e) => setCommentMessage(e.target.value)}
                  placeholder={
                    !isStaff
                      ? 'Tulis balasan atau info tambahan untuk teknisi...'
                      : 'Tulis balasan untuk pelapor atau catatan internal teknisi...'
                  }
                  className="w-full px-3 py-2 rounded-xl liquid-input"
                />
                <div className="flex items-center justify-between gap-2">
                  {isStaff ? (
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-amber-800 font-medium">
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                        className="w-4 h-4 rounded border-amber-300 text-amber-600"
                      />
                      <span>Catatan internal (tidak terlihat pelapor)</span>
                    </label>
                  ) : (
                    <span className="text-[11px] text-slate-500">Komentar terlihat oleh tim Helpdesk.</span>
                  )}
                  <button
                    type="submit"
                    disabled={isSendingComment}
                    className="px-4 py-2 rounded-xl font-semibold liquid-btn-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingComment ? 'Mengirim...' : 'Kirim'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: AUDIT TRAIL / RIWAYAT AKTIVITAS */}
          {subTab === 'history' && (
            <div className="space-y-2.5">
              {historiesList.length === 0 ? (
                <p className="text-center text-slate-500 py-6 bg-slate-50 rounded-2xl border border-slate-200">
                  Belum ada riwayat aktivitas tercatat.
                </p>
              ) : (
                historiesList.map((h) => (
                  <div
                    key={h.id}
                    className="p-3.5 rounded-2xl bg-white/80 border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{h.action}</p>
                      <p className="text-slate-600 mt-0.5">{h.detail}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Oleh: {h.actorName}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(h.createdAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Salin Ringkasan</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-zinc-950 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
};
