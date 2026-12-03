import React, { useState, useEffect } from "react";
import { KopSurat, ReportConfig } from "../types";
import { ArrowLeft, Check, Building, UserCheck, RefreshCw } from "lucide-react";

interface ReportConfigModalProps {
  isOpen: boolean;
  config: ReportConfig;
  onClose: () => void;
  onSave: (config: KopSurat) => Promise<void>;
}

export const ReportConfigModal: React.FC<ReportConfigModalProps> = ({
  isOpen,
  config,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<KopSurat>({
    nama_instansi: config.institutionName,
    unit_kerja: config.departmentName,
    kota: config.city,
    nama_pimpinan: config.headName,
    jabatan_pimpinan: config.headTitle,
    nip: config.headNip || "",
    nama_koordinator: config.technicianLeadName,
    jabatan_koordinator: config.technicianLeadTitle,
    nip_koordinator: config.technicianLeadNip || "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setFormData({
        nama_instansi: config.institutionName,
        unit_kerja: config.departmentName,
        kota: config.city,
        nama_pimpinan: config.headName,
        jabatan_pimpinan: config.headTitle,
        nip: config.headNip || "",
        nama_koordinator: config.technicianLeadName,
        jabatan_koordinator: config.technicianLeadTitle,
        nip_koordinator: config.technicianLeadNip || "",
      });
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onSave(formData);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal menyimpan konfigurasi kop surat.");
    } finally {
      setIsSaving(false);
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

      <div className="liquid-glass-strong rounded-3xl overflow-hidden">
        <div className="px-6 py-4 liquid-modal-header flex items-center gap-2.5">
          <Building className="w-5 h-5 text-violet-700" />
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-950">
            Pengaturan Kop Surat & Tanda Tangan
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-rose-500/15 border border-rose-300 text-rose-800 rounded-2xl">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nama Instansi / Perusahaan
            </label>
            <input
              type="text"
              required
              value={formData.nama_instansi}
              onChange={(e) =>
                setFormData({ ...formData, nama_instansi: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl text-xs liquid-input"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Divisi / Bagian / Unit Kerja
            </label>
            <input
              type="text"
              required
              value={formData.unit_kerja}
              onChange={(e) =>
                setFormData({ ...formData, unit_kerja: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl text-xs liquid-input"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Kota Dokumen
            </label>
            <input
              type="text"
              required
              value={formData.kota}
              onChange={(e) =>
                setFormData({ ...formData, kota: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl text-xs liquid-input"
            />
          </div>

          <div className="pt-2 border-t border-white/70">
            <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              Pejabat Penandatangan (Pimpinan)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Nama Pimpinan
                </label>
                <input
                  type="text"
                  required
                  value={formData.nama_pimpinan}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nama_pimpinan: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-xl text-xs liquid-input"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Jabatan Pimpinan
                </label>
                <input
                  type="text"
                  required
                  value={formData.jabatan_pimpinan}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      jabatan_pimpinan: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-xl text-xs liquid-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-600 font-semibold mb-1">
                  NIP / ID Pimpinan (Opsional)
                </label>
                <input
                  type="text"
                  value={formData.nip ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, nip: e.target.value })
                  }
                  placeholder="Contoh: 19850312 201001 1 004"
                  className="w-full px-3 py-1.5 rounded-xl text-xs liquid-input"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-white/70">
            <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              Koordinator Tim Helpdesk / Pelaksana
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Nama Koordinator
                </label>
                <input
                  type="text"
                  required
                  value={formData.nama_koordinator}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nama_koordinator: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-xl text-xs liquid-input"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  required
                  value={formData.jabatan_koordinator}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      jabatan_koordinator: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-xl text-xs liquid-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-600 font-semibold mb-1">
                  NIP / ID Koordinator (Opsional)
                </label>
                <input
                  type="text"
                  value={formData.nip_koordinator ?? ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nip_koordinator: e.target.value,
                    })
                  }
                  placeholder="Kosongkan jika tidak ada"
                  className="w-full px-3 py-1.5 rounded-xl text-xs liquid-input"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/70 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white/75 hover:bg-white text-slate-700 border border-slate-200/80 rounded-xl font-semibold transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl font-bold liquid-btn-primary disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              {isSaving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{isSaving ? "Menyimpan..." : "Simpan ke Database"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
