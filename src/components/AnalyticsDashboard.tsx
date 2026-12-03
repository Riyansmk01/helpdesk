import React, { useMemo } from 'react';
import { HelpdeskTicket } from '../types';
import {
  BarChart3,
  ShieldCheck,
  Users,
  Star,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { getSlaInfo } from '../utils/helpdeskUtils';

interface AnalyticsDashboardProps {
  tickets: HelpdeskTicket[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ tickets }) => {
  const total = tickets.length;

  // Category distribution
  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tickets) {
      map.set(t.category, (map.get(t.category) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [tickets, total]);

  // Technician performance
  const techStats = useMemo(() => {
    const map = new Map<
      string,
      { total: number; completed: number; minutes: number; slaOnTime: number; csatSum: number; csatCount: number }
    >();
    for (const t of tickets) {
      const name = t.technicianName || 'Belum Ditugaskan';
      const entry = map.get(name) || {
        total: 0,
        completed: 0,
        minutes: 0,
        slaOnTime: 0,
        csatSum: 0,
        csatCount: 0,
      };
      entry.total += 1;
      if (t.status === 'Selesai') {
        entry.completed += 1;
        if (!getSlaInfo(t).isBreached) entry.slaOnTime += 1;
      }
      entry.minutes += t.durationMinutes || 0;
      if (typeof t.csatRating === 'number' && t.csatRating > 0) {
        entry.csatSum += t.csatRating;
        entry.csatCount += 1;
      }
      map.set(name, entry);
    }
    return Array.from(map.entries())
      .map(([name, s]) => ({
        name,
        ...s,
        avgMin: s.total > 0 ? Math.round(s.minutes / s.total) : 0,
        avgCsat: s.csatCount > 0 ? (s.csatSum / s.csatCount).toFixed(1) : '—',
      }))
      .sort((a, b) => b.total - a.total);
  }, [tickets]);

  // SLA compliance overview
  const slaSummary = useMemo(() => {
    let onTime = 0;
    let breached = 0;
    let paused = 0;
    let activeSafe = 0;
    for (const t of tickets) {
      const sla = getSlaInfo(t);
      if (sla.isPaused) paused++;
      else if (sla.isBreached) breached++;
      else if (t.status === 'Selesai') onTime++;
      else activeSafe++;
    }
    return { onTime, breached, paused, activeSafe };
  }, [tickets]);

  // CSAT breakdown
  const csatStats = useMemo(() => {
    const rated = tickets.filter((t) => typeof t.csatRating === 'number' && (t.csatRating || 0) > 0);
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: rated.filter((t) => t.csatRating === star).length,
    }));
    const avg =
      rated.length > 0
        ? (rated.reduce((s, t) => s + (t.csatRating || 0), 0) / rated.length).toFixed(1)
        : null;
    const recentReviews = rated.filter((t) => t.csatComment).slice(0, 5);
    return { totalRated: rated.length, counts, avg, recentReviews };
  }, [tickets]);

  return (
    <div className="space-y-6">
      {/* Top SLA & Performance Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">SLA Tepat Waktu</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{slaSummary.onTime}</p>
          <p className="text-[11px] text-slate-500 mt-1">Tiket selesai sesuai target SLA</p>
        </div>

        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Dalam Batas SLA</span>
            <Clock className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-2xl font-bold text-violet-700">{slaSummary.activeSafe}</p>
          <p className="text-[11px] text-slate-500 mt-1">Tiket aktif masih aman</p>
        </div>

        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Melewati SLA</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-600">{slaSummary.breached}</p>
          <p className="text-[11px] text-slate-500 mt-1">Perlu prioritas penanganan</p>
        </div>

        <div className="liquid-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Rata-rata CSAT</span>
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{csatStats.avg || '—'} / 5.0</p>
          <p className="text-[11px] text-slate-500 mt-1">Berdasarkan {csatStats.totalRated} ulasan</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Distribution */}
        <div className="lg:col-span-6 liquid-glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-violet-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Distribusi Tiket per Kategori ({total} Tiket)
            </h3>
          </div>

          {categoryStats.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Belum ada data tiket.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {categoryStats.map((c) => (
                <div key={c.name} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{c.name}</span>
                    <span className="text-slate-600 font-medium">
                      {c.count} ({c.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-700 to-violet-500"
                      style={{ width: `${c.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CSAT Rating Breakdown */}
        <div className="lg:col-span-6 liquid-glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">
              Kepuasan Layanan Pelapor (CSAT)
            </h3>
          </div>

          <div className="space-y-2 text-xs">
            {csatStats.counts.map((row) => {
              const pct =
                csatStats.totalRated > 0
                  ? Math.round((row.count / csatStats.totalRated) * 100)
                  : 0;
              return (
                <div key={row.star} className="flex items-center gap-3">
                  <span className="w-14 font-semibold text-slate-700 flex items-center gap-1">
                    {row.star} <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-slate-500">{row.count}</span>
                </div>
              );
            })}
          </div>

          {csatStats.recentReviews.length > 0 && (
            <div className="pt-3 border-t border-slate-200/70 space-y-2">
              <p className="text-xs font-bold text-slate-700">Ulasan Terbaru:</p>
              {csatStats.recentReviews.map((r) => (
                <div key={r.id} className="p-2.5 rounded-xl bg-white/70 border border-slate-200/70 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                    <span className="font-mono font-semibold text-violet-700">{r.ticketNumber}</span>
                    <span className="font-bold text-amber-600">{r.csatRating}/5 ★</span>
                  </div>
                  <p className="text-slate-700 italic">"{r.csatComment}"</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Technician Workload & SLA Table */}
      <div className="liquid-glass rounded-3xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200/70 flex items-center gap-2">
          <Users className="w-4 h-4 text-violet-700" />
          <h3 className="text-sm font-bold text-slate-900">
            Rekap Kinerja & Beban Kerja Teknisi
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                <th className="py-3 px-4">Nama Teknisi</th>
                <th className="py-3 px-4 text-center">Total Tiket</th>
                <th className="py-3 px-4 text-center">Selesai</th>
                <th className="py-3 px-4 text-center">SLA Tepat Waktu</th>
                <th className="py-3 px-4 text-center">Rata-rata Durasi</th>
                <th className="py-3 px-4 text-center">CSAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {techStats.map((t) => (
                <tr key={t.name} className="hover:bg-violet-50/30 transition">
                  <td className="py-3 px-4 font-semibold text-slate-900">{t.name}</td>
                  <td className="py-3 px-4 text-center font-bold">{t.total}</td>
                  <td className="py-3 px-4 text-center text-emerald-700 font-semibold">{t.completed}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {t.slaOnTime}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center text-slate-600">{t.avgMin} mnt</td>
                  <td className="py-3 px-4 text-center font-semibold text-amber-700">{t.avgCsat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
