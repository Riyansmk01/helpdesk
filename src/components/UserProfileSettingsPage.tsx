import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  User as UserIcon,
  Settings,
  KeyRound,
  Check,
  Mail,
  AtSign,
  Building2,
  Phone,
  ShieldCheck,
  LayoutGrid,
  Table2,
  RotateCcw,
} from 'lucide-react';
import { DepartmentItem, UserAccount, UserPreferences } from '../types';

export type ProfileSettingsTab = 'profile' | 'settings' | 'security';

interface UserProfileSettingsPageProps {
  currentUser: UserAccount;
  departments: DepartmentItem[];
  preferences: UserPreferences;
  ticketsCount: number;
  initialTab?: ProfileSettingsTab;
  onTabNavigate?: (tab: ProfileSettingsTab) => void;
  onUserUpdated: (user: UserAccount) => void;
  onSavePreferences: (prefs: UserPreferences) => void;
  onClose: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const UserProfileSettingsPage: React.FC<UserProfileSettingsPageProps> = ({
  currentUser,
  departments,
  preferences,
  ticketsCount,
  initialTab = 'profile',
  onTabNavigate,
  onUserUpdated,
  onSavePreferences,
  onClose,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileSettingsTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const switchTab = (tab: ProfileSettingsTab) => {
    setActiveTab(tab);
    onTabNavigate?.(tab);
  };

  // Tab 1: Profile form state
  const [name, setName] = useState(currentUser.name);
  const [username, setUsername] = useState(currentUser.username);
  const [email, setEmail] = useState(currentUser.email || '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    setName(currentUser.name);
    setUsername(currentUser.username);
    setEmail(currentUser.email || '');
  }, [currentUser]);

  // Tab 2: Preferences state
  const [defaultDept, setDefaultDept] = useState(preferences.defaultDept || '');
  const [defaultContact, setDefaultContact] = useState(preferences.defaultContact || '');
  const [ticketViewMode, setTicketViewMode] = useState<'cards' | 'table'>(
    preferences.ticketViewMode || 'cards'
  );

  useEffect(() => {
    setDefaultDept(preferences.defaultDept || '');
    setDefaultContact(preferences.defaultContact || '');
    setTicketViewMode(preferences.ticketViewMode || 'cards');
  }, [preferences]);

  // Tab 3: Password / Security state
  const isPureGoogle = currentUser.authProvider === 'google';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [isSavingPwd, setIsSavingPwd] = useState(false);

  const initials = (currentUser.name || currentUser.username || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const authLabel =
    currentUser.authProvider === 'google'
      ? 'Login Google'
      : currentUser.authProvider === 'google+local'
      ? 'Google + Kata Sandi Lokal'
      : 'Username / Email Lokal';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setIsSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.user) {
        throw new Error(data?.error || 'Gagal memperbarui profil.');
      }
      onUserUpdated(data.user);
      onShowToast('Profil akun berhasil diperbarui.', 'success');
    } catch (err: any) {
      setProfileError(err.message || 'Gagal memperbarui profil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences({
      defaultDept: defaultDept.trim(),
      defaultContact: defaultContact.trim(),
      ticketViewMode,
    });
    onShowToast('Pengaturan & preferensi akun disimpan.', 'success');
  };

  const handleResetPrefs = () => {
    const reset: UserPreferences = {
      defaultDept: '',
      defaultContact: '',
      ticketViewMode: currentUser.role === 'user' ? 'cards' : 'table',
    };
    setDefaultDept('');
    setDefaultContact('');
    setTicketViewMode(reset.ticketViewMode);
    onSavePreferences(reset);
    onShowToast('Preferensi dikembalikan ke pengaturan awal.', 'info');
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    if (newPassword.trim().length < 6) {
      setPwdError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setIsSavingPwd(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isPureGoogle ? {} : { currentPassword }),
          newPassword: newPassword.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || 'Gagal memperbarui kata sandi.');
      }
      if (data?.user) {
        onUserUpdated(data.user);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onShowToast(data?.message || 'Kata sandi Anda berhasil diperbarui.', 'success');
    } catch (err: any) {
      setPwdError(err.message || 'Gagal memperbarui kata sandi.');
    } finally {
      setIsSavingPwd(false);
    }
  };

  const tabBtnClass = (tab: ProfileSettingsTab) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
      activeTab === tab
        ? 'bg-violet-700 text-white shadow-xs'
        : 'text-zinc-600 hover:bg-white hover:text-zinc-950'
    }`;

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-in fade-in duration-150">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Dashboard</span>
      </button>

      {/* Account Overview Header Card */}
      <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-purple-700 to-zinc-950 text-white p-6 sm:p-7 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-amber-300 text-zinc-950 font-black text-lg flex items-center justify-center shrink-0 shadow-md">
            {initials}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold truncate">{currentUser.name}</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/15 border border-white/25 text-amber-200">
                {currentUser.role}
              </span>
            </div>
            <p className="text-xs text-violet-100/85 truncate">
              @{currentUser.username}
              {currentUser.email ? ` • ${currentUser.email}` : ''}
            </p>
            <p className="text-[11px] text-violet-200/80">
              Metode masuk: {authLabel} • Bergabung{' '}
              {new Date(currentUser.createdAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-left sm:text-right shrink-0">
          <p className="text-[10px] uppercase tracking-wider font-bold text-amber-300">
            Total Tiket Saya
          </p>
          <p className="text-2xl font-black text-white">{ticketsCount}</p>
        </div>
      </div>

      {/* Sub-Page Tabs Card */}
      <div className="liquid-glass-strong rounded-3xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200/80 bg-zinc-50/70 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchTab('profile')}
            className={tabBtnClass('profile')}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Profil Saya</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('settings')}
            className={tabBtnClass('settings')}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Pengaturan &amp; Preferensi</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('security')}
            className={tabBtnClass('security')}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Keamanan &amp; Sandi</span>
          </button>
        </div>

        <div className="p-6 text-xs">
          {/* TAB 1: PROFILE */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-2xl">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">Informasi Profil Akun</h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Nama lengkap akan otomatis digunakan sebagai nama pelapor saat Anda membuat pengaduan baru.
                </p>
              </div>

              {profileError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl liquid-input text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <AtSign className="w-3.5 h-3.5 text-slate-400" />
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl liquid-input font-mono text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  Alamat Email {currentUser.role === 'admin' ? '(Wajib untuk Admin)' : '(Opsional)'}
                </label>
                <input
                  type="email"
                  required={currentUser.role === 'admin'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-input text-xs sm:text-sm"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-5 py-2.5 rounded-xl font-semibold liquid-btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingProfile ? 'Menyimpan...' : 'Simpan Profil'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: PREFERENCES & SETTINGS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSavePrefs} className="space-y-5 max-w-2xl">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">Pengaturan &amp; Preferensi Layanan</h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Atur nilai bawaan agar pengisian tiket pengaduan dan tampilan antrean lebih cepat.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    Unit Kerja / Bagian Default
                  </label>
                  <select
                    value={defaultDept}
                    onChange={(e) => setDefaultDept(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl liquid-input text-xs sm:text-sm cursor-pointer"
                  >
                    <option value="">-- Pilih saat buat tiket --</option>
                    {defaultDept && !departments.some((d) => d.name === defaultDept) && (
                      <option value={defaultDept}>{defaultDept}</option>
                    )}
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    Kontak Notifikasi Default (WA / Email)
                  </label>
                  <input
                    type="text"
                    value={defaultContact}
                    onChange={(e) => setDefaultContact(e.target.value)}
                    placeholder="Contoh: 0812xxxx atau email@kampus.ac.id"
                    className="w-full px-3.5 py-2.5 rounded-xl liquid-input text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">
                  Tampilan Default Halaman Tiket
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTicketViewMode('cards')}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                      ticketViewMode === 'cards'
                        ? 'bg-violet-50 border-violet-300 text-violet-950'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-violet-700 text-white flex items-center justify-center shrink-0">
                      <LayoutGrid className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold">Kartu Tiket Antrean</p>
                      <p className="text-[11px] text-zinc-500">Format stub tiket bernomor antrean</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTicketViewMode('table')}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                      ticketViewMode === 'table'
                        ? 'bg-violet-50 border-violet-300 text-violet-950'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center shrink-0">
                      <Table2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold">Tabel Ringkas</p>
                      <p className="text-[11px] text-zinc-500">Daftar baris &amp; kolom lengkap</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleResetPrefs}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 font-semibold text-zinc-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-semibold liquid-btn-primary flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Pengaturan</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: SECURITY & PASSWORD */}
          {activeTab === 'security' && (
            <form onSubmit={handleSavePassword} className="space-y-4 max-w-xl">
              <div>
                <h3 className="text-sm font-bold text-zinc-950">
                  {isPureGoogle ? 'Buat Kata Sandi Lokal' : 'Ubah Kata Sandi Akun'}
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {isPureGoogle
                    ? 'Akun Anda terhubung lewat Google. Buat kata sandi lokal agar Anda juga bisa masuk menggunakan username/email.'
                    : 'Gunakan kata sandi minimal 6 karakter yang kuat dan tidak mudah ditebak.'}
                </p>
              </div>

              {isPureGoogle && (
                <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200 text-violet-950 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    Karena Anda masuk dengan Google dan belum pernah mengatur kata sandi lokal, Anda tidak perlu memasukkan kata sandi lama.
                  </p>
                </div>
              )}

              {pwdError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-medium">
                  {pwdError}
                </div>
              )}

              {!isPureGoogle && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl liquid-input"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-input"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl liquid-input"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingPwd}
                  className="px-5 py-2.5 rounded-xl font-semibold liquid-btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingPwd ? 'Menyimpan...' : isPureGoogle ? 'Aktifkan Kata Sandi' : 'Simpan Sandi'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
