import React, { useState, useEffect, useRef } from 'react';
import { UserAccount } from '../types';
import {
  Lock,
  User,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Activity,
  BarChart3,
  ShieldCheck,
  Mail,
} from 'lucide-react';
import LogoPolkam from '../assets/images/polkam.png';

interface LoginPageProps {
  institutionName: string;
  departmentName: string;
  onLoginSuccess: (user: UserAccount, remember: boolean) => void;
  onBackToPortal: () => void;
}

interface SummaryStats {
  totalTickets: number;
  completedTickets: number;
  activeTickets: number;
  completionRate: number;
  avgCsat: number | null;
  aiAvailable: boolean;
}

const GOOGLE_ERROR_MAP: Record<string, string> = {
  not_configured:
    'Login Google belum dikonfigurasi pada server (.env). Silakan masuk dengan Username & Kata Sandi.',
  supabase_google_disabled: `Kunci Supabase sudah terpasang, tetapi provider Google belum diaktifkan di Supabase Dashboard (Authentication → Sign In / Providers → Google) dengan Redirect URL ${typeof window !== 'undefined' ? window.location.origin : ''}/login.`,
  invalid_state: 'Sesi verifikasi Google kedaluwarsa. Silakan coba lagi.',
  token_exchange_failed: 'Gagal menukar kode otorisasi dengan Google.',
  userinfo_failed: 'Gagal mengambil profil akun dari Google.',
  admin_requires_password:
    'Akun Administrator wajib masuk menggunakan alamat Gmail dan kata sandi melalui form login.',
  oauth_failed: 'Terjadi kesalahan saat proses masuk dengan Google.',
};

export const LoginPage: React.FC<LoginPageProps> = ({
  institutionName,
  departmentName,
  onLoginSuccess,
  onBackToPortal,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [emailOptional, setEmailOptional] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [showDevQuickFill, setShowDevQuickFill] = useState(false);
  const onLoginSuccessRef = useRef(onLoginSuccess);
  onLoginSuccessRef.current = onLoginSuccess;

  useEffect(() => {
    fetch('/api/stats/summary')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setSummary(data);
      })
      .catch(() => {});

    fetch('/api/auth/google/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setGoogleEnabled(Boolean(data.enabled));
          setSupabaseConfigured(Boolean(data.supabaseConfigured));
        }
      })
      .catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const gErr = params.get('googleError');
    const supaErrDesc = params.get('error_description');
    if (gErr || supaErrDesc) {
      setErrorMsg(
        (gErr && GOOGLE_ERROR_MAP[gErr]) ||
          supaErrDesc ||
          'Proses login Google gagal.'
      );
      window.history.replaceState({}, '', window.location.pathname);
    }

    // Handle Supabase OAuth redirect hash (#access_token=... or #error_description=...)
    if (window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const hashErrDesc = hashParams.get('error_description');
      const accessToken = hashParams.get('access_token');
      if (hashErrDesc || accessToken) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      if (hashErrDesc) {
        setErrorMsg(hashErrDesc);
      } else if (accessToken) {
        setIsLoading(true);
        fetch('/api/auth/supabase-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken }),
        })
          .then(async (res) => {
            const data = await res.json().catch(() => null);
            if (!res.ok || !data?.user) {
              throw new Error(data?.error || 'Gagal memverifikasi login Google.');
            }
            onLoginSuccessRef.current(data.user, true);
          })
          .catch((err: any) => {
            setErrorMsg(err.message || 'Gagal memverifikasi login Google.');
          })
          .finally(() => setIsLoading(false));
      }
    }
  }, []);

  // Hidden shortcut Alt+D (only in DEV mode) for quick credential testing
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setShowDevQuickFill((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { identifier, password, remember: rememberMe }
          : { username: identifier, name: fullName, email: emailOptional || undefined, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.user) {
        throw new Error(data?.error || 'Kredensial tidak sesuai atau layanan backend belum terhubung.');
      }

      onLoginSuccess(data.user, rememberMe);
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat memverifikasi akun.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleClick = () => {
    setErrorMsg(null);
    if (!googleEnabled) {
      setErrorMsg(
        supabaseConfigured
          ? GOOGLE_ERROR_MAP.supabase_google_disabled
          : GOOGLE_ERROR_MAP.not_configured
      );
      return;
    }
    window.location.href = '/api/auth/google';
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Column: Bright Royal Violet Gradient Branding */}
      <div className="lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800 text-white p-8 sm:p-12 flex flex-col justify-between">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute top-1/3 -right-20 w-72 h-72 rounded-3xl rotate-12 bg-purple-300/15 border border-white/20 backdrop-blur-md pointer-events-none" />
        <div className="absolute -bottom-24 left-1/4 w-96 h-96 rounded-full bg-violet-950/30 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-2 flex items-center justify-center shadow-lg">
            <img src={LogoPolkam} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-200">
              {institutionName}
            </p>
            <p className="text-sm font-bold text-white">{departmentName}</p>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-200 mb-2">
              {departmentName} • {institutionName}
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Satu Pintu Masuk Portal Helpdesk IT
            </h1>
            <p className="mt-3 text-sm sm:text-base text-zinc-300 max-w-md leading-relaxed">
              Sistem otomatis mengarahkan Anda ke Dashboard User atau Workspace Admin berdasarkan hak akses akun Anda.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-lg">
            <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-violet-200 mb-1">
                <Activity className="w-3.5 h-3.5" />
                <span>Tiket Aktif</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold">
                {summary ? summary.activeTickets : '—'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-violet-200 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Selesai</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold">
                {summary ? `${summary.completionRate}%` : '—'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-violet-200 mb-1">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Total Tiket</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold">
                {summary ? summary.totalTickets : '—'}
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-zinc-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-violet-400 shrink-0" />
          <span>Admin masuk menggunakan Gmail & kata sandi; User via Username atau Google.</span>
        </div>
      </div>

      {/* Right Column: Unified Login / User Signup Form */}
      <div className="lg:col-span-7 xl:col-span-6 flex items-center justify-center p-6 sm:p-12 liquid-canvas">
        <div className="w-full max-w-md space-y-6">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-violet-700 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Landing Page</span>
          </button>

          <div className="liquid-glass-strong rounded-3xl p-7 sm:p-8 space-y-5">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700 mb-4">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 tracking-tight">
                {authMode === 'login' ? 'Masuk ke Helpdesk IT' : 'Daftar Akun User Baru'}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 mt-1">
                {authMode === 'login'
                  ? 'Gunakan Username / Google untuk User, atau alamat Gmail untuk Admin.'
                  : 'Buat akun pengguna untuk mengajukan dan memantau tiket layanan.'}
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm text-zinc-950 liquid-input"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {authMode === 'login' ? 'Email (Admin) atau Username (User)' : 'Username'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      authMode === 'login' ? 'admin@gmail.com atau username' : 'username'
                    }
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-zinc-950 liquid-input"
                  />
                </div>
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Email (Opsional)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={emailOptional}
                      onChange={(e) => setEmailOptional(e.target.value)}
                      placeholder="nama@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-zinc-950 liquid-input"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authMode === 'register' ? 'Minimal 6 karakter' : 'Masukkan kata sandi'
                    }
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm text-zinc-950 liquid-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    aria-label="Tampilkan atau sembunyikan sandi"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authMode === 'login' && (
                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 text-violet-700 focus:ring-violet-600 cursor-pointer"
                    />
                    <span>Ingat sesi login</span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl text-sm font-semibold liquid-btn-primary disabled:opacity-50 cursor-pointer"
              >
                {isLoading
                  ? 'Memproses...'
                  : authMode === 'login'
                  ? 'Masuk'
                  : 'Daftar & Masuk'}
              </button>
            </form>

            {authMode === 'login' && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-zinc-200" />
                  <span className="shrink mx-3 text-[11px] font-medium text-zinc-400">atau</span>
                  <div className="flex-grow border-t border-zinc-200" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleClick}
                  className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200 shadow-xs flex items-center justify-center gap-2.5 transition cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                    />
                    <path
                      fill="#34A853"
                      d="M3.5 7.4l3.2 2.3C7.6 7.9 9.6 6.5 12 6.5c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.5 7.4z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M12 21.5c2.6 0 4.8-.9 6.4-2.3l-3-2.5c-.8.6-1.9 1-3.4 1-3.8 0-5.1-2.4-5.4-3.7l-3.2 2.5c1.6 3.1 4.9 5 8.6 5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2 3.1l3 2.5c1.8-1.6 2.7-4.1 2.7-7.9z"
                    />
                  </svg>
                  <span>Lanjutkan dengan Google</span>
                </button>
              </>
            )}

            <div className="pt-2 border-t border-zinc-200/80 text-center text-xs text-zinc-600">
              {authMode === 'login' ? (
                <span>
                  Belum punya akun User?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setAuthMode('register');
                    }}
                    className="font-semibold text-violet-700 hover:underline cursor-pointer"
                  >
                    Daftar Akun User
                  </button>
                </span>
              ) : (
                <span>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setAuthMode('login');
                    }}
                    className="font-semibold text-violet-700 hover:underline cursor-pointer"
                  >
                    Masuk di sini
                  </button>
                </span>
              )}
            </div>

            {/* Dev-only quick credential helper hidden behind Alt+D */}
            {import.meta.env.DEV && showDevQuickFill && (
              <div className="pt-3 border-t border-zinc-200/80 text-xs">
                <p className="text-[11px] font-semibold text-zinc-500 mb-2">
                  Dev Quick Fill (Alt+D):
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setIdentifier('admin@gmail.com');
                      setPassword('admin123');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 text-white font-medium cursor-pointer"
                  >
                    Admin (Gmail)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setIdentifier('user');
                      setPassword('user123');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 font-medium cursor-pointer"
                  >
                    User (Username)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
