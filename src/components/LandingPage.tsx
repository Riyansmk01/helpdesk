import React, { useEffect, useRef, useState } from 'react';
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
  ShieldCheck,
  Building2,
  HelpCircle,
  MapPin,
  Cpu,
  Radio,
  Sparkles,
  Lock,
} from 'lucide-react';
import LogoPolkam from '../assets/images/polkam.png';
import PolkamBuilding from '../assets/images/polkam-building.jpg';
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

const PLATFORM_PILLARS = [
  {
    title: 'Antrean Real-Time & SSE',
    desc: 'Setiap pengaduan langsung mendapat nomor urutan antrean dan sinkronisasi progres otomatis tanpa perlu memuat ulang halaman.',
    icon: Radio,
    accent: 'text-amber-300',
  },
  {
    title: 'Smart FAQ Deflection',
    desc: 'Saat mengetik judul keluhan, sistem otomatis menyarankan panduan perbaikan cepat sehingga gangguan ringan terselesaikan seketika.',
    icon: Sparkles,
    accent: 'text-violet-300',
  },
  {
    title: 'Perhitungan SLA Jam Kerja',
    desc: 'Target waktu penanganan dihitung efektif pada jam operasional kampus (Senin–Jumat, 07:30–16:30 WIB) serta terjeda saat menunggu suku cadang.',
    icon: Clock,
    accent: 'text-amber-300',
  },
  {
    title: 'Privasi Akun & RBAC Ketat',
    desc: 'Pelapor hanya dapat melihat dan melacak tiket pengaduan miliknya sendiri, terpisah penuh dari workspace penanganan petugas ICT.',
    icon: Lock,
    accent: 'text-violet-300',
  },
];

const CAMPUS_FACILITIES = [
  {
    title: 'Gedung Direktorat & Administrasi',
    desc: 'Dukungan workstation unit kepegawaian, keuangan, sekretariat, akademik, dan infrastruktur jaringan ruang pimpinan.',
    icon: Building2,
  },
  {
    title: 'Lab Teknik Informatika & SI',
    desc: 'Pemeliharaan perangkat komputasi praktikum, akses jaringan lab, instalasi software pengembangan, serta manajemen akses ruang.',
    icon: Monitor,
  },
  {
    title: 'Lab Jaringan & Ruang Server',
    desc: 'Monitoring konektivitas backbone kampus, konfigurasi router/switch, manajemen IP lokal, dan pemeliharaan akses point.',
    icon: Wifi,
  },
  {
    title: 'Lab Multimedia & Perangkat AV',
    desc: 'Kalibrasi perangkat grafis, proyektor kelas, scanner dokumen, dan periferal presentasi ruang rapat maupun aula.',
    icon: Layers,
  },
  {
    title: 'Lab Elektronika & Microcontroller',
    desc: 'Pemeliharaan komputer kontrol, koneksi port antarmuka perangkat praktikum, dan sistem pendukung riset mahasiswa.',
    icon: Cpu,
  },
  {
    title: 'Sistem Akademik & Email Kampus',
    desc: 'Pemulihan akun domain, pengelolaan email resmi sivitas akademika, serta troubleshooting aplikasi layanan internal kampus.',
    icon: AppWindow,
  },
];

const SERVICE_FAQ = [
  {
    q: 'Bagaimana cara melaporkan kendala WiFi, komputer, atau aplikasi kampus?',
    a: 'Klik tombol Masuk ke Portal Layanan, lalu pilih menu Buat Tiket. Isi nama, unit kerja, kategori serta subkategori gangguan, dan lampirkan tangkapan layar bila ada agar teknisi dapat mendiagnosa lebih cepat.',
  },
  {
    q: 'Apakah pelapor bisa memantau progres penanganan secara langsung?',
    a: 'Bisa. Setiap tiket langsung memperoleh nomor antrean dan kode tiket unik. Status pengerjaan, penugasan teknisi, riwayat aktivitas, serta diskusi dua arah diperbarui secara real-time di halaman detail tiket Anda.',
  },
  {
    q: 'Bagaimana perlindungan privasi data dan keluhan pengguna?',
    a: 'Portal menerapkan kontrol akses berbasis peran (RBAC). Pengguna hanya dapat melihat riwayat dan detail pengaduan miliknya sendiri, sementara penanganan teknis dan catatan internal hanya diakses petugas berwenang.',
  },
  {
    q: 'Berapa lama target waktu penyelesaian (SLA) gangguan?',
    a: 'Perhitungan SLA mengikuti jam kerja aktif (Senin–Jumat, 07:30–16:30 WIB): maksimal 2 jam untuk prioritas Kritis, 4 jam untuk Tinggi, 1 hari kerja untuk Sedang, dan 2 hari kerja untuk Rendah.',
  },
  {
    q: 'Kapan jam operasional dukungan teknis ICT Center?',
    a: 'Tim teknisi melayani pengaduan setiap Senin sampai Jumat pukul 07:30 – 16:30 WIB di gedung kampus Politeknik Kampar, Jl. Tengku Muhammad KM. 2, Batu Belah, Bangkinang Kota, Riau.',
  },
];

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: 'up' | 'left' | 'right';
}

const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  direction = 'up',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === 'left'
      ? 'opacity-0 -translate-x-8'
      : direction === 'right'
      ? 'opacity-0 translate-x-8'
      : 'opacity-0 translate-y-8 scale-[0.98]';

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0 translate-x-0 scale-100' : hiddenTransform
      } ${className}`}
    >
      {children}
    </div>
  );
};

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
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const [heroReady, setHeroReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setHeroReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    let ticking = false;
    const updateScrollEffects = () => {
      const scrollY = window.scrollY || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      if (heroImgRef.current) {
        const offset = Math.min(scrollY * 0.22, 140);
        const scale = 1 + Math.min(scrollY * 0.00018, 0.1);
        heroImgRef.current.style.transform = `translate3d(0, ${offset}px, 0) scale(${scale})`;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollEffects);
      }
    };

    updateScrollEffects();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="liquid-canvas text-zinc-950 min-h-screen flex flex-col font-sans antialiased selection:bg-violet-600 selection:text-white">
      {/* 1. STICKY HEADER + SCROLL PROGRESS */}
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
            <a href="#layanan" className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition">
              Layanan
            </a>
            <a href="#keunggulan" className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition">
              Keunggulan
            </a>
            <a href="#alur" className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition">
              Alur Kerja
            </a>
            <a href="#fasilitas" className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition">
              Fasilitas
            </a>
            <a href="#faq" className="px-3.5 py-1.5 rounded-full hover:bg-white hover:text-zinc-950 transition">
              FAQ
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
        <div
          ref={progressBarRef}
          aria-hidden="true"
          style={{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
          className="h-[3px] w-full bg-gradient-to-r from-violet-600 via-purple-600 to-amber-400 transition-transform duration-75 ease-out"
        />
      </header>

      {/* 2. HERO FULL-BLEED EDGE-TO-EDGE (Gedung Politeknik Kampar + Parallax) */}
      <section
        aria-label="Ringkasan Layanan Helpdesk IT Politeknik Kampar"
        className="relative w-full overflow-hidden min-h-[540px] sm:min-h-[620px] flex items-center border-b border-zinc-200/80"
      >
        <img
          ref={heroImgRef}
          src={PolkamBuilding}
          alt="Gedung Direktorat Politeknik Kampar, Kampus ICT Center Bangkinang Kota, Riau"
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/92 via-violet-950/80 to-zinc-950/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-transparent to-zinc-950/20" />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div
            className={`max-w-2xl space-y-6 text-white transition-all duration-700 ease-out ${
              heroReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
              {departmentName} • {institutionName}
            </p>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-white leading-[1.08]">
              Solusi Cepat untuk Setiap{' '}
              <span className="text-amber-300">
                Kendala Teknis Anda.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-200 max-w-xl leading-relaxed">
              Laporkan gangguan perangkat keras, jaringan, akun email, maupun aplikasi kampus dalam hitungan detik. Satu sistem terintegrasi untuk pelaporan pengguna dan penanganan tim IT berbasis SLA.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => (currentUser ? onEnterPortal('dashboard') : onNavigateLogin())}
                className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-amber-300 hover:bg-amber-200 text-zinc-950 shadow-lg shadow-zinc-950/30 flex items-center gap-2 transition cursor-pointer"
              >
                <span>{currentUser ? 'Buka Dashboard Saya' : 'Masuk ke Portal Layanan'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#layanan"
                className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md flex items-center gap-2 transition"
              >
                <span>Jelajahi Layanan</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/20 max-w-lg">
              <div>
                <p className="text-lg sm:text-2xl font-extrabold text-white">&lt; 2 Jam</p>
                <p className="text-[11px] text-violet-100/85">Respon Prioritas Kritis</p>
              </div>
              <div className="border-l border-white/20 pl-4">
                <p className="text-lg sm:text-2xl font-extrabold text-amber-300">7 Bidang</p>
                <p className="text-[11px] text-violet-100/85">Cakupan Dukungan IT</p>
              </div>
              <div className="border-l border-white/20 pl-4">
                <p className="text-lg sm:text-2xl font-extrabold text-white">Real-Time</p>
                <p className="text-[11px] text-violet-100/85">Pelacakan Progres Tiket</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. BAND 1: SERVICE CATALOG */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <section id="layanan" className="space-y-6">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-violet-700 mb-1">
                Katalog Layanan
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight">
                Bidang Dukungan Teknis IT
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                Pilih kategori gangguan yang Anda alami untuk langsung diarahkan ke pengaduan
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SERVICE_CATALOG.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.category} delayMs={idx * 60}>
                  <button
                    type="button"
                    onClick={() => onEnterPortal('complaint', item.category)}
                    className="w-full h-full liquid-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer group hover:-translate-y-1 transition-transform duration-300"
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
                </Reveal>
              );
            })}

            <Reveal delayMs={SERVICE_CATALOG.length * 60}>
              <button
                type="button"
                onClick={() => onEnterPortal('kb')}
                className="w-full h-full liquid-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer bg-gradient-to-br from-violet-50/90 via-white to-purple-50/70 border border-violet-200/90 group hover:-translate-y-1 transition-transform duration-300"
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
            </Reveal>
          </div>
        </section>
      </div>

      {/* 4. BAND 2: FULL-BLEED DARK VIOLET CAPABILITIES */}
      <section
        id="keunggulan"
        className="w-full bg-gradient-to-br from-zinc-950 via-violet-950 to-purple-950 text-white py-16 sm:py-24 border-y border-violet-900/60"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Arsitektur Layanan Digital
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Kenapa Penanganan Tiket di {institutionName} Lebih Cepat &amp; Transparan?
            </h2>
            <p className="text-xs sm:text-sm text-violet-100/80 leading-relaxed">
              Setiap laporan diproses melalui alur terukur dari penerimaan tiket, pencocokan FAQ otomatis, hingga pemantauan target SLA jam kerja.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLATFORM_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <Reveal key={pillar.title} delayMs={idx * 80}>
                  <div className="h-full rounded-3xl bg-white/8 border border-white/15 backdrop-blur-md p-6 space-y-3 hover:-translate-y-1 hover:bg-white/12 transition duration-300">
                    <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${pillar.accent}`} />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white">{pillar.title}</h3>
                    <p className="text-xs text-violet-100/80 leading-relaxed">{pillar.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. MAIN CONTENT SECTIONS */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-20 sm:space-y-24">
        {/* Workflow Section */}
        <Reveal>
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
              {[
                {
                  step: '01',
                  title: 'Masuk & Kirim Pengaduan',
                  desc: 'Masuk dengan akun Anda, pilih kategori gangguan, jelaskan detail kendala, dan sertakan tangkapan layar bila diperlukan.',
                  badge: 'bg-zinc-950 text-white',
                },
                {
                  step: '02',
                  title: 'Penugasan & Penanganan SLA',
                  desc: 'Tiket langsung mendapat nomor antrean dan ditindaklanjuti oleh tim teknisi sesuai target waktu penyelesaian (SLA).',
                  badge: 'bg-violet-700 text-white',
                },
                {
                  step: '03',
                  title: 'Pantau & Nilai Layanan',
                  desc: 'Pantau timeline pengerjaan secara real-time, diskusi dua arah dengan teknisi, dan kirim rating kepuasan layanan.',
                  badge: 'bg-zinc-950 text-white',
                },
              ].map((item, idx) => (
                <Reveal key={item.step} delayMs={idx * 90}>
                  <div className="h-full rounded-2xl bg-white/85 border border-zinc-200/85 p-6 space-y-3 shadow-xs">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-xl text-xs font-mono font-bold ${item.badge}`}>
                      {item.step}
                    </span>
                    <h3 className="text-base font-bold text-zinc-950">{item.title}</h3>
                    <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        </Reveal>

        {/* Campus Facilities & Laboratories Section */}
        <section id="fasilitas" aria-labelledby="fasilitas-heading" className="space-y-6">
          <Reveal className="max-w-2xl space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              Cakupan Fasilitas Kampus
            </p>
            <h2
              id="fasilitas-heading"
              className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight"
            >
              Laboratorium &amp; Unit Kerja yang Didukung {departmentName}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500">
              Mendukung keberlangsungan perkuliahan, praktikum laboratorium, serta layanan administrasi kampus {institutionName}.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CAMPUS_FACILITIES.map((fac, idx) => {
              const Icon = fac.icon;
              return (
                <Reveal key={fac.title} delayMs={idx * 65}>
                  <article className="h-full liquid-card rounded-2xl p-6 space-y-3 hover:-translate-y-1 transition-transform duration-300">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-zinc-950">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-zinc-950">{fac.title}</h3>
                    <p className="text-xs text-zinc-600 leading-relaxed">{fac.desc}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Popular Knowledge Base + SLA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Reveal direction="left" className="lg:col-span-7">
            <div id="panduan" className="h-full liquid-glass rounded-3xl p-6 sm:p-7 space-y-5">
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
          </Reveal>

          <Reveal direction="right" delayMs={100} className="lg:col-span-5">
            <div id="sla" className="h-full liquid-glass rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5">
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
                    <span>Bukti foto &amp; riwayat penanganan tersimpan rapi di database</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-violet-600 shrink-0" />
                    <span>Komunikasi dua arah langsung bersama teknisi penanggung jawab</span>
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* SEO & GEO Section: Service Overview & Campus Context */}
        <Reveal>
          <section
            id="tentang"
            aria-labelledby="tentang-heading"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            <article className="lg:col-span-7 liquid-glass rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-700">
                <Building2 className="w-4 h-4" />
                <span>Tentang Layanan {departmentName}</span>
              </div>
              <h2
                id="tentang-heading"
                className="text-xl sm:text-2xl font-extrabold text-zinc-950 tracking-tight"
              >
                Pusat Dukungan Teknis Terintegrasi {institutionName}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Portal <strong>Helpdesk IT {departmentName} {institutionName}</strong> dirancang sebagai pusat pelaporan dan penyelesaian kendala teknologi informasi bagi sivitas akademika—mulai dari mahasiswa, dosen, hingga tenaga kependidikan dan unit administrasi di lingkungan kampus Kabupaten Kampar, Riau.
              </p>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Setiap laporan pengaduan tercatat terstruktur dengan nomor tiket unik, nomor urut antrean real-time, pelacakan SLA jam kerja, lampiran tangkapan layar kesalahan, komunikasi dua arah bersama teknisi penanggung jawab, hingga arsip evaluasi kepuasan layanan (CSAT) untuk memastikan kualitas infrastruktur IT kampus selalu optimal.
              </p>
            </article>

            <aside className="lg:col-span-5 liquid-glass rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-700">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Cakupan Pengguna &amp; Lokasi</span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">
                  Dukungan Kampus &amp; Unit Kerja
                </h3>
                <ul className="space-y-2 text-xs text-zinc-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                    <span>Dosen, staf unit kerja, laboratorium komputer, dan perkantoran direktorat</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                    <span>Mahasiswa pengguna layanan WiFi kampus, email institusi, &amp; sistem akademik</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                    <span>Privasi tiket per akun terjamin dengan otorisasi peran (RBAC)</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200/80 text-xs space-y-1">
                <p className="font-bold text-zinc-950 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>Lokasi Kampus {institutionName}</span>
                </p>
                <p className="text-zinc-600 leading-relaxed">
                  Jl. Tengku Muhammad KM. 2, Batu Belah, Kec. Bangkinang Kota, Kabupaten Kampar, Riau 28463
                </p>
              </div>
            </aside>
          </section>
        </Reveal>

        {/* SEO & GEO Section: Frequently Asked Questions */}
        <section id="faq" aria-labelledby="faq-heading" className="space-y-5">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-violet-700 mb-1 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Informasi &amp; FAQ</span>
              </p>
              <h2
                id="faq-heading"
                className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight"
              >
                Pertanyaan Umum Seputar Layanan Helpdesk IT
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SERVICE_FAQ.map((item, idx) => (
              <Reveal key={item.q} delayMs={idx * 65}>
                <details open className="h-full liquid-card rounded-2xl p-5 space-y-2 group">
                  <summary className="text-xs sm:text-sm font-bold text-zinc-950 cursor-pointer list-none flex items-start justify-between gap-2">
                    <span>{item.q}</span>
                  </summary>
                  <p className="text-xs text-zinc-600 leading-relaxed pt-1 border-t border-zinc-200/70">
                    {item.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>
      </main>

      {/* 6. FULL-BLEED CLOSING CTA BANNER */}
      <section className="w-full bg-gradient-to-r from-violet-700 via-purple-700 to-zinc-950 text-white py-14 sm:py-16 border-t border-violet-600/50">
        <Reveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Butuh Bantuan Teknis Sekarang?
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Sampaikan Kendala Anda Langsung ke Tim {departmentName}
            </h2>
            <p className="text-xs sm:text-sm text-violet-100/85">
              Dapatkan nomor antrean real-time dan pantau penyelesaian gangguan hingga tuntas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => (currentUser ? onEnterPortal('complaint') : onNavigateLogin())}
              className="px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-amber-300 hover:bg-amber-200 text-zinc-950 shadow-lg flex items-center gap-2 transition cursor-pointer"
            >
              <span>{currentUser ? 'Buat Tiket Sekarang' : 'Masuk & Buat Tiket'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEnterPortal('kb')}
              className="px-5 py-3.5 rounded-2xl text-xs sm:text-sm font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 flex items-center gap-2 transition cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Baca Panduan</span>
            </button>
          </div>
        </Reveal>
      </section>

      {/* 7. FOOTER */}
      <footer className="bg-white/80 backdrop-blur-xl text-zinc-600 border-t border-zinc-200/80 relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-200/80">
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
                  <a href="#keunggulan" className="hover:text-violet-700 transition">
                    Keunggulan Sistem
                  </a>
                </li>
                <li>
                  <a href="#alur" className="hover:text-violet-700 transition">
                    Alur Penanganan
                  </a>
                </li>
                <li>
                  <a href="#fasilitas" className="hover:text-violet-700 transition">
                    Fasilitas &amp; Lab
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-violet-700 transition">
                    FAQ Layanan
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3 text-xs">
              <p className="font-bold text-zinc-950 uppercase tracking-wider text-[11px]">
                Layanan &amp; Operasional
              </p>
              <div className="space-y-2 text-zinc-600">
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>Senin – Jumat • 07:30 – 16:30 WIB</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>{departmentName}, {institutionName} — Bangkinang Kota, {city}, Riau</span>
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
