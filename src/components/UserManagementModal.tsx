import React, { useState, useEffect } from 'react';
import { UserAccount } from '../types';
import {
  ArrowLeft,
  UserPlus,
  Users,
  Trash2,
  Shield,
  ShieldAlert,
  UserCheck,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Edit2,
  Check,
} from 'lucide-react';

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
}

export const UserManagementModal: React.FC<UserManagementModalProps> = ({
  isOpen,
  onClose,
  currentUserId,
}) => {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'operator' | 'user'>('user');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit user state
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'operator' | 'user'>('user');
  const [editPassword, setEditPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      setEditingUser(null);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen]);

  const fetchUsers = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar user.');
      setUsers(data.users || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat memuat user.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email: email.trim() || undefined,
          name,
          password,
          role,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat user.');

      setSuccessMsg(`User "${username}" (${role}) berhasil dibuat dan disimpan ke database!`);
      setUsername('');
      setEmail('');
      setName('');
      setPassword('');
      setRole('user');
      fetchUsers();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membuat user baru.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (user: UserAccount) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditEmail(user.email || '');
    setEditRole(user.role);
    setEditPassword('');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim() || null,
          role: editRole,
          ...(editPassword.trim() ? { password: editPassword.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui user.');
      setSuccessMsg(`Akun "${editingUser.username}" berhasil diperbarui.`);
      setEditingUser(null);
      fetchUsers();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui user.');
    } finally {
      setIsUpdating(false);
    }
  };

  const [userToDelete, setUserToDelete] = useState<UserAccount | null>(null);

  const handleDeleteUser = (user: UserAccount) => {
    if (user.id === currentUserId) {
      setErrorMsg('Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan.');
      return;
    }
    setErrorMsg(null);
    setUserToDelete(user);
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      const res = await fetch(`/api/users/${userToDelete.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus user.');
      setSuccessMsg(`User "${userToDelete.username}" berhasil dihapus dari database.`);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghapus user.');
      setUserToDelete(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-in fade-in duration-150">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Workspace</span>
      </button>

      <div className="liquid-glass-strong rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 liquid-modal-header flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-950">
                Manajemen Akun & RBAC
              </h2>
              <p className="text-[11px] text-slate-500">
                Tambah, ubah role/sandi, dan kelola hak akses Admin, Operator, & User
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 text-xs text-slate-700">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form Create New User */}
          <div className="p-4 bg-white/70 border border-slate-200/80 rounded-2xl">
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-1.5 text-xs sm:text-sm">
              <UserPlus className="w-4 h-4 text-violet-700" />
              Tambah User Petugas Baru
            </h4>

            <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Misal: teknisi1"
                  className="w-full px-3 py-1.5 rounded-xl text-xs text-slate-800 liquid-input"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama teknisi / staf..."
                  className="w-full px-3 py-1.5 rounded-xl text-xs text-slate-800 liquid-input"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email (Wajib utk Admin)</label>
                <input
                  type="email"
                  required={role === 'admin'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gmail.com"
                  className="w-full px-3 py-1.5 rounded-xl text-xs text-slate-800 liquid-input"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3 py-1.5 rounded-xl text-xs text-slate-800 liquid-input"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hak Akses (Role)</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'admin' | 'operator' | 'user')}
                  className="w-full px-3 py-1.5 rounded-xl text-xs text-slate-800 liquid-input cursor-pointer"
                >
                  <option value="user">User (Pelapor & Pantau)</option>
                  <option value="operator">Operator (Petugas IT)</option>
                  <option value="admin">Admin (Semua Akses)</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold liquid-btn-primary disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Menyimpan...' : 'Buat & Simpan User'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Inline Edit User Panel */}
          {editingUser && (
            <form
              onSubmit={handleSaveEdit}
              className="p-4 bg-violet-50/70 border border-violet-200 rounded-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-violet-900">
                  Edit Akun: <span className="font-mono">{editingUser.username}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl liquid-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="Opsional / Gmail Admin"
                    className="w-full px-3 py-1.5 rounded-xl liquid-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as 'admin' | 'operator' | 'user')}
                    className="w-full px-3 py-1.5 rounded-xl liquid-input cursor-pointer"
                  >
                    <option value="user">User</option>
                    <option value="operator">Operator</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reset Password (Opsional)
                  </label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Kosongkan jika tetap"
                    className="w-full px-3 py-1.5 rounded-xl liquid-input"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-1.5 rounded-xl font-semibold liquid-btn-primary flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isUpdating ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          )}

          {/* User List Table */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Daftar Akun Pengguna Terdaftar ({users.length})
              </h4>
              <button
                type="button"
                onClick={fetchUsers}
                className="text-xs text-violet-700 hover:text-violet-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>

            {userToDelete && (
              <div className="mb-3 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="text-rose-900 font-medium">
                  Apakah Anda yakin ingin menghapus user <strong>"{userToDelete.username}"</strong> ({userToDelete.name})?
                </span>
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setUserToDelete(null)}
                    className="px-3 py-1 text-slate-700 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteUser}
                    className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            )}

            <div className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white/80">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="py-2.5 px-3">Username</th>
                    <th className="py-2.5 px-3">Nama Lengkap</th>
                    <th className="py-2.5 px-3">Role & Hak Akses</th>
                    <th className="py-2.5 px-3">Tanggal Dibuat</th>
                    <th className="py-2.5 px-3 text-center w-24">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Memuat data user...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Belum ada user.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                          {u.username}
                          {u.id === currentUserId && (
                            <span className="ml-1.5 text-[10px] text-violet-700 bg-violet-50 px-1.5 py-0.2 rounded font-sans">
                              (Anda)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-800">
                          {u.name}
                        </td>
                        <td className="py-2.5 px-3">
                          {u.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              <ShieldAlert className="w-3 h-3" />
                              Admin
                            </span>
                          ) : u.role === 'operator' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-50 text-violet-700 border border-violet-200">
                              <Shield className="w-3 h-3" />
                              Operator
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-700 border border-zinc-200">
                              User
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(u)}
                              className="p-1.5 text-slate-600 hover:text-violet-700 hover:bg-violet-50 rounded-xl transition cursor-pointer"
                              title="Edit role / nama / reset password"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {u.id !== currentUserId && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                title="Hapus user"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200/70 bg-slate-50/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-zinc-950 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Kembali ke Workspace
          </button>
        </div>
      </div>
    </div>
  );
};
