import React, { useState, useEffect } from 'react';
import { DepartmentItem, HelpdeskTicket, PriorityLevel, TicketStatus } from '../types';
import {
  ArrowLeft,
  Sparkles,
  Check,
  RefreshCw,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_SUBCATEGORIES, getWorkdaysInMonth, INDO_DAYS } from '../utils/dateUtils';

interface TechnicianOption {
  id: string;
  name: string;
  username: string;
  role: string;
}

interface TicketEditModalProps {
  isOpen: boolean;
  ticket: HelpdeskTicket | null;
  departments?: DepartmentItem[];
  technicians?: TechnicianOption[];
  year: number;
  month: number;
  onClose: () => void;
  onSave: (ticket: HelpdeskTicket) => void;
}

export const TicketEditModal: React.FC<TicketEditModalProps> = ({
  isOpen,
  ticket,
  departments = [],
  technicians = [],
  year,
  month,
  onClose,
  onSave,
}) => {
  const workdays = getWorkdaysInMonth(year, month);

  const [formData, setFormData] = useState<Partial<HelpdeskTicket>>({});
  const [isGeneratingSolution, setIsGeneratingSolution] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValidationError(null);
    setAiNotice(null);
    if (ticket) {
      setFormData(ticket);
    } else {
      const effectiveMonth = month === 0 ? (new Date().getMonth() + 1) : month;
      const monthPrefix = `${year}-${String(effectiveMonth).padStart(2, '0')}`;
      const defaultWorkday =
        workdays.find((w) => w.dateStr.startsWith(monthPrefix)) ||
        workdays[0] || {
          dateStr: `${monthPrefix}-01`,
          dayName: 'Senin',
        };
      const defaultCategory = 'Jaringan & Internet';
      setFormData({
        id: `ticket-${Date.now()}`,
        ticketNumber: `TKT-${year}${String(effectiveMonth).padStart(2, '0')}-${String(Math.floor(Math.random() * 900) + 100)}`,
        date: defaultWorkday.dateStr,
        dayName: defaultWorkday.dayName,
        time: '08:30 WIB',
        reporterName: '',
        reporterDept: '',
        category: defaultCategory,
        subCategory: CATEGORY_SUBCATEGORIES[defaultCategory]?.[0] || '',
        priority: 'Sedang',
        problemTitle: '',
        problemDescription: '',
        technicianName: 'Tim Support IT',
        durationMinutes: 45,
        durationFormatted: '45 Menit',
        rootCause: '',
        actionTaken: '',
        preventiveAction: '',
        status: 'Selesai',
      });
    }
  }, [ticket, isOpen, year, month]);

  if (!isOpen) return null;

  const currentCategory = formData.category || 'Jaringan & Internet';
  const subCategoryOptions = CATEGORY_SUBCATEGORIES[currentCategory] || ['Gangguan Umum'];

  const handleCategoryChange = (newCat: string) => {
    const nextSubs = CATEGORY_SUBCATEGORIES[newCat] || ['Gangguan Umum'];
    setFormData((prev) => ({
      ...prev,
      category: newCat,
      subCategory: nextSubs[0] || '',
    }));
  };

  const handleDateChange = (dateStr: string) => {
    const selected = workdays.find((w) => w.dateStr === dateStr);
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        date: selected.dateStr,
        dayName: selected.dayName,
      }));
    } else {
      const d = new Date(dateStr);
      const dayName = INDO_DAYS[d.getDay()] || 'Senin';
      setFormData((prev) => ({
        ...prev,
        date: dateStr,
        dayName,
      }));
    }
  };

  const handleAutoGenerateSolution = async () => {
    if (!formData.problemTitle && !formData.problemDescription) {
      setValidationError('Harap isi judul atau deskripsi keluhan terlebih dahulu agar AI dapat menganalisis.');
      return;
    }

    setValidationError(null);
    setIsGeneratingSolution(true);
    setAiNotice(null);

    try {
      const res = await fetch('/api/analyze-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemTitle: formData.problemTitle,
          problemDescription: formData.problemDescription,
          category: formData.category,
          priority: formData.priority,
        }),
      });

      if (!res.ok) {
        throw new Error('Gagal menghubungi AI service.');
      }

      const data = await res.json();
      setFormData((prev) => ({
        ...prev,
        rootCause: data.akarMasalah || prev.rootCause,
        actionTaken: data.solusiTeknis || prev.actionTaken,
        preventiveAction: data.tindakanPencegahan || prev.preventiveAction,
        durationFormatted: data.estimasiWaktu || prev.durationFormatted,
      }));

      setAiNotice('Solusi teknis & akar masalah berhasil di-generate secara otomatis oleh AI!');
    } catch (err: any) {
      setAiNotice(`Gagal generate solusi: ${err.message}`);
    } finally {
      setIsGeneratingSolution(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.problemTitle || !formData.reporterName) {
      setValidationError('Mohon lengkapi Nama Pelapor dan Judul Gangguan.');
      return;
    }
    setValidationError(null);

    const dur = formData.durationMinutes !== undefined ? Number(formData.durationMinutes) : 0;
    const durFormatted =
      dur > 0
        ? dur >= 60
          ? `${Math.floor(dur / 60)} Jam ${dur % 60 ? (dur % 60) + ' Menit' : ''}`.trim()
          : `${dur} Menit`
        : '-';

    const finalTicket: HelpdeskTicket = {
      id: formData.id || `ticket-${Date.now()}`,
      ticketNumber: formData.ticketNumber || `TKT-${year}${month}-001`,
      date: formData.date || workdays[0]?.dateStr || `${year}-${String(month).padStart(2, '0')}-01`,
      dayName: formData.dayName || 'Senin',
      time: formData.time || '09:00 WIB',
      reporterName: formData.reporterName || 'Staf',
      reporterDept: formData.reporterDept || 'Umum',
      reporterContact: formData.reporterContact ?? null,
      category: formData.category || 'Jaringan & Internet',
      subCategory: formData.subCategory || '',
      priority: (formData.priority as PriorityLevel) || 'Sedang',
      problemTitle: formData.problemTitle || '',
      problemDescription: formData.problemDescription || '',
      technicianName: formData.technicianName || 'Tim Support IT',
      assignedToId: formData.assignedToId ?? null,
      durationMinutes: dur,
      durationFormatted: durFormatted,
      rootCause: formData.rootCause ?? '',
      actionTaken: formData.actionTaken ?? '',
      preventiveAction: formData.preventiveAction ?? '',
      status: (formData.status as TicketStatus) || 'Selesai',
      resolutionDate:
        formData.status === 'Selesai'
          ? formData.resolutionDate || `${formData.date} 16:00 WIB`
          : null,
    };

    onSave(finalTicket);
    onClose();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-150">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali</span>
      </button>

      <div className="liquid-glass-strong rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 liquid-modal-header flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-950">
            {ticket ? 'Edit & Tindak Lanjut Tiket Aduan' : 'Tambah Tiket Aduan Baru'}
          </h2>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {validationError && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-300 text-rose-800 text-xs font-medium flex items-center justify-between">
              <span>{validationError}</span>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="text-rose-500 hover:text-rose-700 ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Row 1: Nomor Tiket & Waktu */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nomor Tiket
              </label>
              <input
                type="text"
                required
                value={formData.ticketNumber || ''}
                onChange={(e) => setFormData({ ...formData, ticketNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs liquid-input"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tanggal (Hari Kerja)
              </label>
              <select
                value={formData.date || ''}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs font-medium liquid-input cursor-pointer"
              >
                {formData.date && !workdays.some((w) => w.dateStr === formData.date) && (
                  <option value={formData.date}>
                    {formData.dayName}, {formData.date}
                  </option>
                )}
                {workdays.map((w) => (
                  <option key={w.dateStr} value={w.dateStr}>
                    {w.formattedShort}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Jam Aduan Masuk
              </label>
              <input
                type="text"
                value={formData.time || '09:00 WIB'}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                placeholder="Contoh: 08:45 WIB"
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
              />
            </div>
          </div>

          {/* Row 2: Pelapor & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nama Pelapor
              </label>
              <input
                type="text"
                required
                value={formData.reporterName || ''}
                onChange={(e) => setFormData({ ...formData, reporterName: e.target.value })}
                placeholder="Contoh: Budi Santoso"
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Divisi / Unit Kerja
              </label>
              {departments.length > 0 ? (
                <select
                  required
                  value={formData.reporterDept || ''}
                  onChange={(e) => setFormData({ ...formData, reporterDept: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl text-xs liquid-input cursor-pointer"
                >
                  <option value="">Pilih Unit Kerja...</option>
                  {formData.reporterDept &&
                    !departments.some((d) => d.name === formData.reporterDept) && (
                      <option value={formData.reporterDept}>{formData.reporterDept}</option>
                    )}
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={formData.reporterDept || ''}
                  onChange={(e) => setFormData({ ...formData, reporterDept: e.target.value })}
                  placeholder="Contoh: Bagian Keuangan & Aset"
                  className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
                />
              )}
            </div>
          </div>

          {/* Row 3: Kategori & Subkategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Kategori Gangguan
              </label>
              <select
                value={currentCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input cursor-pointer"
              >
                {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Subkategori
              </label>
              <select
                value={formData.subCategory || subCategoryOptions[0]}
                onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input cursor-pointer"
              >
                {formData.subCategory && !subCategoryOptions.includes(formData.subCategory) && (
                  <option value={formData.subCategory}>{formData.subCategory}</option>
                )}
                {subCategoryOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Prioritas & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tingkat Prioritas
              </label>
              <select
                value={formData.priority || 'Sedang'}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as PriorityLevel })}
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input cursor-pointer"
              >
                <option value="Rendah">Rendah</option>
                <option value="Sedang">Sedang</option>
                <option value="Tinggi">Tinggi</option>
                <option value="Kritis">Kritis</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Status Tiket
              </label>
              <select
                value={formData.status || 'Selesai'}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as TicketStatus })}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold text-indigo-700 liquid-input cursor-pointer"
              >
                <option value="Baru">Baru (Antrean Pengaduan)</option>
                <option value="Dalam Proses">Dalam Proses</option>
                <option value="Selesai">Selesai</option>
                <option value="Eskalasi Vendor">Eskalasi Vendor</option>
                <option value="Menunggu Part">Menunggu Part</option>
              </select>
            </div>
          </div>

          {/* Problem Title & Description */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Judul Gangguan Singkat
            </label>
            <input
              type="text"
              required
              value={formData.problemTitle || ''}
              onChange={(e) => setFormData({ ...formData, problemTitle: e.target.value })}
              placeholder="Contoh: Koneksi internet WiFi ruang rapat putus-putus"
              className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-slate-700">
                Deskripsi Gangguan / Gejala Masalah
              </label>

              <button
                type="button"
                onClick={handleAutoGenerateSolution}
                disabled={isGeneratingSolution}
                className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-bold transition cursor-pointer"
              >
                {isGeneratingSolution ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menganalisis Solusi AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Generate Solusi Teknis AI Otomatis</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={3}
              value={formData.problemDescription || ''}
              onChange={(e) => setFormData({ ...formData, problemDescription: e.target.value })}
              placeholder="Deskripsikan keluhan pengguna secara rinci..."
              className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
            />
          </div>

          {aiNotice && (
            <div className="p-3 bg-indigo-500/10 border border-indigo-300/60 rounded-2xl text-xs text-indigo-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{aiNotice}</span>
            </div>
          )}

          {/* Root Cause & Action Taken */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Akar Masalah (Root Cause)
              </label>
              <textarea
                rows={2}
                value={formData.rootCause || ''}
                onChange={(e) => setFormData({ ...formData, rootCause: e.target.value })}
                placeholder="Penyebab utama gangguan..."
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tindakan & Solusi Teknis
              </label>
              <textarea
                rows={2}
                value={formData.actionTaken || ''}
                onChange={(e) => setFormData({ ...formData, actionTaken: e.target.value })}
                placeholder="Langkah perbaikan yang dilakukan teknisi..."
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Tindakan Pencegahan (Preventive Action)
            </label>
            <input
              type="text"
              value={formData.preventiveAction || ''}
              onChange={(e) => setFormData({ ...formData, preventiveAction: e.target.value })}
              placeholder="SOP atau langkah agar gangguan tidak terulang kembali..."
              className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Teknisi Penanggung Jawab
              </label>
              <select
                value={formData.technicianName || 'Belum Ditugaskan'}
                onChange={(e) => {
                  const selectedName = e.target.value;
                  const matchedTech = technicians.find((t) => t.name === selectedName);
                  setFormData({
                    ...formData,
                    technicianName: selectedName,
                    assignedToId: matchedTech ? matchedTech.id : null,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input cursor-pointer"
              >
                <option value="Belum Ditugaskan">Belum Ditugaskan</option>
                <option value="Tim Support IT">Tim Support IT</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.role.toUpperCase()})
                  </option>
                ))}
                {formData.technicianName &&
                  formData.technicianName !== 'Belum Ditugaskan' &&
                  formData.technicianName !== 'Tim Support IT' &&
                  !technicians.some((t) => t.name === formData.technicianName) && (
                    <option value={formData.technicianName}>{formData.technicianName}</option>
                  )}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Durasi Penanganan (Menit)
              </label>
              <input
                type="number"
                min="0"
                max="1440"
                value={formData.durationMinutes ?? 45}
                onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl text-xs liquid-input"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/70 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white/75 hover:bg-white text-slate-700 border border-slate-200/80 rounded-xl font-semibold transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl font-bold liquid-btn-primary cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Tiket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
