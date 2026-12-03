import React, { useState, useMemo, useEffect } from 'react';
import { KnowledgeArticle, UserRole } from '../types';
import {
  Search,
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
  Eye,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { CATEGORIES } from '../utils/dateUtils';

interface KnowledgeBaseViewProps {
  articles: KnowledgeArticle[];
  initialArticleId?: string | null;
  userRole: UserRole;
  onRefresh: () => void;
  onGoToComplaint: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const categoryOptions = CATEGORIES.filter((c) => c !== 'Semua');

export const KnowledgeBaseView: React.FC<KnowledgeBaseViewProps> = ({
  articles,
  initialArticleId,
  userRole,
  onRefresh,
  onGoToComplaint,
  onShowToast,
}) => {
  const isStaff = userRole === 'admin' || userRole === 'operator';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [expandedId, setExpandedId] = useState<string | null>(
    initialArticleId || articles[0]?.id || null
  );

  useEffect(() => {
    if (initialArticleId) setExpandedId(initialArticleId);
  }, [initialArticleId]);

  // Staff modal state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<KnowledgeArticle | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categoryOptions[0]);
  const [keywords, setKeywords] = useState('');
  const [summary, setSummary] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteArt, setConfirmDeleteArt] = useState<KnowledgeArticle | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (selectedCategory !== 'Semua' && a.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [articles, searchQuery, selectedCategory]);

  const handleToggleExpand = (art: KnowledgeArticle) => {
    const next = expandedId === art.id ? null : art.id;
    setExpandedId(next);
    if (next) {
      fetch(`/api/kb/${art.id}/view`, { method: 'POST' }).catch(() => {});
    }
  };

  const openAddModal = () => {
    setEditingArticle(null);
    setTitle('');
    setCategory(categoryOptions[0]);
    setKeywords('');
    setSummary('');
    setStepsText('');
    setIsPublished(true);
    setIsEditorOpen(true);
  };

  const openEditModal = (art: KnowledgeArticle) => {
    setEditingArticle(art);
    setTitle(art.title);
    setCategory(art.category);
    setKeywords(art.keywords);
    setSummary(art.summary);
    setStepsText(art.steps.join('\n'));
    setIsPublished(art.isPublished);
    setIsEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        title,
        category,
        keywords,
        summary,
        steps: stepsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        isPublished,
      };
      const url = editingArticle ? `/api/kb/${editingArticle.id}` : '/api/kb';
      const method = editingArticle ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan artikel.');
      onShowToast(
        editingArticle ? 'Artikel panduan diperbarui.' : 'Artikel panduan baru ditambahkan.',
        'success'
      );
      setIsEditorOpen(false);
      onRefresh();
    } catch (err: any) {
      onShowToast(err.message || 'Gagal menyimpan artikel.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteArt) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/kb/${confirmDeleteArt.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Gagal menghapus artikel.');
      onShowToast(`Artikel "${confirmDeleteArt.title}" dihapus.`, 'info');
      setConfirmDeleteArt(null);
      onRefresh();
    } catch (err: any) {
      onShowToast(err.message || 'Gagal menghapus artikel.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isEditorOpen) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 animate-in fade-in duration-150">
        <button
          type="button"
          onClick={() => setIsEditorOpen(false)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Panduan</span>
        </button>

        <div className="liquid-glass-strong rounded-3xl overflow-hidden">
          <div className="px-6 py-4 liquid-modal-header">
            <h3 className="text-base font-extrabold text-zinc-950">
              {editingArticle ? 'Edit Artikel Panduan' : 'Tambah Artikel Panduan'}
            </h3>
          </div>

          <form onSubmit={handleSave} className="p-6 space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Judul Panduan</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl liquid-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl liquid-input cursor-pointer"
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kata Kunci (pisahkan koma)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="wifi,putus,internet"
                  className="w-full px-3 py-2 rounded-xl liquid-input"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ringkasan Singkat</label>
              <input
                type="text"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-xl liquid-input"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Langkah-langkah (1 langkah per baris)
              </label>
              <textarea
                rows={4}
                required
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                placeholder={'Langkah pertama\nLangkah kedua\nLangkah ketiga'}
                className="w-full px-3 py-2 rounded-xl liquid-input"
              />
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-violet-700"
              />
              <span className="font-medium text-slate-700">Publikasikan ke pengguna umum</span>
            </label>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl font-semibold liquid-btn-primary flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isSaving ? 'Menyimpan...' : 'Simpan'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header / Search Card */}
      <div className="liquid-glass rounded-3xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-violet-700 text-xs font-semibold mb-1">
              <BookOpen className="w-4 h-4" />
              <span>Pusat Bantuan Mandiri</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Panduan & Troubleshooting IT
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Temukan solusi cepat untuk kendala jaringan, akun, printer, dan aplikasi sebelum mengirim tiket pengaduan.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {isStaff && (
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold liquid-btn-primary flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Panduan</span>
              </button>
            )}
            <button
              type="button"
              onClick={onGoToComplaint}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 text-violet-700" />
              <span>Masih Bermasalah? Buat Tiket</span>
            </button>
          </div>
        </div>

        {/* Search & Category Chips */}
        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari panduan (mis. wifi, password, printer, error 500)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs sm:text-sm liquid-input"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-slate-800 liquid-input cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'Semua' ? 'Semua Kategori' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {confirmDeleteArt && (
        <div
          role="alertdialog"
          aria-modal="false"
          aria-labelledby="kb-delete-title"
          className="liquid-glass rounded-2xl p-4 border border-rose-200/80 bg-rose-50/70 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p id="kb-delete-title" className="text-xs font-extrabold text-rose-900">
              Hapus panduan "{confirmDeleteArt.title}"?
            </p>
            <p className="text-[11px] text-rose-700 mt-0.5">
              Artikel yang dihapus tidak dapat dikembalikan ke Pusat Bantuan.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDeleteArt(null)}
              disabled={isDeleting}
              className="px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
            </button>
          </div>
        </div>
      )}

      {/* Articles List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-10 text-center text-slate-500 text-xs">
            Belum ada artikel panduan yang cocok dengan pencarian Anda.
          </div>
        ) : (
          filtered.map((art) => {
            const isExpanded = expandedId === art.id;
            return (
              <div
                key={art.id}
                className="liquid-glass rounded-2xl overflow-hidden transition"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onClick={() => handleToggleExpand(art)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleExpand(art);
                    }
                  }}
                  className="p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-white/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 transition"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      <span className="font-semibold text-violet-700 bg-violet-50 px-2.5 py-0.5 rounded-full border border-violet-200">
                        {art.category}
                      </span>
                      {!art.isPublished && isStaff && (
                        <span className="font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          Draft
                        </span>
                      )}
                      <span className="text-slate-400 flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {art.views} dibaca
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {art.title}
                    </h3>
                    <p className="text-xs text-slate-600">{art.summary}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isStaff && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(art);
                          }}
                          className="p-1.5 rounded-xl text-slate-500 hover:text-violet-700 hover:bg-violet-50 transition cursor-pointer"
                          title="Edit panduan"
                          aria-label={`Edit panduan ${art.title}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteArt(art);
                          }}
                          className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                          title="Hapus panduan"
                          aria-label={`Hapus panduan ${art.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <span className="p-1.5 text-slate-400">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-3 border-t border-slate-200/70 bg-white/50 space-y-3 text-xs">
                    <p className="font-bold text-slate-800">Langkah Penyelesaian Mandiri:</p>
                    <ol className="space-y-2">
                      {art.steps.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/80 border border-slate-200/70 text-slate-700"
                        >
                          <span className="w-5 h-5 rounded-full bg-violet-700 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
