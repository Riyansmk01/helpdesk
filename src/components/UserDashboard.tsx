import React, { useMemo, useState } from 'react';
import {
  Search,
  MessageSquarePlus,
  BookOpen,
  Ticket,
  Clock,
  CheckCircle2,
  Star,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { HelpdeskTicket, KnowledgeArticle, UserAccount } from '../types';
import { computeQueueNumberMap } from '../utils/helpdeskUtils';
import { TicketStubCard } from './TicketStubCard';

interface UserDashboardProps {
  institutionName: string;
  departmentName: string;
  currentUser: UserAccount | null;
  tickets: HelpdeskTicket[];
  kbArticles: KnowledgeArticle[];
  globalStats: {
    activeTickets: number;
    completedTickets: number;
    avgCsat: number | null;
  } | null;
  onCreateTicket: () => void;
  onGoToRecap: () => void;
  onOpenKb: (articleId?: string) => void;
  onViewTicket: (ticket: HelpdeskTicket) => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  institutionName,
  departmentName,
  currentUser,
  tickets,
  kbArticles,
  globalStats,
  onCreateTicket,
  onGoToRecap,
  onOpenKb,
  onViewTicket,
}) => {
  const [trackQuery, setTrackQuery] = useState('');

  const queueMap = useMemo(() => computeQueueNumberMap(tickets), [tickets]);

  // Strict privacy: user dashboard only displays tickets belonging to currentUser
  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) => Boolean(currentUser?.id && t.createdById === currentUser.id)
      ),
    [tickets, currentUser?.id]
  );

  const myActiveTickets = useMemo(
    () =>
      myTickets
        .filter((t) => t.status !== 'Selesai' && !t.deletedAt)
        .slice()
        .sort(
          (a, b) =>
            (a.queueNumber ?? queueMap.get(a.id) ?? 9999) -
            (b.queueNumber ?? queueMap.get(b.id) ?? 9999)
        ),
    [myTickets, queueMap]
  );

  const stats = useMemo(() => {
    const myActive = myActiveTickets.length;
    const myCompleted = myTickets.filter((t) => t.status === 'Selesai').length;
    return {
      mine: myTickets.length,
      myActive,
      myCompleted,
      systemActive: globalStats?.activeTickets ?? myActive,
      avgCsat: globalStats?.avgCsat ?? null,
    };
  }, [myTickets, myActiveTickets.length, globalStats]);

  const searchMatches = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return [];
    return myTickets
      .filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(q) ||
          t.problemTitle.toLowerCase().includes(q) ||
          t.reporterDept.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [trackQuery, myTickets]);

  const topArticles = useMemo(
    () => kbArticles.filter((a) => a.isPublished).slice(0, 3),
    [kbArticles]
  );

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchMatches.length > 0) {
      onViewTicket(searchMatches[0]);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Bar: Clean Greeting & Search */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-zinc-200/80">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-violet-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Antrean Real-Time Aktif • {departmentName}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950">
            {currentUser ? `Halo, ${currentUser.name}` : 'Dashboard Layanan User'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600">
            Laporkan kendala teknis ke tim IT {institutionName} dan pantau antrean tiket Anda secara langsung.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto lg:min-w-[430px]">
          <form onSubmit={handleTrackSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={trackQuery}
              onChange={(e) => setTrackQuery(e.target.value)}
              placeholder="Lacak nomor tiket (TKT-...) atau judul"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-zinc-900 liquid-input"
            />
          </form>
          <button
            type="button"
            onClick={onCreateTicket}
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold liquid-btn-primary flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Buat Tiket</span>
          </button>
        </div>
      </section>

      {/* Instant Search Results */}
      {trackQuery.trim().length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-800">
              Hasil Pencarian "{trackQuery}" ({searchMatches.length})
            </p>
            <button
              type="button"
              onClick={() => setTrackQuery('')}
              className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
            >
              Bersihkan
            </button>
          </div>
          {searchMatches.length === 0 ? (
            <p className="text-xs text-zinc-500 p-4 rounded-2xl bg-white/80 border border-zinc-200/80">
              Tidak ditemukan tiket yang cocok dengan kata kunci tersebut.
            </p>
          ) : (
            <div className="space-y-3">
              {searchMatches.map((t) => (
                <TicketStubCard
                  key={t.id}
                  ticket={t}
                  queueNumber={t.queueNumber ?? queueMap.get(t.id)}
                  institutionName={institutionName}
                  isPublic={false}
                  onViewDetail={onViewTicket}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4 Clean KPI Tiles */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-card rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-500">Tiket Saya</p>
            <p className="text-2xl font-extrabold text-zinc-950 mt-0.5">{stats.mine}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200/70 flex items-center justify-center text-violet-700 shrink-0">
            <Ticket className="w-5 h-5" />
          </div>
        </div>

        <div className="liquid-card rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-500">Antrean Aktif Saya</p>
            <p className="text-2xl font-extrabold text-amber-700 mt-0.5">{stats.myActive}</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Total antrean layanan: {stats.systemActive}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="liquid-card rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-500">Tiket Selesai Saya</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-0.5">{stats.myCompleted}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="liquid-card rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-500">Kepuasan Layanan</p>
            <p className="text-2xl font-extrabold text-zinc-950 mt-0.5">{stats.avgCsat || '—'}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-500 shrink-0">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
        </div>
      </section>

      {/* My Queue Tickets (Direct on canvas — no nested glass wrapper clutter) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-zinc-950">Tiket Antrian Saya</h3>
            <p className="text-xs text-zinc-500">
              Klik tiket untuk melihat halaman progres penanganan, diskusi teknisi, atau kirim rating CSAT
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateTicket}
            className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer shrink-0"
          >
            + Buat Tiket Baru
          </button>
        </div>

        {myTickets.length === 0 ? (
          <div className="p-7 rounded-2xl bg-white/85 border border-zinc-200/85 text-center space-y-3">
            <p className="text-sm font-bold text-zinc-900">
              Anda belum memiliki tiket pengaduan
            </p>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">
              Ajukan keluhan teknis untuk langsung memperoleh nomor antrean dan memantau penanganannya secara privat &amp; real-time.
            </p>
            <button
              type="button"
              onClick={onCreateTicket}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold liquid-btn-primary cursor-pointer"
            >
              Buat Tiket Pengaduan
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {myTickets.slice(0, 6).map((t) => (
              <TicketStubCard
                key={t.id}
                ticket={t}
                queueNumber={t.queueNumber ?? queueMap.get(t.id)}
                institutionName={institutionName}
                isPublic={false}
                onViewDetail={onViewTicket}
              />
            ))}
            {myTickets.length > 6 && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onGoToRecap}
                  className="text-xs font-semibold text-violet-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Lihat Semua Tiket Saya ({myTickets.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Privacy Notice Banner instead of exposing other users' queue tickets */}
      <section className="rounded-2xl bg-violet-50/70 border border-violet-200/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-violet-950">
            Privasi &amp; Keamanan Tiket Terjaga
          </p>
          <p className="text-[11px] text-violet-800/85">
            Demi menjaga privasi, Anda hanya dapat melihat riwayat dan detail tiket milik akun Anda sendiri. Saat ini ada {stats.systemActive} antrean aktif sedang ditangani tim ICT.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToRecap}
          className="text-xs font-semibold text-violet-700 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <span>Buka Daftar Tiket Saya</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Compact 3-Column Troubleshooting Guides Strip */}
      <section className="space-y-3.5 pt-2 border-t border-zinc-200/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-violet-700" />
            <h3 className="text-sm font-bold text-zinc-950">Panduan Troubleshooting Populer</h3>
          </div>
          <button
            type="button"
            onClick={() => onOpenKb()}
            className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
          >
            Semua Panduan →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {topArticles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => onOpenKb(art.id)}
              className="liquid-card rounded-2xl p-4 text-left flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 block">
                  {art.category}
                </span>
                <p className="text-xs font-bold text-zinc-900 group-hover:text-violet-700 truncate mt-1">
                  {art.title}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-violet-700 shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
