import React, { useState, useMemo, useEffect } from 'react';
import {
  HelpdeskTicket,
  PriorityLevel,
  TicketStatus,
  UserRole,
} from '../types';
import {
  Search,
  Filter,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  ArrowUpDown,
  Calendar,
  User,
  Wrench,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Paperclip,
  Star,
  Archive,
  RotateCcw,
  LayoutGrid,
  Table2,
} from 'lucide-react';
import { CATEGORIES } from '../utils/dateUtils';
import { maskReporterName, getSlaInfo, computeQueueNumberMap } from '../utils/helpdeskUtils';
import { TicketStubCard } from './TicketStubCard';

interface TicketsTableProps {
  tickets: HelpdeskTicket[];
  institutionName?: string;
  currentUserId?: string;
  showReporterColumn: boolean;
  onToggleReporterColumn: () => void;
  onViewDetail: (ticket: HelpdeskTicket) => void;
  onEditTicket: (ticket: HelpdeskTicket) => void;
  onDeleteTicket: (ticketId: string) => void;
  onAnalyzeWithAI: (ticket: HelpdeskTicket) => void;
  userRole: UserRole;
  defaultViewMode?: 'cards' | 'table';
  showDeleted?: boolean;
  onToggleDeleted?: () => void;
  onRestoreTicket?: (ticketId: string) => void;
  onPermanentDeleteTicket?: (ticketId: string) => void;
  onQuickStatusChange?: (ticket: HelpdeskTicket, nextStatus: TicketStatus) => void;
}

const STATUS_TABS = ['Semua', 'Baru', 'Dalam Proses', 'Selesai', 'Eskalasi Vendor'];

export const TicketsTable: React.FC<TicketsTableProps> = ({
  tickets,
  institutionName = 'Helpdesk IT',
  currentUserId,
  showReporterColumn,
  onToggleReporterColumn,
  onViewDetail,
  onEditTicket,
  onDeleteTicket,
  userRole,
  defaultViewMode,
  showDeleted = false,
  onToggleDeleted,
  onRestoreTicket,
  onPermanentDeleteTicket,
  onQuickStatusChange,
}) => {
  const isStaff = userRole === 'admin' || userRole === 'operator';
  const isPublic = !isStaff;
  const [viewMode, setViewMode] = useState<'cards' | 'table'>(
    defaultViewMode || (isPublic ? 'cards' : 'table')
  );
  useEffect(() => {
    if (defaultViewMode) setViewMode(defaultViewMode);
  }, [defaultViewMode]);
  const queueMap = useMemo(() => computeQueueNumberMap(tickets), [tickets]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedStatus, setSelectedStatus] = useState('Semua');
  const [selectedPriority, setSelectedPriority] = useState('Semua');
  const [selectedTechnician, setSelectedTechnician] = useState('Semua');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const availableTechnicians = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.technicianName) set.add(t.technicianName);
    });
    return Array.from(set).sort();
  }, [tickets]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { Semua: tickets.length };
    for (const s of STATUS_TABS.slice(1)) {
      counts[s] = tickets.filter((t) => t.status === s).length;
    }
    return counts;
  }, [tickets]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedStatus, selectedPriority, selectedTechnician, sortOrder, pageSize]);

  const filteredTickets = useMemo(() => {
    let result = [...tickets];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(q) ||
          (!isPublic && t.reporterName.toLowerCase().includes(q)) ||
          t.reporterDept.toLowerCase().includes(q) ||
          t.problemTitle.toLowerCase().includes(q) ||
          (!isPublic && t.problemDescription.toLowerCase().includes(q)) ||
          (t.subCategory && t.subCategory.toLowerCase().includes(q)) ||
          t.technicianName.toLowerCase().includes(q) ||
          (!isPublic && t.actionTaken.toLowerCase().includes(q)) ||
          (t.date && t.date.toLowerCase().includes(q))
      );
    }

    if (selectedCategory !== 'Semua') {
      result = result.filter((t) => t.category === selectedCategory);
    }

    if (selectedStatus !== 'Semua') {
      result = result.filter((t) => t.status === selectedStatus);
    }

    if (selectedPriority !== 'Semua') {
      result = result.filter((t) => t.priority === selectedPriority);
    }

    if (selectedTechnician !== 'Semua') {
      result = result.filter((t) => t.technicianName === selectedTechnician);
    }

    result.sort((a, b) => {
      const dateA = `${a.date} ${a.time}`;
      const dateB = `${b.date} ${b.time}`;
      return sortOrder === 'asc' ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
    });

    return result;
  }, [
    tickets,
    searchQuery,
    selectedCategory,
    selectedStatus,
    selectedPriority,
    selectedTechnician,
    sortOrder,
    isPublic,
  ]);

  const totalItems = filteredTickets.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const paginatedTickets = useMemo(() => {
    return filteredTickets.slice(startIndex, endIndex);
  }, [filteredTickets, startIndex, endIndex]);

  const getPriorityBadge = (priority: PriorityLevel) => {
    switch (priority) {
      case 'Kritis':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Kritis
          </span>
        );
      case 'Tinggi':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Tinggi
          </span>
        );
      case 'Sedang':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-50 text-violet-700 border border-violet-200">
            Sedang
          </span>
        );
      case 'Rendah':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
            Rendah
          </span>
        );
    }
  };

  const getStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'Baru':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-violet-50 text-violet-700 border border-violet-200">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-600" />
            Baru
          </span>
        );
      case 'Dalam Proses':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            Diproses
          </span>
        );
      case 'Selesai':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            Selesai
          </span>
        );
      case 'Eskalasi Vendor':
      case 'Menunggu Part':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
            {status === 'Eskalasi Vendor' ? 'Eskalasi' : status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (safeCurrentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (safeCurrentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  const colCount = isPublic
    ? showReporterColumn
      ? 8
      : 7
    : showReporterColumn
    ? 10
    : 9;

  return (
    <div className="liquid-glass rounded-3xl overflow-hidden">
      {/* Helpdesk Queue Status Tabs */}
      <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-slate-200/70 bg-white/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {STATUS_TABS.map((status) => {
            const isActive = selectedStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-violet-700 text-white shadow-xs'
                    : 'bg-white/80 hover:bg-white text-slate-600 border border-slate-200/80'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {statusCounts[status] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center bg-zinc-100 border border-zinc-200 rounded-xl p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-violet-700 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
              title="Tampilan Tiket Antrian"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kartu Tiket</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-violet-700 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
              title="Tampilan Tabel"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Tabel</span>
            </button>
          </div>

          {!isPublic && (
            <>
              {userRole === 'admin' && onToggleDeleted && (
                <button
                  type="button"
                  onClick={onToggleDeleted}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    showDeleted
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{showDeleted ? 'Kembali ke Tiket Aktif' : 'Arsip Terhapus'}</span>
                </button>
              )}

              <button
                onClick={onToggleReporterColumn}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  showReporterColumn
                    ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
              >
                {showReporterColumn ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                    <span>Sembunyikan Pelapor</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-amber-600" />
                    <span>Tampilkan Pelapor</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="p-4 border-b border-slate-200/70 bg-white/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isPublic
                  ? 'Cari nomor tiket, unit, kategori, atau judul...'
                  : 'Cari no tiket, pelapor, subkategori, masalah, solusi...'
              }
              className="w-full pl-10 pr-4 py-2 rounded-xl text-xs text-slate-800 placeholder-slate-400 liquid-input"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            {!isPublic && (
              <select
                value={selectedTechnician}
                onChange={(e) => setSelectedTechnician(e.target.value)}
                className="px-3 py-2 rounded-xl text-slate-700 liquid-input max-w-[155px] cursor-pointer"
              >
                <option value="Semua">Semua Teknisi</option>
                {availableTechnicians.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl text-slate-700 liquid-input cursor-pointer"
            >
              <option value="Semua">Semua Kategori</option>
              {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="px-3 py-2 rounded-xl text-slate-700 liquid-input cursor-pointer"
            >
              <option value="Semua">Semua Prioritas</option>
              <option value="Kritis">Kritis</option>
              <option value="Tinggi">Tinggi</option>
              <option value="Sedang">Sedang</option>
              <option value="Rendah">Rendah</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="flex items-center gap-1 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-semibold transition cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <span>{sortOrder === 'asc' ? 'Terlama' : 'Terbaru'}</span>
            </button>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl">
              <span className="text-[11px] font-medium text-slate-500">Baris:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Ticket Queue Cards or Table */}
      {viewMode === 'cards' ? (
        <div className="p-4 sm:p-5 space-y-3 bg-violet-50/30">
          {paginatedTickets.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <div className="max-w-xs mx-auto flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-400 mb-3">
                  <Filter className="w-5 h-5" />
                </div>
                <p className="font-bold text-zinc-800 text-sm">Belum Ada Tiket Antrian</p>
                <p className="text-xs text-zinc-500 mt-1">
                  {tickets.length === 0
                    ? 'Belum ada pengaduan nyata pada periode ini.'
                    : 'Tidak ada tiket yang cocok dengan filter yang dipilih.'}
                </p>
              </div>
            </div>
          ) : (
            paginatedTickets.map((ticket) => (
              <TicketStubCard
                key={ticket.id}
                ticket={ticket}
                queueNumber={ticket.queueNumber ?? queueMap.get(ticket.id)}
                institutionName={institutionName}
                isPublic={isPublic && (!currentUserId || ticket.createdById !== currentUserId)}
                showReporter={showReporterColumn}
                onViewDetail={onViewDetail}
                onEdit={!isPublic && !showDeleted ? onEditTicket : undefined}
                onDelete={!isPublic && !showDeleted ? onDeleteTicket : undefined}
                showDeletedActions={userRole === 'admin' && showDeleted}
                onRestore={onRestoreTicket}
                onPermanentDelete={onPermanentDeleteTicket}
              />
            ))
          )}
        </div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200/80">
              <th className="py-3 px-3 w-12 text-center">No</th>
              <th className="py-3 px-3 w-32">No. Tiket</th>
              <th className="py-3 px-3 w-36">Tanggal & Jam</th>
              {showReporterColumn && (
                <th className="py-3 px-3 w-40">Pelapor & Unit</th>
              )}
              <th className="py-3 px-3 w-44">Kategori & Prioritas</th>
              <th className="py-3 px-3 min-w-[230px]">
                {isPublic ? 'Judul Keluhan' : 'Keluhan & Akar Masalah'}
              </th>
              {!isPublic && (
                <th className="py-3 px-3 min-w-[220px]">Penanganan & Pencegahan</th>
              )}
              <th className="py-3 px-3 w-40">
                {isPublic ? 'Teknisi PIC' : 'Teknisi & SLA'}
              </th>
              <th className="py-3 px-3 w-28 text-center">Status</th>
              <th className="py-3 px-3 w-28 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60">
            {paginatedTickets.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="py-12 text-center text-slate-400">
                  <div className="max-w-xs mx-auto flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                      <Filter className="w-5 h-5" />
                    </div>
                    <p className="font-bold text-slate-700 text-sm">Tidak Ada Tiket</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {tickets.length === 0
                        ? 'Belum ada data tiket pada periode ini.'
                        : 'Tidak ada tiket yang cocok dengan filter yang dipilih.'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedTickets.map((ticket, index) => {
                const globalIndex = startIndex + index + 1;
                const sla = getSlaInfo(ticket);
                return (
                  <tr
                    key={ticket.id}
                    className="hover:bg-violet-50/35 transition group"
                  >
                    <td className="py-3.5 px-3 text-center text-slate-500 font-medium">
                      {globalIndex}
                    </td>

                    <td className="py-3.5 px-3 font-mono font-bold text-violet-700">
                      <button
                        onClick={() => onViewDetail(ticket)}
                        className="hover:underline text-left cursor-pointer flex items-center gap-1"
                      >
                        <span>{ticket.ticketNumber}</span>
                        {(ticket.hasAttachment || ticket.attachmentData) && (
                          <Paperclip className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex flex-col">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {ticket.dayName}
                        </span>
                        <span className="text-[11px] text-slate-600">{ticket.date}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{ticket.time}</span>
                      </div>
                    </td>

                    {showReporterColumn && (
                      <td className="py-3.5 px-3">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400 shrink-0" />
                            {isPublic && (!currentUserId || ticket.createdById !== currentUserId)
                              ? maskReporterName(ticket.reporterName)
                              : ticket.reporterName}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate max-w-[150px]">
                            {ticket.reporterDept}
                          </span>
                        </div>
                      </td>
                    )}

                    <td className="py-3.5 px-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-slate-800 truncate max-w-[165px]">
                          {ticket.category}
                        </span>
                        {ticket.subCategory && (
                          <span className="text-[11px] text-slate-500 truncate max-w-[165px]">
                            {ticket.subCategory}
                          </span>
                        )}
                        <div className="mt-0.5">{getPriorityBadge(ticket.priority)}</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onViewDetail(ticket)}
                          className="font-semibold text-slate-900 hover:text-violet-700 leading-snug line-clamp-1 text-left cursor-pointer"
                        >
                          {ticket.problemTitle}
                        </button>
                        {!isPublic ? (
                          <>
                            <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                              {ticket.problemDescription}
                            </p>
                            {ticket.rootCause && (
                              <p className="text-[11px] text-amber-800 line-clamp-1">
                                <strong className="font-semibold">Penyebab:</strong> {ticket.rootCause}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-[11px] text-slate-500">
                            Klik untuk melihat timeline progres{ticket.status === 'Selesai' ? ' & beri rating' : ''}.
                          </p>
                        )}
                      </div>
                    </td>

                    {!isPublic && (
                      <td className="py-3.5 px-3">
                        <div className="flex flex-col gap-1">
                          <p className="text-[11px] text-slate-700 line-clamp-2 leading-relaxed">
                            {ticket.actionTaken || <span className="italic text-slate-400">Menunggu penanganan teknisi</span>}
                          </p>
                          {ticket.preventiveAction && (
                            <p className="text-[11px] text-emerald-800 line-clamp-1">
                              <strong className="font-semibold">Pencegahan:</strong> {ticket.preventiveAction}
                            </p>
                          )}
                        </div>
                      </td>
                    )}

                    <td className="py-3.5 px-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-slate-800 flex items-center gap-1 truncate max-w-[145px]">
                          <Wrench className="w-3 h-3 text-slate-400 shrink-0" />
                          {ticket.technicianName}
                        </span>
                        {!isPublic && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                sla.tone === 'rose'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : sla.tone === 'amber'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : sla.tone === 'emerald'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-violet-50 text-violet-700 border-violet-200'
                              }`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                              {sla.statusLabel}
                            </span>
                          </div>
                        )}
                        {ticket.csatRating && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            CSAT {ticket.csatRating}/5
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      {!isPublic && !showDeleted && onQuickStatusChange ? (
                        <select
                          aria-label={`Ubah status tiket ${ticket.ticketNumber}`}
                          value={ticket.status}
                          onChange={(e) =>
                            onQuickStatusChange(ticket, e.target.value as TicketStatus)
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                            ticket.status === 'Selesai'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : ticket.status === 'Dalam Proses'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : ticket.status === 'Baru'
                              ? 'bg-violet-50 text-violet-700 border-violet-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          <option value="Baru">Baru</option>
                          <option value="Dalam Proses">Diproses</option>
                          <option value="Selesai">Selesai</option>
                          <option value="Eskalasi Vendor">Eskalasi</option>
                          <option value="Menunggu Part">Menunggu Part</option>
                        </select>
                      ) : (
                        getStatusBadge(ticket.status)
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => onViewDetail(ticket)}
                          aria-label={`Lihat detail tiket ${ticket.ticketNumber}`}
                          className="px-2.5 py-1 rounded-xl text-violet-700 hover:bg-violet-50 font-semibold transition cursor-pointer flex items-center gap-1"
                          title={isPublic ? 'Lacak Progres Tiket' : 'Lihat Detail & Analisis AI'}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {isPublic && <span className="text-[11px]">Lacak</span>}
                        </button>
                        {!isPublic && !showDeleted && (
                          <>
                            <button
                              onClick={() => onEditTicket(ticket)}
                              aria-label={`Edit tiket ${ticket.ticketNumber}`}
                              className="p-1.5 rounded-xl text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                              title="Edit / Tindak Lanjut Tiket"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteTicket(ticket.id)}
                              aria-label={`Arsipkan tiket ${ticket.ticketNumber}`}
                              className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                              title="Hapus Tiket (Arsipkan)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {userRole === 'admin' && showDeleted && (
                          <>
                            <button
                              onClick={() => onRestoreTicket && onRestoreTicket(ticket.id)}
                              aria-label={`Pulihkan tiket ${ticket.ticketNumber}`}
                              className="p-1.5 rounded-xl text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                              title="Pulihkan Tiket"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onPermanentDeleteTicket && onPermanentDeleteTicket(ticket.id)}
                              aria-label={`Hapus permanen tiket ${ticket.ticketNumber}`}
                              className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Hapus Permanen"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* Pagination Footer */}
      <div className="px-4 py-3.5 bg-white/50 border-t border-slate-200/70 flex flex-col md:flex-row items-center justify-between text-xs text-slate-600 gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            Menampilkan <span className="font-bold text-slate-900">{totalItems === 0 ? 0 : startIndex + 1} - {endIndex}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> tiket
            {totalItems !== tickets.length && (
              <span className="text-slate-500 ml-1">
                (dari {tickets.length} tiket)
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1 text-[11px]">
            <span className="text-slate-500 px-1">Limit:</span>
            {[10, 25, 50, 100].map((limit) => (
              <button
                key={limit}
                type="button"
                onClick={() => setPageSize(limit)}
                className={`px-2 py-0.5 rounded-lg font-semibold transition cursor-pointer ${
                  pageSize === limit
                    ? 'bg-violet-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {limit}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            disabled={safeCurrentPage <= 1}
            className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safeCurrentPage <= 1}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1">
            {getPageNumbers().map((item, idx) => {
              if (item === '...') {
                return (
                  <span key={`ellipsis-${idx}`} className="px-2 text-slate-400">
                    ...
                  </span>
                );
              }
              const pageNum = Number(item);
              const isActive = pageNum === safeCurrentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-7 h-7 flex items-center justify-center rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-violet-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safeCurrentPage >= totalPages}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setCurrentPage(totalPages)}
            disabled={safeCurrentPage >= totalPages}
            className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
