import React from 'react';
import {
  Wifi,
  Monitor,
  AppWindow,
  Printer,
  KeyRound,
  ShieldAlert,
  PhoneCall,
  BookOpen,
  ArrowRight,
  Clock,
  CheckCircle2,
  ChevronRight,
  LogIn,
  LayoutDashboard,
  Layers,
  Headphones,
  Sparkles,
  MapPin,
} from 'lucide-react';
import LogoPolkam from '../assets/images/polkam.png';
import { KnowledgeArticle, UserAccount } from '../types';

interface LandingPageProps {
  institutionName: string;
  departmentName: string;
  city: string;
  kbArticles: KnowledgeArticle[];
  currentUser: UserAccount | null;
  onEnterPortal: (targetTab?: 'dashboard' | 'complaint' | 'kb', category?: string, articleId?: string) => void;
  onNavigateLogin: () => void;
}

const SERVICE_CATALOG = [
  {
    category: 'Jaringan & Internet',
    desc: 'WiFi terputus, kabel LAN, akses VPN, dan kestabilan koneksi.',
    icon: Wifi,
  },
  {
    category: 'Hardware & Komputer',
    desc: 'PC/laptop bermasalah, BSOD, performa lambat, & periferal.',
    icon: Monitor,
  },
  {
    category: 'Sistem & Aplikasi',
    desc: 'Error aplikasi internal, database lambat, & instalasi software.',
    icon: AppWindow,
  },
  {
    category: 'Printer & Scanner',
    desc: 'Paper jam, antrean cetak macet, tinta/toner, & pemindai.',
    icon: Printer,
  },
  {
    category: 'Akun & Akses Email',
    desc: 'Reset kata sandi, akun terkunci, email dinas, & hak akses.',
    icon: KeyRound,
  },
  {
    category: 'Keamanan Siber & Antivirus',
    desc: 'Deteksi malware/virus, email mencurigakan, & proteksi perangkat.',
    icon: ShieldAlert,
  },
  {
    category: 'Telepon & PABX',
    desc: 'Pesawat telepon mati, suara terputus, & pengaturan ekstensi.',
    icon: PhoneCall,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  institutionName,
  departmentName,
  city,
  kbArticles,
  currentUser,
  onEnterPortal,
  onNavigateLogin,
}) => {
  const popularArticles = kbArticles.filter((a) => a.isPublished).slice(0, 4);

  return (
    <div className="liquid-canvas text-zinc-950 min-h-screen flex flex-col font-sans antialiased selection:bg-violet-600 selection:text-white">
      {/* 1. HEADER */}
      <header className="liquid-navbar sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white border border-zinc-200 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src={LogoPolkam}
                alt="Logo Instansi"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-zinc-950">
                  Helpdesk IT
                </span>
                <span className="hidden sm:inline text-zinc-300">|</span>
                <span className="hidden sm:inline text-xs font-medium text-zinc-500 truncate">
                  {departmentName}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 truncate max-w-[200px] sm:max-w-xs">
                {institutionName}
              </p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-1 bg-zinc-100/80 border border-zinc-200/80 px-1.5 py-1 rounded-full text-xs font-semibold text-zinc-600">
            <a
              href="#layanan"
              className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition"
            >
              Layanan
            </a>
            <a
              href="#alur"
              className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition"
            >
              Alur Kerja
            </a>
            <a
              href="#panduan"
              className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition"
            >
              Panduan
            </a>
            <a
              href="#sla"
              className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition"
            >
              Standar SLA
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {currentUser ? (
              <button
                type="button"
                onClick={() => onEnterPortal('dashboard')}
                className="px-4 py-2 rounded-xl text-xs font-semibold liquid-btn-primary flex items-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard ({currentUser.name.split(' ')[0]})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-white border border-zinc-800 flex items-center gap-2 transition cursor-pointer shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5 text-violet-400" />
                <span>Masuk</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. BODY */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16 sm:space-y-20">
        {/* Hero Editorial Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700">
              <span className="w-2 h-2 rounded-full bg-violet-600 animate-pulse" />
              <span>
                Portal Layanan Resmi • {departmentName} {institutionName}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-zinc-950 leading-[1.08]">
              Solusi Cepat untuk Setiap{' '}
              <span className="bg-gradient-to-r from-violet-700 via-purple-600 to-zinc-950 bg-clip-text text-transparent">
                Kendala Teknis Anda.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-600 max-w-xl leading-relaxed">
              Laporkan gangguan perangkat keras, jaringan, akun email, maupun aplikasi kampus dalam hitungan detik. Satu sistem terintegrasi untuk pelaporan pengguna dan penanganan tim IT berbasis SLA.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => (currentUser ? onEnterPortal('dashboard') : onNavigateLogin())}
                className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-semibold liquid-btn-primary flex items-center gap-2 cursor-pointer"
              >
                <span>{currentUser ? 'Buka Dashboard Saya' : 'Masuk ke Portal Layanan'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#layanan"
                className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-semibold bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-200 shadow-xs flex items-center gap-2 transition"
              >
                <span>Jelajahi Layanan</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-200/80 max-w-lg">
              <div>
                <p className="text-lg sm:text-2xl font-extrabold text-zinc-950">&lt; 2 Jam</p>
                <p className="text-[11px] text-zinc-500">Respon Prioritas Kritis</p>
              </div>
              <div className="border-l border-zinc-200/80 pl-4">
                <p className="text-lg sm:text-2xl font-extrabold text-violet-700">7 Bidang</p>
                <p className="text-[11px] text-zinc-500">Cakupan Dukungan IT</p>
              </div>
              <div className="border-l border-zinc-200/80 pl-4">
                <p className="text-lg sm:text-2xl font-extrabold text-zinc-950">Real-Time</p>
                <p className="text-[11px] text-zinc-500">Pelacakan Progres Tiket</p>
              </div>
            </div>
          </div>

          {/* Right: Obsidian Black + Violet Liquid Glass Visual Showcase */}
          <div className="lg:col-span-5">
            <div className="liquid-glass-strong rounded-3xl p-6 sm:p-7 relative overflow-hidden space-y-5">
              <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-violet-400/20 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-purple-300/20 blur-3xl pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between border-b border-zinc-200/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-950">Status Layanan {departmentName}</p>
                    <p className="text-[11px] text-zinc-500">Senin – Jumat • 07:30 – 16:30 WIB</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Aktif
                </span>
              </div>

              <div className="relative z-10 space-y-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-white/85 border border-zinc-200/80 flex items-center justify-between">
                  <span className="text-zinc-800 font-medium">Jaringan WiFi & Infrastruktur LAN</span>
                  <span className="text-emerald-700 font-semibold">Operasional</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/85 border border-zinc-200/80 flex items-center justify-between">
                  <span className="text-zinc-800 font-medium">Sistem Akademik & Aplikasi</span>
                  <span className="text-emerald-700 font-semibold">Operasional</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/85 border border-zinc-200/80 flex items-center justify-between">
                  <span className="text-zinc-800 font-medium">Email Dinas & Manajemen Akun</span>
                  <span className="text-emerald-700 font-semibold">Operasional</span>
                </div>
              </div>

              <div className="relative z-10 rounded-2xl bg-gradient-to-br from-violet-50 to-purple-50/80 border border-violet-200/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-violet-800">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Tiket Antrian Real-Time
                  </span>
                  <span className="font-mono text-zinc-950">#01 • SLA Aktif</span>
                </div>
                <p className="text-[11px] text-zinc-600 leading-relaxed">
                  Setiap pengaduan langsung mendapat nomor antrean & progres real-time hingga selesai ditangani teknisi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Balanced 4x2 Service Catalog */}
        <section id="layanan" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-violet-700 mb-1">
                Katalog Layanan
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-950 tracking-tight">
                Bidang Dukungan Teknis IT
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Pilih kategori gangguan yang Anda alami untuk langsung diarahkan ke pengaduan
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SERVICE_CATALOG.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => onEnterPortal('complaint', item.category)}
                  className="liquid-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer group"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-violet-50 border border-violet-200/80 flex items-center justify-center text-violet-700 group-hover:bg-violet-700 group-hover:text-white group-hover:border-violet-700 transition">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-zinc-950 group-hover:text-violet-700 transition">
                        {item.category}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-violet-700 inline-flex items-center gap-1">
                    Laporkan Kendala <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}

            {/* 8th Balanced Card: Knowledge Base Shortcut */}
            <button
              type="button"
              onClick={() => onEnterPortal('kb')}
              className="liquid-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer bg-gradient-to-br from-violet-50/90 via-white to-purple-50/70 border border-violet-200/90 transition group"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-violet-700 border border-violet-600 flex items-center justify-center text-white shadow-sm shadow-violet-600/20">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-950 group-hover:text-violet-700 transition">
                    Pusat Bantuan Mandiri
                  </h3>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    Coba langkah troubleshooting cepat sebelum mengirim tiket ke teknisi.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-violet-700 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition">
                Buka Panduan <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </section>

        {/* Light Glass Workflow Section */}
        <section
          id="alur"
          className="liquid-glass-strong rounded-[2rem] p-7 sm:p-10 relative overflow-hidden space-y-7"
        >
          <div className="absolute -top-24 right-1/4 w-80 h-80 rounded-full bg-violet-300/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
                Alur Layanan Helpdesk
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950">
                Penanganan Terstruktur dari Laporan hingga Tuntas
              </h2>
            </div>
            <button
              type="button"
              onClick={() => (currentUser ? onEnterPortal('complaint') : onNavigateLogin())}
              className="self-start md:self-auto px-5 py-2.5 rounded-xl text-xs font-semibold liquid-btn-primary flex items-center gap-2 cursor-pointer"
            >
              <span>Mulai Lapor Sekarang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-white/85 border border-zinc-200/85 p-6 space-y-3 shadow-xs">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-zinc-950 text-white text-xs font-mono font-bold">
                01
              </span>
              <h3 className="text-base font-bold text-zinc-950">Masuk & Kirim Pengaduan</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Masuk dengan akun Anda, pilih kategori gangguan, jelaskan detail kendala, dan sertakan tangkapan layar bila diperlukan.
              </p>
            </div>

            <div className="rounded-2xl bg-white/85 border border-zinc-200/85 p-6 space-y-3 shadow-xs">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-violet-700 text-white text-xs font-mono font-bold">
                02
              </span>
              <h3 className="text-base font-bold text-zinc-950">Penugasan & Penanganan SLA</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Tiket langsung mendapat nomor antrean dan ditindaklanjuti oleh tim teknisi sesuai target waktu penyelesaian (SLA).
              </p>
            </div>

            <div className="rounded-2xl bg-white/85 border border-zinc-200/85 p-6 space-y-3 shadow-xs">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-zinc-950 text-white text-xs font-mono font-bold">
                03
              </span>
              <h3 className="text-base font-bold text-zinc-950">Pantau & Nilai Layanan</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Pantau timeline pengerjaan secara real-time, diskusi dua arah dengan teknisi, dan kirim rating kepuasan layanan.
              </p>
            </div>
          </div>
        </section>

        {/* Popular Knowledge Base + SLA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div id="panduan" className="lg:col-span-7 liquid-glass rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-zinc-950">
                    Panduan Troubleshooting Populer
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Solusi cepat kendala yang paling sering ditanyakan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onEnterPortal('kb')}
                className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer shrink-0"
              >
                Semua Panduan →
              </button>
            </div>

            <div className="space-y-2.5">
              {popularArticles.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  Belum ada artikel panduan tersedia.
                </p>
              ) : (
                popularArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onEnterPortal('kb', undefined, art.id)}
                    className="w-full text-left p-4 rounded-2xl bg-white/80 hover:bg-white border border-zinc-200/80 hover:border-violet-300 transition flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-zinc-900 group-hover:text-violet-700 truncate">
                        {art.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {art.category} • {art.summary}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-violet-700 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>

          <div id="sla" className="lg:col-span-5 liquid-glass rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-zinc-950">
                    Komitmen Penanganan (SLA)
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Target waktu penyelesaian berdasarkan tingkat urgensi
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-rose-50/85 border border-rose-200/80">
                  <span className="font-bold text-rose-700 block">Prioritas Kritis</span>
                  <span className="text-zinc-600">Maks. 2 Jam Kerja</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-amber-50/85 border border-amber-200/80">
                  <span className="font-bold text-amber-700 block">Prioritas Tinggi</span>
                  <span className="text-zinc-600">Maks. 4 Jam Kerja</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-violet-50/85 border border-violet-200/80">
                  <span className="font-bold text-violet-700 block">Prioritas Sedang</span>
                  <span className="text-zinc-600">Maks. 1 Hari Kerja</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-100/90 border border-zinc-200">
                  <span className="font-bold text-zinc-900 block">Prioritas Rendah</span>
                  <span className="text-zinc-600">Maks. 2 Hari Kerja</span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-zinc-600 pt-1">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet-600 shrink-0" />
                  <span>Bukti foto & riwayat penanganan tersimpan rapi di database</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet-600 shrink-0" />
                  <span>Komunikasi dua arah langsung bersama teknisi penanggung jawab</span>
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 3. FOOTER (Light Frosted Liquid Glass) */}
      <footer className="bg-white/80 backdrop-blur-xl text-zinc-600 border-t border-zinc-200/80 relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-200/80">
            {/* Col 1: Brand */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white border border-zinc-200 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                  <img
                    src={LogoPolkam}
                    alt="Logo Instansi"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-zinc-950">Helpdesk IT</p>
                  <p className="text-xs text-zinc-500">
                    {institutionName} • {departmentName}
                  </p>
                </div>
              </div>
              <p className="text-xs text-zinc-600 max-w-sm leading-relaxed">
                Sistem pelayanan pengaduan dan pemeliharaan infrastruktur teknologi informasi untuk mendukung kelancaran aktivitas akademik dan operasional unit kerja.
              </p>
            </div>

            {/* Col 2: Navigasi */}
            <div className="md:col-span-3 space-y-3 text-xs">
              <p className="font-bold text-zinc-950 uppercase tracking-wider text-[11px]">
                Navigasi Portal
              </p>
              <ul className="space-y-2 text-zinc-600">
                <li>
                  <a href="#layanan" className="hover:text-violet-700 transition">
                    Katalog Layanan IT
                  </a>
                </li>
                <li>
                  <a href="#alur" className="hover:text-violet-700 transition">
                    Alur Penanganan
                  </a>
                </li>
                <li>
                  <a href="#panduan" className="hover:text-violet-700 transition">
                    Panduan Mandiri
                  </a>
                </li>
                <li>
                  <a href="#sla" className="hover:text-violet-700 transition">
                    Komitmen SLA
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 3: Operasional & Akses */}
            <div className="md:col-span-4 space-y-3 text-xs">
              <p className="font-bold text-zinc-950 uppercase tracking-wider text-[11px]">
                Layanan & Operasional
              </p>
              <div className="space-y-2 text-zinc-600">
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>Senin – Jumat • 07:30 – 16:30 WIB</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>{departmentName}, {institutionName}, {city}</span>
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => (currentUser ? onEnterPortal('dashboard') : onNavigateLogin())}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer"
                >
                  <span>{currentUser ? 'Buka Dashboard Anda →' : 'Masuk ke Sistem →'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
            <p>
              © {new Date().getFullYear()} {institutionName} • {departmentName}. Hak cipta dilindungi.
            </p>
            <p>Portal Layanan Helpdesk IT Terintegrasi</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
