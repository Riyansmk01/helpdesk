import React from 'react';
import { SlidersHorizontal, MessageSquarePlus } from 'lucide-react';
import { INDO_MONTHS, getWorkdaysInMonth } from '../utils/dateUtils';

interface ViewerPeriodBarProps {
  year: number;
  month: number;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  ticketsCount: number;
  onOpenComplaintForm: () => void;
}

export const ViewerPeriodBar: React.FC<ViewerPeriodBarProps> = ({
  year,
  month,
  onYearChange,
  onMonthChange,
  ticketsCount,
  onOpenComplaintForm,
}) => {
  const workdays = getWorkdaysInMonth(year, month);
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="liquid-glass rounded-3xl p-4 sm:p-5 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-violet-50 text-violet-700 border border-violet-200/70">
            <SlidersHorizontal className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-950">
              Daftar Tiket Saya ({ticketsCount})
            </h2>
            <p className="text-xs text-zinc-500">
              Periode {month === 0 ? `Tahun ${year}` : `${INDO_MONTHS[month - 1]} ${year}`} • {workdays.length} hari kerja
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-zinc-600">Bulan:</span>
            <select
              value={month}
              onChange={(e) => onMonthChange(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-800 liquid-input cursor-pointer"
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
            <span className="font-semibold text-zinc-600">Tahun:</span>
            <select
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-800 liquid-input cursor-pointer"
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
