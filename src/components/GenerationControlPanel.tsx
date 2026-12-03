import React from 'react';
import {
  FileSpreadsheet,
  FileText,
  Plus,
  Calendar,
  Eye,
  EyeOff,
} from 'lucide-react';
import { INDO_MONTHS, getWorkdaysInMonth } from '../utils/dateUtils';

interface GenerationControlPanelProps {
  year: number;
  month: number;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onAddNewTicket: () => void;
  ticketsCount: number;
  showReporterColumn: boolean;
  onToggleReporterColumn: () => void;
}

export const GenerationControlPanel: React.FC<GenerationControlPanelProps> = ({
  year,
  month,
  onYearChange,
  onMonthChange,
  onExportExcel,
  onExportPdf,
  onAddNewTicket,
  ticketsCount,
  showReporterColumn,
  onToggleReporterColumn,
}) => {
  const workdays = getWorkdaysInMonth(year, month);
  const currentMonthName = month === 0 ? 'Semua Bulan' : INDO_MONTHS[month - 1];
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="liquid-glass rounded-2xl px-4 py-3.5 mb-6 flex flex-wrap items-center justify-between gap-3">
      {/* Left: Period Filter */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-zinc-600 font-semibold pr-1">
          <Calendar className="w-4 h-4 text-violet-700" />
          <span className="hidden sm:inline">Periode:</span>
        </div>

        <select
          value={month}
          onChange={(e) => onMonthChange(Number(e.target.value))}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-900 liquid-input cursor-pointer"
        >
          <option value={0}>Semua Bulan</option>
          {INDO_MONTHS.map((m, idx) => (
            <option key={m} value={idx + 1}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={year}
          onChange={(e) => onYearChange(Number(e.target.value))}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-900 liquid-input cursor-pointer"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <span className="hidden md:inline text-[11px] text-zinc-500 pl-1">
          {currentMonthName} {year} • {workdays.length} hari kerja
        </span>
      </div>

      {/* Right: Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleReporterColumn}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
            showReporterColumn
              ? 'bg-white border-zinc-200 text-zinc-700 hover:bg-violet-50'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {showReporterColumn ? (
            <Eye className="w-3.5 h-3.5 text-violet-700" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span className="hidden sm:inline">
            {showReporterColumn ? 'Pelapor: Tampil' : 'Pelapor: Tersembunyi'}
          </span>
        </button>

        <button
          type="button"
          onClick={onAddNewTicket}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold text-xs liquid-btn-primary cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Tiket</span>
        </button>

        <button
          type="button"
          onClick={onExportExcel}
          disabled={ticketsCount === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer bg-emerald-600 hover:bg-emerald-700"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Excel</span>
        </button>

        <button
          type="button"
          onClick={onExportPdf}
          disabled={ticketsCount === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer bg-rose-600 hover:bg-rose-700"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>PDF</span>
        </button>
      </div>
    </div>
  );
};
