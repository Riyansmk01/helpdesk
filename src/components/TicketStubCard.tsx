import React, { useState } from 'react';
import { HelpdeskTicket } from '../types';
import { maskReporterName } from '../utils/helpdeskUtils';
import {
  Clock,
  User,
  Wrench,
  Copy,
  Check,
  ArrowRight,
  Edit2,
  Trash2,
  RotateCcw,
} from 'lucide-react';

interface TicketStubCardProps {
  ticket: HelpdeskTicket;
  queueNumber?: number;
  institutionName?: string;
  isPublic?: boolean;
  showReporter?: boolean;
  onViewDetail: (ticket: HelpdeskTicket) => void;
  onEdit?: (ticket: HelpdeskTicket) => void;
  onDelete?: (ticketId: string) => void;
  onRestore?: (ticketId: string) => void;
  onPermanentDelete?: (ticketId: string) => void;
  showDeletedActions?: boolean;
}

const STATUS_META: Record<string, { pill: string; dot: string }> = {
  Baru: {
    pill: 'bg-white/15 text-white border-white/25',
    dot: 'bg-amber-300 animate-pulse',
  },
  'Dalam Proses': {
    pill: 'bg-amber-300/20 text-amber-100 border-amber-300/40',
    dot: 'bg-amber-300 animate-pulse',
  },
  Selesai: {
    pill: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/40',
    dot: 'bg-emerald-300',
  },
  'Eskalasi Vendor': {
    pill: 'bg-rose-400/25 text-rose-100 border-rose-300/40',
    dot: 'bg-rose-300',
  },
  'Menunggu Part': {
    pill: 'bg-white/10 text-violet-100 border-white/20',
    dot: 'bg-violet-200',
  },
};

const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1];

export const TicketStubCard: React.FC<TicketStubCardProps> = ({
  ticket,
  queueNumber,
  institutionName = 'Helpdesk IT',
  isPublic = true,
  showReporter = true,
  onViewDetail,
  onEdit,
  onDelete,
  onRestore,
  onPermanentDelete,
  showDeletedActions = false,
}) => {
  const [copied, setCopied] = useState(false);
  const statusStyle = STATUS_META[ticket.status] || {
    pill: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    dot: 'bg-zinc-500',
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(ticket.ticketNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const reporterDisplay = isPublic
    ? maskReporterName(ticket.reporterName)
    : ticket.reporterName;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onViewDetail(ticket)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewDetail(ticket);
        }
      }}
      className="relative flex flex-col sm:flex-row rounded-2xl bg-gradient-to-br from-violet-700 via-purple-700 to-violet-800 border border-violet-600/80 shadow-md shadow-violet-950/10 hover:shadow-lg hover:shadow-violet-950/20 transition cursor-pointer group overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
    >
      {/* Main Ticket Body (Royal Purple + Crisp White & Warm Yellow Text) */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-3.5 min-w-0 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-200">
              {institutionName}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusStyle.pill}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
              {ticket.status === 'Dalam Proses' ? 'Diproses' : ticket.status}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-300 text-zinc-950">
              {ticket.priority}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-violet-100 font-mono">
            <Clock className="w-3 h-3 text-amber-300" />
            {ticket.date} • {ticket.time}
          </span>
        </div>

        <div className="min-w-0">
          <h4 className="text-base sm:text-lg font-extrabold text-white group-hover:text-amber-200 transition truncate">
            {ticket.problemTitle}
          </h4>
          <p className="text-xs font-semibold text-amber-200 mt-0.5 truncate">
            {ticket.category}
            {ticket.subCategory ? ` • ${ticket.subCategory}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/15 text-[11px] text-violet-100">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
            {showReporter && (
              <span className="inline-flex items-center gap-1.5 truncate">
                <User className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <strong className="text-white font-semibold">{reporterDisplay}</strong>
                <span className="text-violet-200">({ticket.reporterDept})</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 truncate">
              <Wrench className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{ticket.technicianName}</span>
            </span>
          </div>

          {/* Optional Admin Quick Actions */}
          {(onEdit || onDelete || (showDeletedActions && (onRestore || onPermanentDelete))) && (
            <div
              className="flex items-center gap-1 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {!showDeletedActions && onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(ticket)}
                  aria-label={`Edit tiket ${ticket.ticketNumber}`}
                  className="p-1.5 rounded-lg text-violet-100 hover:bg-white/15 hover:text-white transition cursor-pointer"
                  title="Edit Tiket"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
              {!showDeletedActions && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(ticket.id)}
                  aria-label={`Arsipkan tiket ${ticket.ticketNumber}`}
                  className="p-1.5 rounded-lg text-rose-200 hover:bg-rose-500/30 hover:text-white transition cursor-pointer"
                  title="Arsipkan Tiket"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {showDeletedActions && onRestore && (
                <button
                  type="button"
                  onClick={() => onRestore(ticket.id)}
                  aria-label={`Pulihkan tiket ${ticket.ticketNumber}`}
                  className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-500/30 hover:text-white transition cursor-pointer"
                  title="Pulihkan"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              {showDeletedActions && onPermanentDelete && (
                <button
                  type="button"
                  onClick={() => onPermanentDelete(ticket.id)}
                  aria-label={`Hapus permanen tiket ${ticket.ticketNumber}`}
                  className="p-1.5 rounded-lg text-rose-200 hover:bg-rose-500/30 hover:text-white transition cursor-pointer"
                  title="Hapus Permanen"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Perforated Dashed Tear-Line with Semicircle Notches */}
      <div className="relative border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-white/35 shrink-0">
        {/* Desktop top/bottom notches */}
        <span className="hidden sm:block absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-[#fafafa]" />
        <span className="hidden sm:block absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-[#fafafa]" />
        {/* Mobile left/right notches */}
        <span className="sm:hidden absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-[#fafafa]" />
        <span className="sm:hidden absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#fafafa]" />
      </div>

      {/* Right Ticket Stub (Golden Yellow + Dark Text & Purple Serial) */}
      <div className="sm:w-52 bg-gradient-to-br from-amber-300 via-yellow-200 to-amber-200 p-5 flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
        <div className="text-left sm:text-right">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-950/75 block">
            {queueNumber ? 'No. Antrean' : 'Status Tiket'}
          </span>
          <div className="flex sm:flex-col items-baseline sm:items-end gap-2 sm:gap-0.5 mt-0.5">
            <span className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">
              {queueNumber ? `#${String(queueNumber).padStart(2, '0')}` : 'SELESAI'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-violet-900 hover:text-zinc-950 cursor-pointer"
              title="Salin nomor tiket"
            >
              <span>{ticket.ticketNumber}</span>
              {copied ? (
                <Check className="w-3 h-3 text-emerald-700" />
              ) : (
                <Copy className="w-3 h-3 opacity-80" />
              )}
            </button>
          </div>
        </div>

        {/* Classic Ticket Barcode Strip */}
        <div className="hidden sm:flex items-center gap-[2px] h-7 opacity-90" aria-hidden="true">
          {BARCODE_WIDTHS.map((w, idx) => (
            <span
              key={idx}
              className="h-full bg-zinc-950 rounded-[1px]"
              style={{ width: `${w * 1.6}px` }}
            />
          ))}
        </div>

        <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-zinc-950 group-hover:bg-violet-900 text-amber-300 text-[11px] font-bold shadow-xs transition">
          <span>Detail</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
};
