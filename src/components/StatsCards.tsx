import React from 'react';
import { HelpdeskTicket } from '../types';
import { CheckCircle2, Clock, Star, Inbox, CalendarDays, BarChart2 } from 'lucide-react';
import { INDO_MONTHS, getWorkdaysInMonth } from '../utils/dateUtils';

interface StatsCardsProps {
  tickets: HelpdeskTicket[];
  year: number;
  month: number;
  onSelectMonth?: (m: number) => void;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ tickets, year, month, onSelectMonth }) => {
  const isAllMonths = month === 0;
  const totalTickets = tickets.length;
  const completed = tickets.filter((t) => t.status === 'Selesai').length;
  const inProgress = tickets.filter((t) => t.status === 'Dalam Proses').length;
  const newTicketsCount = tickets.filter((t) => t.status === 'Baru').length;
  const escalated = tickets.filter((t) => t.status === 'Eskalasi Vendor' || t.status === 'Menunggu Part').length;

  const totalMinutes = tickets.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const avgMinutes = totalTickets > 0 ? Math.round(totalMinutes / totalTickets) : 0;
  const avgDurationFormatted =
    avgMinutes >= 60
      ? `${Math.floor(avgMinutes / 60)}j ${avgMinutes % 60 ? (avgMinutes % 60) + 'm' : ''}`.trim()
      : `${avgMinutes} mnt`;

  const ratedTickets = tickets.filter((t) => typeof t.csatRating === 'number' && (t.csatRating || 0) > 0);
  const avgCsat =
    ratedTickets.length > 0
      ? (ratedTickets.reduce((acc, t) => acc + (t.csatRating || 0), 0) / ratedTickets.length).toFixed(1)
      : null;

  const completionRate = totalTickets > 0 ? Math.round((completed / totalTickets) * 100) : 0;
  const workdaysInMonth = getWorkdaysInMonth(year, month);
  const periodLabel = isAllMonths ? `Tahun ${year}` : `${INDO_MONTHS[month - 1]} ${year}`;

  const monthlyDistribution = React.useMemo(() => {
    if (!isAllMonths) return [];
    return Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      const prefix = `${year}-${String(monthNum).padStart(2, '0')}`;
      const count = tickets.filter((t) => t.date && t.date.startsWith(prefix)).length;
      return {
        monthIndex: monthNum,
        monthName: INDO_MONTHS[i],
        shortName: INDO_MONTHS[i].slice(0, 3),
        count,
      };
    });
  }, [isAllMonths, tickets, year]);

  return (
    <div className="mb-6 space-y-3.5">
      {/* 5 Helpdesk KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Total Tiket */}
        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Tiket</span>
            <div className="p-2 rounded-xl bg-violet-50 text-violet-700">
              <BarChart2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{totalTickets}</span>
            <span className="text-xs text-slate-500">tiket</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate" title={periodLabel}>
            Periode {periodLabel} ({workdaysInMonth.length} hr kerja)
          </p>
        </div>

        {/* Antrean Aktif */}
        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Antrean Aktif</span>
            <div className="p-2 rounded-xl bg-violet-50 text-violet-700">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-violet-700">{newTicketsCount + inProgress}</span>
            <span className="text-xs text-slate-500">tiket</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {newTicketsCount} baru • {inProgress} diproses{escalated > 0 ? ` • ${escalated} eskalasi` : ''}
          </p>
        </div>

        {/* Terselesaikan */}
        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Terselesaikan</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">{completed}</span>
            <span className="text-xs font-semibold text-emerald-700">
              ({completionRate}%)
            </span>
          </div>
          <div className="w-full bg-slate-200/70 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        {/* Rata-rata Durasi Penanganan (MTTR) */}
        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Rata-rata (MTTR)</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{avgDurationFormatted}</span>
            <span className="text-xs text-slate-500">/ tiket</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Total waktu: {Math.round(totalMinutes / 60)} Jam {totalMinutes % 60} mnt
          </p>
        </div>

        {/* Kepuasan Layanan (CSAT) */}
        <div className="liquid-card rounded-2xl p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Kepuasan (CSAT)</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-500">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {avgCsat ? avgCsat : '—'}
            </span>
            <span className="text-xs text-slate-500">/ 5.0</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {ratedTickets.length > 0
              ? `Dari ${ratedTickets.length} ulasan pelapor`
              : 'Belum ada ulasan pelapor'}
          </p>
        </div>
      </div>

      {/* Monthly distribution bar when viewing All Months and tickets exist */}
      {isAllMonths && totalTickets > 0 && (
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-violet-700" />
              Distribusi Tiket Tahun {year}
            </span>
            <span className="text-[11px] text-slate-500">
              Klik bulan untuk memfilter data
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
            {monthlyDistribution.map((m) => {
              const hasData = m.count > 0;
              return (
                <button
                  key={m.monthIndex}
                  type="button"
                  onClick={() => onSelectMonth && onSelectMonth(m.monthIndex)}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition cursor-pointer ${
                    hasData
                      ? 'bg-violet-50/80 border-violet-200 hover:bg-violet-100/80'
                      : 'bg-white/60 border-slate-200/70 hover:bg-white text-slate-400'
                  }`}
                  title={`${m.monthName} ${year}: ${m.count} tiket terdaftar`}
                >
                  <span className={`text-[11px] font-semibold ${hasData ? 'text-violet-900' : 'text-slate-500'}`}>
                    {m.shortName}
                  </span>
                  <span
                    className={`mt-1 text-xs font-bold px-2 py-0.2 rounded-full ${
                      hasData ? 'bg-violet-700 text-white' : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {m.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
