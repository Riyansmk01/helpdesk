# Helpdesk IT — Service Portal, Antrean Real-Time & Workspace RBAC

Aplikasi web full-stack **Helpdesk IT** dengan tampilan **Clean Liquid Glass (White, Black, Royal Violet & Golden Queue Stub)**, **Prisma ORM (SQLite / PostgreSQL Supabase)**, autentikasi terpusat **bcrypt + HttpOnly Signed Cookie** (serta opsional **Google OAuth / Supabase Auth**), pembaruan antrean **Real-Time SSE (`/api/events`)**, **Pusat Bantuan (Knowledge Base)**, **Analitik & Kinerja SLA**, **Diskusi Dua Arah & Riwayat Audit**, serta ekspor laporan resmi **Excel (`.xlsx`)** dan **PDF (`.pdf`)** dengan *code-splitting*.

---

## 1. Arsitektur Keamanan, Privasi & RBAC

- **Pemisahan Ketat Workspace (`/user` vs `/admin`)**:
  - Akun **User (`user`)** hanya mengakses portal `/user` (`/user`, `/user/buat`, `/user/panduan`, `/user/tiket`, `/user/tickets/:id`, `/user/password`).
  - Akun **Operator / Administrator (`operator`, `admin`)** hanya mengakses workspace petugas `/admin` (`/admin`, `/admin/analitik`, `/admin/panduan`, `/admin/input`, `/admin/tickets/:id`, `/admin/users`, `/admin/departments`, `/admin/settings`) — tanpa opsi pindah ke dashboard user.
  - **Admin wajib masuk via Email (Gmail) & Kata Sandi**, sedangkan User biasa dapat masuk dengan username/email, daftar mandiri, atau Login Google.
- **Privasi Data Tiket Dijaga Server (`server.ts`)**:
  - `GET /api/tickets`, `GET /api/tickets/:id`, `POST /api/tickets/:id/comments`, dan `POST /api/tickets/:id/csat` mewajibkan sesi login aktif (`requireAuth`).
  - **User hanya menerima dan dapat membuka tiket miliknya sendiri (`createdById`)** — judul, deskripsi, nama pelapor, lampiran, catatan internal, maupun diskusi user lain tidak pernah dikirim ke client.
  - Nomor urutan antrean (`#01`, `#02`, dst.) tetap dihitung di server secara real-time untuk tiket aktif tanpa membocorkan data antrean pengguna lain.
- **Data Real-Time Tanpa Data Palsu**:
  - Seluruh perubahan tiket, komentar, Pusat Bantuan, Master Unit Kerja, dan Kop Surat langsung disinkronkan melalui **Server-Sent Events (`GET /api/events`)**.
  - Database master awal hanya mengisi akun default, Kop Surat, Master Unit Kerja, dan artikel Pusat Bantuan — **0 data tiket simulasi/palsu**.

---

## 2. Fitur Utama

### Landing Page (`/`) & Login (`/login`)
- Landing page layanan IT dengan ringkasan SLA, katalog 7 bidang dukungan, panduan populer, serta tombol masuk ke `/login`.
- Halaman login split-screen dengan tab **Masuk** dan **Daftar Akun User**, opsi **Ingat sesi login**, serta dukungan **Google OAuth / Supabase Auth** jika dikonfigurasi di `.env` dan Supabase Dashboard.

### Portal User (`/user`)
1. **Dashboard User (`/user`)**: Ringkasan tiket milik akun aktif, nomor antrean real-time, pencarian cepat tiket sendiri, dan panduan troubleshooting populer.
2. **Buat Tiket Pengaduan (`/user/buat`)**: Formulir 6 kolom wajib + kontak opsional + upload screenshot maks. 2 MB + **Smart FAQ / Deflection** dari Pusat Bantuan.
3. **Pusat Bantuan (`/user/panduan`)**: Panduan troubleshooting mandiri per kategori dengan penghitung pembaca.
4. **Tiket Saya (`/user/tiket`)**: Tampilan **Kartu Tiket Antrean** (perforated ticket stub ungu-kuning) maupun **Tabel**, filter status/kategori/prioritas, halaman detail progres, diskusi dengan teknisi, dan **CSAT Rating (1–5 bintang)** setelah tiket `Selesai`.

### Workspace Petugas & Admin (`/admin`)
1. **Workspace Tiket (`/admin`)**: Antrean penuh seluruh pelapor, kolom SLA jam kerja (Senin–Jumat, 07:30–16:30 WIB, jeda otomatis saat `Menunggu Part` / `Eskalasi Vendor`), soft delete & **Arsip Terhapus** (Admin), serta ekspor **Excel** & **PDF**.
2. **Detail, Edit & Asisten Diagnosa AI (`/admin/tickets/:id`)**: Penugasan teknisi dari daftar staff, unit kerja dari Master Unit Kerja, catatan internal (`isInternal`), riwayat audit (`TicketHistory`), serta analisis akar masalah & solusi menggunakan `@google/genai` (`GEMINI_MODEL`, default `gemini-3.8-flash`) + fallback offline.
3. **Analitik (`/admin/analitik`)**: Kepatuhan SLA, distribusi kategori, kinerja teknisi/MTTR, dan rating CSAT.
4. **Kelola Panduan (`/admin/panduan`)**: Tambah, edit, publish/draft, dan hapus artikel Knowledge Base.
5. **Pengaturan Sistem (Khusus Admin)**: Kelola Akun (`/admin/users`), Master Unit Kerja (`/admin/departments`), dan Kop Surat Laporan (`/admin/settings`).

---

## 3. Tech Stack & Struktur Penting

- **Frontend**: React `19.0.1`, TypeScript, Vite `^8.3.0`, Tailwind CSS v4, `lucide-react`, lazy dynamic import untuk `xlsx` & `jspdf`.
- **Backend**: Express (`server.ts`, port `3000`), Prisma ORM (`^6.19.3`), `bcryptjs`, HMAC-SHA256 signed `HttpOnly` cookie, Server-Sent Events (`/api/events`), `@google/genai`.
- **SQL & RLS Supabase**: [prisma/supabase-schema.sql](file:///c:/Users/perdh/Downloads/Sistem-Ticketing-main/prisma/supabase-schema.sql) memuat definisi 7 tabel PostgreSQL, trigger `updatedAt`, publikasi `supabase_realtime`, kebijakan **Row Level Security (RLS)**, serta seed master awal (tanpa data tiket palsu).

---

## 4. Cara Menjalankan

1. **Instal dependensi**:
   ```bash
   npm install
   ```
2. **Sinkronkan database Prisma & seed data master**:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
3. **Jalankan server**:
   ```bash
   npm run dev
   ```
   - Landing Page: `http://localhost:3000/`
   - Login: `http://localhost:3000/login`
4. **Typecheck & Build Produksi**:
   ```bash
   npm run lint
   npm run build
   ```
