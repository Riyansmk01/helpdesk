import React from 'react';
import {
  Eye,
  EyeOff,
  SlidersHorizontal,
  MessageSquarePlus,
} from 'lucide-react';
import { INDO_MONTHS, getWorkdaysInMonth } from '../utils/dateUtils';

interface ViewerPeriodBarProps {
  year: number;
  month: number;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  showReporterColumn: boolean;
  onToggleReporterColumn: () => void;
  ticketsCount: number;
  onOpenLogin: () => void;
  onOpenComplaintForm: () => void;
}

export const ViewerPeriodBar: React.FC<ViewerPeriodBarProps> = ({
  year,
  month,
  onYearChange,
  onMonthChange,
  showReporterColumn,
  onToggleReporterColumn,
  onOpenComplaintForm,
}) => {
  const workdays = getWorkdaysInMonth(year, month);
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="liquid-glass rounded-3xl p-4 sm:p-5 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Title & Subtitle */}
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-slate-900/5 text-slate-700 border border-white/80">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Daftar & Rekapitulasi Tiket Helpdesk
              </h2>
              <p className="text-xs text-slate-500">
                Periode {month === 0 ? `Tahun ${year}` : `${INDO_MONTHS[month - 1]} ${year}`} • {workdays.length} hari kerja
              </p>
            </div>
          </div>
        </div>

        {/* Right: Period Dropdowns & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600">Bulan:</span>
            <select
              value={month}
              onChange={(e) => onMonthChange(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 liquid-input cursor-pointer"
            >
              <option value={0}>Semua Bulan (Jan - Des)</option>
              {INDO_MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600">Tahun:</span>
            <select
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 liquid-input cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleReporterColumn}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              showReporterColumn
                ? 'bg-white/70 border-white/80 text-slate-700 hover:bg-white'
                : 'bg-amber-500/15 border-amber-300/60 text-amber-900 hover:bg-amber-500/25'
            }`}
          >
            {showReporterColumn ? (
              <>
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>Pelapor: Tampil</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                <span>Pelapor: Sembunyi</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenComplaintForm}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold liquid-btn-primary cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Buat Tiket</span>
          </button>
        </div>
      </div>
    </div>
  );
};
