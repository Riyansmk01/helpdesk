import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Send,
  User,
  Building2,
  Layers,
  Tag,
  FileText,
  MessageSquareText,
  CheckCircle2,
  ArrowRight,
  Clock,
  ShieldCheck,
  RefreshCw,
  Search,
  ChevronRight,
  ImagePlus,
  X,
  Lightbulb,
  Phone,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_SUBCATEGORIES } from '../utils/dateUtils';
import { ComplaintPayload, DepartmentItem, HelpdeskTicket, KnowledgeArticle, UserRole } from '../types';
import { matchKnowledgeBaseSuggestion, computeQueueNumberMap } from '../utils/helpdeskUtils';
import { TicketStubCard } from './TicketStubCard';

interface ComplaintFormProps {
  institutionName: string;
  departmentName: string;
  tickets: HelpdeskTicket[];
  departments?: DepartmentItem[];
  kbArticles?: KnowledgeArticle[];
  initialCategory?: string;
  defaultReporterName?: string;
  defaultReporterDept?: string;
  defaultReporterContact?: string;
  userRole: UserRole;
  onSubmitted: (ticket: HelpdeskTicket) => void;
  onGoToRecap: () => void;
  onGoToKb: () => void;
  onViewTicket: (ticket: HelpdeskTicket) => void;
}

const categoryList = CATEGORIES.filter((c) => c !== 'Semua');
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export const ComplaintForm: React.FC<ComplaintFormProps> = ({
  institutionName,
  departmentName,
  tickets = [],
  departments = [],
  kbArticles = [],
  initialCategory,
  defaultReporterName = '',
  defaultReporterDept = '',
  defaultReporterContact = '',
  userRole,
  onSubmitted,
  onGoToRecap,
  onGoToKb,
  onViewTicket,
}) => {
  const defaultCat =
    initialCategory && categoryList.includes(initialCategory)
      ? initialCategory
      : categoryList[0];
  const [reporterName, setReporterName] = useState(defaultReporterName);
  const [reporterDept, setReporterDept] = useState(defaultReporterDept);
  const [category, setCategory] = useState(defaultCat);
  const [subCategory, setSubCategory] = useState(
    CATEGORY_SUBCATEGORIES[defaultCat]?.[0] || ''
  );

  useEffect(() => {
    if (defaultReporterName && !reporterName) {
      setReporterName(defaultReporterName);
    }
  }, [defaultReporterName]);

  useEffect(() => {
    if (defaultReporterDept && !reporterDept) {
      setReporterDept(defaultReporterDept);
    }
  }, [defaultReporterDept]);

  useEffect(() => {
    if (defaultReporterContact && !reporterContact) {
      setReporterContact(defaultReporterContact);
    }
  }, [defaultReporterContact]);

  useEffect(() => {
    if (initialCategory && categoryList.includes(initialCategory)) {
      setCategory(initialCategory);
      setSubCategory(CATEGORY_SUBCATEGORIES[initialCategory]?.[0] || '');
    }
  }, [initialCategory]);
  const [problemTitle, setProblemTitle] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [reporterContact, setReporterContact] = useState(defaultReporterContact);

  // Screenshot attachment
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [attachmentData, setAttachmentData] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<HelpdeskTicket | null>(null);

  // Quick ticket tracking in Hero & Sidebar
  const [heroSearch, setHeroSearch] = useState('');
  const [trackQuery, setTrackQuery] = useState('');

  const subCategories = CATEGORY_SUBCATEGORIES[category] || ['Gangguan Umum'];
  const queueMap = useMemo(() => computeQueueNumberMap(tickets), [tickets]);
  const faqSuggestion = useMemo(
    () => matchKnowledgeBaseSuggestion(problemTitle, kbArticles),
    [problemTitle, kbArticles]
  );

  const trackedTickets = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) {
      return tickets.slice(0, 4);
    }
    return tickets
      .filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(q) ||
          t.problemTitle.toLowerCase().includes(q) ||
          (userRole !== 'viewer' && t.reporterName.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [tickets, trackQuery, userRole]);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim().toLowerCase();
    if (!q) return;
    const exact = tickets.find((t) => t.ticketNumber.toLowerCase() === q);
    if (exact) {
      onViewTicket(exact);
      return;
    }
    setTrackQuery(heroSearch.trim());
    const partial = tickets.find(
      (t) =>
        t.ticketNumber.toLowerCase().includes(q) ||
        t.problemTitle.toLowerCase().includes(q)
    );
    if (partial) {
      onViewTicket(partial);
    }
  };

  const handleCategoryChange = (newCategory: string) => {
    setCategory(newCategory);
    const nextSubs = CATEGORY_SUBCATEGORIES[newCategory] || ['Gangguan Umum'];
    setSubCategory(nextSubs[0] || '');
  };

  const processFile = (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Lampiran harus berupa gambar (PNG, JPG, atau WEBP).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Ukuran gambar melebihi batas maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentName(file.name);
        setAttachmentData(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const clearAttachment = () => {
    setAttachmentName(null);
    setAttachmentData(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (
      !reporterName.trim() ||
      !reporterDept.trim() ||
      !category.trim() ||
      !subCategory.trim() ||
      !problemTitle.trim() ||
      !problemDescription.trim()
    ) {
      setErrorMsg('Mohon lengkapi seluruh kolom wajib sebelum mengirim pengaduan.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: ComplaintPayload = {
        reporterName: reporterName.trim(),
        reporterDept: reporterDept.trim(),
        reporterContact: reporterContact.trim() || undefined,
        category,
        subCategory,
        problemTitle: problemTitle.trim(),
        problemDescription: problemDescription.trim(),
        attachmentName: attachmentName || undefined,
        attachmentData: attachmentData || undefined,
      };

      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim pengaduan.');
      }

      setSubmittedTicket(data.ticket);
      onSubmitted(data.ticket);
      setReporterName('');
      setReporterDept('');
      setReporterContact('');
      setProblemTitle('');
      setProblemDescription('');
      clearAttachment();
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengirim pengaduan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setSubmittedTicket(null);
    setErrorMsg(null);
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Baru':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      case 'Dalam Proses':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Selesai':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Eskalasi Vendor':
      case 'Menunggu Part':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Action-First Hero Header */}
      <section className="liquid-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              {departmentName} • {institutionName} • Senin – Jumat, 07:30 – 16:30 WIB
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Ada kendala IT hari ini? Laporkan langsung ke tim kami.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Isi formulir pengaduan di bawah untuk mendapatkan nomor tiket resmi, atau lacak progres tiket Anda melalui pencarian cepat.
            </p>
          </div>

          <form onSubmit={handleHeroSearchSubmit} className="flex items-center gap-2 w-full lg:w-80 shrink-0">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Cek nomor tiket (TKT-...)"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl text-xs text-slate-900 liquid-input"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold liquid-btn-primary cursor-pointer shrink-0"
            >
              Lacak
            </button>
          </form>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Main Helpdesk Complaint Form */}
        <div className="lg:col-span-7 liquid-glass-strong rounded-3xl p-6 sm:p-8">
          {submittedTicket ? (
            <div className="py-4 space-y-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Tiket Antrian Anda Telah Dibuat
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  Laporan Anda masuk ke antrean {departmentName} secara real-time. Klik kartu tiket di bawah untuk melihat progres atau diskusi dengan teknisi.
                </p>
              </div>

              <TicketStubCard
                ticket={submittedTicket}
                queueNumber={submittedTicket.queueNumber ?? queueMap.get(submittedTicket.id)}
                institutionName={institutionName}
                isPublic={false}
                onViewDetail={onViewTicket}
              />

              {submittedTicket.reporterContact && (
                <p className="text-center text-[11px] text-violet-700 font-medium">
                  Pembaruan status akan dikirimkan ke: {submittedTicket.reporterContact}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCreateAnother}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold liquid-btn-primary flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Buat Pengaduan Baru</span>
                </button>
                <button
                  type="button"
                  onClick={() => onViewTicket(submittedTicket)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <span>Pantau Progres Tiket</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="pb-4 mb-5 border-b border-slate-200/70">
                <h3 className="text-lg font-bold tracking-tight text-slate-900">
                  Formulir Pengaduan Gangguan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lengkapi rincian kendala Anda agar teknisi dapat segera menindaklanjuti.
                </p>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {/* Field 1 & 2: Nama & Unit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Nama <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      placeholder="Nama lengkap pelapor"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 liquid-input"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      Unit <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      list="unit-kerja-options"
                      value={reporterDept}
                      onChange={(e) => setReporterDept(e.target.value)}
                      placeholder="Pilih atau ketik unit kerja"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 liquid-input"
                    />
                    <datalist id="unit-kerja-options">
                      {departments.map((d) => (
                        <option key={d.id} value={d.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Field 3 & 4: Kategori & Subkategori */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      Kategori <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={category}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-slate-900 liquid-input cursor-pointer"
                    >
                      {categoryList.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      Subkategori <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={subCategory}
                      onChange={(e) => setSubCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-slate-900 liquid-input cursor-pointer"
                    >
                      {subCategories.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Field 5: Judul + Smart FAQ Deflection */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    Judul <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={problemTitle}
                    onChange={(e) => setProblemTitle(e.target.value)}
                    placeholder="Contoh: WiFi ruang rapat putus-putus atau password akun terkunci"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 liquid-input"
                  />

                  {faqSuggestion && (
                    <div className="mt-2.5 p-3.5 rounded-2xl bg-violet-50/90 border border-violet-200 text-slate-700 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 font-bold text-violet-800">
                          <Lightbulb className="w-4 h-4 text-violet-600 shrink-0" />
                          <span>{faqSuggestion.topic}</span>
                        </div>
                        <button
                          type="button"
                          onClick={onGoToKb}
                          className="text-[11px] font-semibold text-violet-700 hover:underline cursor-pointer shrink-0"
                        >
                          Buka Pusat Bantuan →
                        </button>
                      </div>
                      <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 leading-relaxed">
                        {faqSuggestion.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Field 6: Deskripsi */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <MessageSquareText className="w-3.5 h-3.5 text-slate-400" />
                    Deskripsi <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={problemDescription}
                    onChange={(e) => setProblemDescription(e.target.value)}
                    placeholder="Uraikan gejala gangguan, lokasi ruangan/perangkat, atau pesan error yang muncul..."
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 liquid-input resize-y"
                  />
                </div>

                {/* Screenshot / Photo Attachment (Drag & Drop max 2 MB) */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <ImagePlus className="w-3.5 h-3.5 text-slate-400" />
                    Lampiran Foto / Screenshot Error (Opsional, maks. 2 MB)
                  </label>

                  {attachmentData ? (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={attachmentData}
                          alt="Preview lampiran"
                          className="w-14 h-14 object-cover rounded-xl border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{attachmentName}</p>
                          <p className="text-[11px] text-emerald-700">Siap dikirim bersama tiket</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearAttachment}
                        className="p-1.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                        title="Hapus gambar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`p-4 rounded-2xl border-2 border-dashed text-center cursor-pointer transition ${
                        isDragging
                          ? 'border-violet-500 bg-violet-50/70'
                          : 'border-slate-300/80 bg-white/50 hover:bg-white/80 hover:border-violet-400'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <ImagePlus className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                      <p className="font-medium text-slate-700">
                        Seret & lepas gambar ke sini, atau <span className="text-violet-700 font-semibold">pilih file</span>
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Format PNG, JPG, WEBP • Maksimal 2 MB
                      </p>
                    </div>
                  )}
                </div>

                {/* Optional Notification Contact (WhatsApp / Email) */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    Kontak Notifikasi Status — WhatsApp / Email (Opsional)
                  </label>
                  <input
                    type="text"
                    value={reporterContact}
                    onChange={(e) => setReporterContact(e.target.value)}
                    placeholder="Contoh: 081234567890 atau nama@instansi.ac.id"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 liquid-input"
                  />
                </div>

                {/* Submit Row */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200/70">
                  <span className="text-[11px] text-slate-500">
                    Nomor tiket dicatat otomatis saat pengaduan dikirim.
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold liquid-btn-primary disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Mengirim...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Kirim Pengaduan</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Right Sidebar: Ticket Tracker & Service Info */}
        <div className="lg:col-span-5 space-y-5">
          {/* Quick Ticket Status Lookup */}
          <div className="liquid-glass rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Lacak Status Tiket
                </h3>
                <p className="text-[11px] text-slate-500">
                  Klik tiket untuk melihat progres penanganan & beri ulasan
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToRecap}
                className="text-xs font-semibold text-violet-700 hover:text-violet-800 cursor-pointer shrink-0"
              >
                Lihat Semua
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Cari nomor tiket atau judul kendala..."
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs text-slate-800 liquid-input"
              />
            </div>

            <div className="space-y-2">
              {trackedTickets.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4 bg-white/50 rounded-xl border border-slate-200/70">
                  Tiket tidak ditemukan untuk kata kunci tersebut.
                </p>
              ) : (
                trackedTickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onViewTicket(t)}
                    className="w-full text-left p-3 rounded-2xl bg-white/70 hover:bg-white border border-slate-200/80 transition flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-violet-700">
                          {t.ticketNumber}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadgeStyle(
                            t.status
                          )}`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 truncate mt-1">
                        {t.problemTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {t.reporterName} • {t.reporterDept}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-violet-700 shrink-0 transition" />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Service Workflow & SLA */}
          <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Standar Layanan (SLA) & Alur Tiket
                </h3>
                <p className="text-[11px] text-slate-500">
                  Estimasi respon berdasarkan tingkat urgensi
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200/80">
                <span className="font-bold text-rose-700 block">Kritis</span>
                <span className="text-slate-600">2 Jam</span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80">
                <span className="font-bold text-amber-700 block">Tinggi</span>
                <span className="text-slate-600">4 Jam</span>
              </div>
              <div className="p-2.5 rounded-xl bg-violet-50/80 border border-violet-200/80">
                <span className="font-bold text-violet-700 block">Sedang</span>
                <span className="text-slate-600">1 Hari Kerja</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/60 border border-slate-200/70">
                <span className="w-5 h-5 rounded-full bg-violet-700 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                  1
                </span>
                <p className="text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Tiket Masuk:</strong> Aduan tercatat dan memperoleh nomor pelacakan.
                </p>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/60 border border-slate-200/70">
                <span className="w-5 h-5 rounded-full bg-violet-700 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                  2
                </span>
                <p className="text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Penanganan Teknisi:</strong> Verifikasi prioritas, penugasan, dan perbaikan.
                </p>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/60 border border-slate-200/70">
                <span className="w-5 h-5 rounded-full bg-violet-700 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                  3
                </span>
                <p className="text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Selesai & Ulasan:</strong> Pengguna dapat memberi rating kepuasan layanan.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/70 flex items-center gap-2 text-xs text-slate-600">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Operasional: <strong className="text-slate-800">Senin – Jumat, 07:30 – 16:30 WIB</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
