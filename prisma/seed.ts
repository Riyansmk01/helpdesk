import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const prisma = new PrismaClient();

function isBcryptHash(value: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

export async function ensureSeeded(client: PrismaClient = prisma) {
  // 1. Seed Users & upgrade any legacy plain-text passwords to bcrypt
  const existingUsers = await client.user.findMany();
  if (existingUsers.length === 0) {
    const seedUsers = [
      {
        id: 'usr-admin-1',
        username: 'admin',
        email: 'admin@gmail.com',
        password: 'admin123',
        name: 'Administrator Utama',
        role: 'admin',
      },
      {
        id: 'usr-op-1',
        username: 'operator',
        email: 'operator@gmail.com',
        password: 'operator123',
        name: 'Petugas Helpdesk IT',
        role: 'operator',
      },
      {
        id: 'usr-user-1',
        username: 'user',
        email: null,
        password: 'user123',
        name: 'Pengguna Layanan',
        role: 'user',
      },
      {
        id: 'usr-test-1',
        username: 'usertest',
        email: null,
        password: 'testing123',
        name: 'Akun User Testing',
        role: 'user',
      },
    ];

    for (const u of seedUsers) {
      const hashedPassword = isBcryptHash(u.password)
        ? u.password
        : bcrypt.hashSync(u.password, 10);
      const cleanEmail = u.email
        ? String(u.email).trim().toLowerCase()
        : u.role === 'admin'
        ? `${u.username.toLowerCase()}@gmail.com`
        : null;
      await client.user.upsert({
        where: { username: u.username.toLowerCase() },
        update: {},
        create: {
          id: u.id,
          username: u.username.toLowerCase(),
          email: cleanEmail,
          password: hashedPassword,
          name: u.name,
          role: u.role === 'admin' ? 'admin' : u.role === 'operator' ? 'operator' : 'user',
        },
      });
    }
  } else {
    // Automatically upgrade legacy plaintext passwords & ensure admin has a Gmail login address
    for (const u of existingUsers) {
      const patch: Record<string, string> = {};
      if (!isBcryptHash(u.password)) {
        patch.password = bcrypt.hashSync(u.password, 10);
      }
      if ((u.role === 'admin' || u.role === 'operator') && !u.email) {
        patch.email = `${u.username.toLowerCase()}@gmail.com`;
      }
      if (Object.keys(patch).length > 0) {
        await client.user.update({ where: { id: u.id }, data: patch });
      }
    }

    // Ensure a baseline standard user account exists for RBAC testing
    const standardUserCount = await client.user.count({ where: { role: 'user' } });
    if (standardUserCount === 0) {
      await client.user.upsert({
        where: { username: 'user' },
        update: {},
        create: {
          id: 'usr-user-1',
          username: 'user',
          password: bcrypt.hashSync('user123', 10),
          name: 'Pengguna Layanan',
          role: 'user',
        },
      });
    }
  }

  // 2. Seed KopSurat
  const kopCount = await client.kopSurat.count();
  if (kopCount === 0) {
    const kopPath = path.resolve(rootDir, 'data', 'data-kop.json');
    let kopData: any = {
      nama_instansi: 'Politeknik Kampar',
      unit_kerja: 'ICT Center',
      kota: 'Kampar',
      nama_pimpinan: 'Mahdiawan',
      jabatan_pimpinan: 'KA. ICT',
      nip: '123',
      nama_koordinator: 'Rahmat Hamdani',
      jabatan_koordinator: 'Fullstack Developer',
      nip_koordinator: '',
    };
    if (fs.existsSync(kopPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(kopPath, 'utf-8'));
        kopData = { ...kopData, ...parsed };
      } catch {}
    }

    await client.kopSurat.upsert({
      where: { id: 'default' },
      update: {},
      create: {
        id: 'default',
        nama_instansi: kopData.nama_instansi || 'Instansi IT',
        unit_kerja: kopData.unit_kerja || 'Unit Kerja TI',
        kota: kopData.kota || 'Jakarta',
        nama_pimpinan: kopData.nama_pimpinan || 'Pimpinan Unit',
        jabatan_pimpinan: kopData.jabatan_pimpinan || 'Kepala Unit TI',
        nip: kopData.nip || '',
        nama_koordinator: kopData.nama_koordinator || 'Koordinator Helpdesk',
        jabatan_koordinator: kopData.jabatan_koordinator || 'Koordinator Tim IT',
        nip_koordinator: kopData.nip_koordinator || '',
      },
    });
  }

  // 3. Seed Departments (Master Unit Kerja)
  const deptCount = await client.department.count();
  if (deptCount === 0) {
    const defaultDepts = [
      { name: 'Kepegawaian', code: 'KPG' },
      { name: 'Keuangan & Akuntansi', code: 'KEU' },
      { name: 'Sekretariat', code: 'SEK' },
      { name: 'Perencanaan & Program', code: 'PRP' },
      { name: 'Pelayanan Publik', code: 'PLP' },
      { name: 'Hukum & Organisasi', code: 'HKM' },
      { name: 'Logistik & Umum', code: 'LOG' },
      { name: 'Akademik & Kemahasiswaan', code: 'AKD' },
      { name: 'ICT Center', code: 'ICT' },
    ];
    for (const d of defaultDepts) {
      await client.department.upsert({
        where: { name: d.name },
        update: {},
        create: d,
      });
    }
  }

  // 4. Seed Knowledge Base Articles (Pusat Bantuan & Smart FAQ)
  const kbCount = await client.knowledgeArticle.count();
  if (kbCount === 0) {
    const defaultArticles = [
      {
        title: 'Cara Mengatasi WiFi Putus-putus atau Koneksi LAN Terbatas',
        category: 'Jaringan & Internet',
        keywords: 'wifi,internet,lan,jaringan,putus,koneksi,rto,lambat',
        summary: 'Panduan cepat pengecekan konektivitas jaringan lokal dan nirkabel sebelum melapor ke teknisi.',
        steps: JSON.stringify([
          'Matikan WiFi selama 10 detik lalu hubungkan kembali (atau cabut-pasang kabel LAN di PC Anda).',
          'Periksa apakah perangkat lain di ruangan yang sama mengalami gangguan serupa.',
          'Lakukan restart perangkat laptop/PC dan coba buka ulang browser atau aplikasi kerja.',
        ]),
      },
      {
        title: 'Solusi Akun Domain Terkunci atau Lupa Password Email Dinas',
        category: 'Akun & Akses Email',
        keywords: 'password,sandi,terkunci,login,akun,email,sso,outlook',
        summary: 'Langkah verifikasi akun terkunci akibat salah sandi berulang atau sinkronisasi perangkat mobile.',
        steps: JSON.stringify([
          'Pastikan tombol CapsLock tidak aktif dan periksa ejaan username/email Anda.',
          'Jika baru mengganti sandi, perbarui juga sandi tersimpan di Outlook/HP agar akun tidak terkunci otomatis.',
          'Coba akses melalui mode Incognito/Private Browser untuk memastikan bukan masalah cache.',
        ]),
      },
      {
        title: 'Mengatasi Printer Paper Jam & Antrean Cetak (Spooler) Macet',
        category: 'Printer & Scanner',
        keywords: 'printer,cetak,print,paper jam,kertas,scanner,spooler,tinta',
        summary: 'Langkah aman membersihkan kertas tersangkut dan mereset antrean cetak pada printer jaringan.',
        steps: JSON.stringify([
          'Periksa apakah ada serpihan kertas tersangkut di baki input maupun penutup belakang printer.',
          'Matikan printer selama 15 detik lalu nyalakan kembali hingga lampu indikator siap.',
          'Pastikan kabel USB/jaringan terpasang rapat dan batalkan dokumen error pada Print Queue.',
        ]),
      },
      {
        title: 'Penanganan Awal Komputer Hang atau Blue Screen (BSOD)',
        category: 'Hardware & Komputer',
        keywords: 'bsod,blue screen,restart,hang,lemot,mati,komputer,pc,laptop',
        summary: 'Tindakan darurat saat workstation mengalami freeze atau restart mendadak.',
        steps: JSON.stringify([
          'Catat atau foto kode error (Stop Code) yang muncul di layar biru.',
          'Lepaskan perangkat USB eksternal yang tidak diperlukan lalu restart perangkat.',
          'Pastikan ventilasi kipas tidak tertutup dan kabel daya/adaptor terpasang kencang.',
        ]),
      },
      {
        title: 'Troubleshooting Error 500 atau Timeout pada Aplikasi Internal',
        category: 'Sistem & Aplikasi',
        keywords: 'aplikasi,error,500,timeout,sim,sistem,database,gagal',
        summary: 'Langkah pengecekan cepat saat sistem informasi mengalami gagal muat atau sesi habis.',
        steps: JSON.stringify([
          'Muat ulang halaman (Ctrl+F5) atau logout lalu login kembali ke aplikasi.',
          'Lampirkan screenshot pesan error atau kode HTTP pada form pengaduan.',
          'Catat menu dan jam kejadian agar teknisi dapat langsung menelusuri log server.',
        ]),
      },
    ];
    for (const art of defaultArticles) {
      await client.knowledgeArticle.create({ data: art });
    }
  }

  // Hanya data master nyata (Users, KopSurat, Departemen, & Panduan KB) — tanpa data tiket palsu
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
  ensureSeeded(prisma)
    .then(() => {
      console.log('Database Prisma berhasil di-seed (termasuk bcrypt hash, Departemen, & Knowledge Base).');
    })
    .catch((err) => {
      console.error('Gagal melakukan seeding database:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
