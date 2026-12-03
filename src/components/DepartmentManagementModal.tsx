import React, { useState } from 'react';
import { DepartmentItem } from '../types';
import { ArrowLeft, Building2, Plus, Trash2 } from 'lucide-react';

interface DepartmentManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: DepartmentItem[];
  onRefresh: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const DepartmentManagementModal: React.FC<DepartmentManagementModalProps> = ({
  isOpen,
  onClose,
  departments,
  onRefresh,
  onShowToast,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambah unit.');
      setName('');
      setCode('');
      onShowToast(`Unit "${data.department.name}" ditambahkan.`, 'success');
      onRefresh();
    } catch (err: any) {
      onShowToast(err.message || 'Gagal menambah unit kerja.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (dept: DepartmentItem) => {
    try {
      const res = await fetch(`/api/departments/${dept.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Gagal menghapus unit kerja.');
      onShowToast(`Unit "${dept.name}" dihapus.`, 'info');
      onRefresh();
    } catch (err: any) {
      onShowToast(err.message || 'Gagal menghapus unit kerja.', 'error');
    }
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
        <div className="px-6 py-4 liquid-modal-header flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-violet-700" />
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-950">
            Master Unit Kerja / Departemen
          </h2>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Unit (mis. Laboratorium Komputer)"
              className="flex-1 px-3 py-2 rounded-xl liquid-input"
            />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Kode (LAB)"
              className="w-full sm:w-24 px-3 py-2 rounded-xl liquid-input uppercase"
            />
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl font-semibold liquid-btn-primary flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </form>

          <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white/80">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-2.5 px-3">Nama Unit Kerja</th>
                  <th className="py-2.5 px-3 w-24">Kode</th>
                  <th className="py-2.5 px-3 w-16 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{d.name}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{d.code || '-'}</td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(d)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Hapus unit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
