-- ============================================================
-- SCHEMA HELPDESK IT (PostgreSQL / Supabase SQL Editor)
-- Kompatibel dengan prisma/schema.prisma (tanpa data tiket palsu)
-- ============================================================

-- 1. Tabel User (Admin, Operator, User)
CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "email" TEXT,
  "googleId" TEXT,
  "authProvider" TEXT NOT NULL DEFAULT 'local',
  "password" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'user',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "User_googleId_key" ON "User"("googleId");

-- 2. Tabel Ticket (Pengaduan & Antrian Helpdesk)
CREATE TABLE IF NOT EXISTS "Ticket" (
  "id" TEXT NOT NULL,
  "ticketNumber" TEXT NOT NULL,
  "date" TEXT NOT NULL,
  "dayName" TEXT NOT NULL,
  "time" TEXT NOT NULL,
  "reporterName" TEXT NOT NULL,
  "reporterDept" TEXT NOT NULL,
  "reporterContact" TEXT,
  "category" TEXT NOT NULL,
  "subCategory" TEXT NOT NULL DEFAULT '',
  "priority" TEXT NOT NULL DEFAULT 'Sedang',
  "problemTitle" TEXT NOT NULL,
  "problemDescription" TEXT NOT NULL DEFAULT '',
  "attachmentName" TEXT,
  "attachmentData" TEXT,
  "technicianName" TEXT NOT NULL DEFAULT 'Belum Ditugaskan',
  "assignedToId" TEXT,
  "createdById" TEXT,
  "durationMinutes" INTEGER NOT NULL DEFAULT 0,
  "durationFormatted" TEXT NOT NULL DEFAULT '-',
  "rootCause" TEXT NOT NULL DEFAULT '',
  "actionTaken" TEXT NOT NULL DEFAULT '',
  "preventiveAction" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Baru',
  "resolutionDate" TEXT,
  "institutionContext" TEXT,
  "csatRating" INTEGER,
  "csatComment" TEXT,
  "source" TEXT NOT NULL DEFAULT 'manual',
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Ticket_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Ticket_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "Ticket_ticketNumber_key" ON "Ticket"("ticketNumber");
CREATE INDEX IF NOT EXISTS "Ticket_date_idx" ON "Ticket"("date");
CREATE INDEX IF NOT EXISTS "Ticket_category_idx" ON "Ticket"("category");
CREATE INDEX IF NOT EXISTS "Ticket_status_idx" ON "Ticket"("status");
CREATE INDEX IF NOT EXISTS "Ticket_deletedAt_idx" ON "Ticket"("deletedAt");

-- 3. Tabel TicketComment (Diskusi Dua Arah & Catatan Internal)
CREATE TABLE IF NOT EXISTS "TicketComment" (
  "id" TEXT NOT NULL,
  "ticketId" TEXT NOT NULL,
  "authorName" TEXT NOT NULL,
  "authorRole" TEXT NOT NULL DEFAULT 'viewer',
  "message" TEXT NOT NULL,
  "isInternal" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TicketComment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TicketComment_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "TicketComment_ticketId_idx" ON "TicketComment"("ticketId");

-- 4. Tabel TicketHistory (Audit Trail & Timeline Progres)
CREATE TABLE IF NOT EXISTS "TicketHistory" (
  "id" TEXT NOT NULL,
  "ticketId" TEXT NOT NULL,
  "actorName" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "detail" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TicketHistory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TicketHistory_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "TicketHistory_ticketId_idx" ON "TicketHistory"("ticketId");

-- 5. Tabel KnowledgeArticle (Pusat Bantuan & Smart FAQ)
CREATE TABLE IF NOT EXISTS "KnowledgeArticle" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "keywords" TEXT NOT NULL DEFAULT '',
  "summary" TEXT NOT NULL,
  "steps" TEXT NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "views" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KnowledgeArticle_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KnowledgeArticle_category_idx" ON "KnowledgeArticle"("category");

-- 6. Tabel Department (Master Unit Kerja)
CREATE TABLE IF NOT EXISTS "Department" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Department_name_key" ON "Department"("name");

-- 7. Tabel KopSurat (Konfigurasi Instansi & Penandatangan Laporan)
CREATE TABLE IF NOT EXISTS "KopSurat" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "nama_instansi" TEXT NOT NULL,
  "unit_kerja" TEXT NOT NULL,
  "kota" TEXT NOT NULL,
  "nama_pimpinan" TEXT NOT NULL,
  "jabatan_pimpinan" TEXT NOT NULL,
  "nip" TEXT NOT NULL DEFAULT '',
  "nama_koordinator" TEXT NOT NULL,
  "jabatan_koordinator" TEXT NOT NULL,
  "nip_koordinator" TEXT NOT NULL DEFAULT '',
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KopSurat_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- TRIGGER AUTO-UPDATE "updatedAt" & SUPABASE REALTIME
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_user_updated_at ON "User";
CREATE TRIGGER trg_user_updated_at BEFORE UPDATE ON "User"
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_ticket_updated_at ON "Ticket";
CREATE TRIGGER trg_ticket_updated_at BEFORE UPDATE ON "Ticket"
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kb_updated_at ON "KnowledgeArticle";
CREATE TRIGGER trg_kb_updated_at BEFORE UPDATE ON "KnowledgeArticle"
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_kop_updated_at ON "KopSurat";
CREATE TRIGGER trg_kop_updated_at BEFORE UPDATE ON "KopSurat"
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Aktifkan publikasi Realtime Supabase (abaikan jika tabel sudah tergabung)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE "Ticket", "TicketComment", "TicketHistory";
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================
-- ROW LEVEL SECURITY (RLS) — PRIVASI & KEAMANAN DATA SUPABASE
-- Service Role / Postgres (backend) otomatis melewati RLS,
-- sedangkan akses langsung Publishable Key (anon/authenticated) dibatasi ketat.
-- ============================================================
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Ticket" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TicketComment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TicketHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "KnowledgeArticle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Department" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "KopSurat" ENABLE ROW LEVEL SECURITY;

-- Master & Panduan Publik (Read-Only untuk published KB, Department, KopSurat)
DROP POLICY IF EXISTS "dept_public_read" ON "Department";
CREATE POLICY "dept_public_read" ON "Department"
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "kop_public_read" ON "KopSurat";
CREATE POLICY "kop_public_read" ON "KopSurat"
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "kb_published_read" ON "KnowledgeArticle";
CREATE POLICY "kb_published_read" ON "KnowledgeArticle"
  FOR SELECT TO anon, authenticated USING ("isPublished" = true);

-- Kebijakan Privasi Tiket: User terautentikasi Supabase hanya dapat melihat tiket miliknya sendiri
DROP POLICY IF EXISTS "ticket_owner_read" ON "Ticket";
CREATE POLICY "ticket_owner_read" ON "Ticket"
  FOR SELECT TO authenticated
  USING (
    "deletedAt" IS NULL
    AND EXISTS (
      SELECT 1 FROM "User" u
      WHERE u."id" = "Ticket"."createdById"
        AND u."googleId" = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "comment_owner_read" ON "TicketComment";
CREATE POLICY "comment_owner_read" ON "TicketComment"
  FOR SELECT TO authenticated
  USING (
    "isInternal" = false
    AND EXISTS (
      SELECT 1 FROM "Ticket" t
      JOIN "User" u ON u."id" = t."createdById"
      WHERE t."id" = "TicketComment"."ticketId"
        AND t."deletedAt" IS NULL
        AND u."googleId" = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "history_owner_read" ON "TicketHistory";
CREATE POLICY "history_owner_read" ON "TicketHistory"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Ticket" t
      JOIN "User" u ON u."id" = t."createdById"
      WHERE t."id" = "TicketHistory"."ticketId"
        AND t."deletedAt" IS NULL
        AND u."googleId" = auth.uid()::text
    )
  );

-- ============================================================
-- DATA MASTER AWAL (Tanpa Data Tiket Palsu)
-- ============================================================
INSERT INTO "KopSurat" (
  "id", "nama_instansi", "unit_kerja", "kota",
  "nama_pimpinan", "jabatan_pimpinan", "nip",
  "nama_koordinator", "jabatan_koordinator", "nip_koordinator"
)
VALUES (
  'default', 'Politeknik Kampar', 'ICT Center', 'Kampar',
  'Mahdiawan', 'KA. ICT', '123',
  'Rahmat Hamdani', 'Fullstack Developer', ''
)
ON CONFLICT ("id") DO NOTHING;

-- Akun Default (Admin & Operator pakai Gmail, User pakai Username — password di-hash bcrypt)
INSERT INTO "User" (
  "id", "username", "email", "authProvider", "password", "name", "role"
)
VALUES
  (
    'usr-admin-1', 'admin', 'admin@gmail.com', 'local',
    '$2b$10$kkW19NPgB3k/2jdmoErT1e9aGQiKk4DbXqg9BAVfqESorhO/aAvRe',
    'Administrator Utama', 'admin'
  ),
  (
    'usr-op-1', 'operator', 'operator@gmail.com', 'local',
    '$2b$10$HdyQbbXfodDBqWltGRtskO4HTO0SAZiBbOff0d3nKvoPM4JghU6l.',
    'Petugas Helpdesk IT', 'operator'
  ),
  (
    'usr-user-1', 'user', NULL, 'local',
    '$2b$10$OwCsMVUjjlo3Cxaq3sCnS.eakegXKaqJGAKKjkix0qaqrdBgnb7ti',
    'Pengguna Layanan', 'user'
  ),
  (
    'usr-test-1', 'usertest', NULL, 'local',
    '$2b$10$pUSeZk1bQW94jrlX4yaWUOl7VWaQUNDq5Mt7J9xzfDr1dQbpz854e',
    'Akun User Testing', 'user'
  )
ON CONFLICT ("username") DO NOTHING;

-- Master Unit Kerja / Departemen
INSERT INTO "Department" ("id", "name", "code")
VALUES
  ('dept-kpg', 'Kepegawaian', 'KPG'),
  ('dept-keu', 'Keuangan & Akuntansi', 'KEU'),
  ('dept-sek', 'Sekretariat', 'SEK'),
  ('dept-prp', 'Perencanaan & Program', 'PRP'),
  ('dept-plp', 'Pelayanan Publik', 'PLP'),
  ('dept-hkm', 'Hukum & Organisasi', 'HKM'),
  ('dept-log', 'Logistik & Umum', 'LOG'),
  ('dept-akd', 'Akademik & Kemahasiswaan', 'AKD'),
  ('dept-ict', 'ICT Center', 'ICT')
ON CONFLICT ("name") DO NOTHING;

-- Pusat Bantuan & Smart FAQ (KnowledgeArticle)
INSERT INTO "KnowledgeArticle" (
  "id", "title", "category", "keywords", "summary", "steps", "isPublished"
)
VALUES
  (
    'kb-wifi',
    'Cara Mengatasi WiFi Putus-putus atau Koneksi LAN Terbatas',
    'Jaringan & Internet',
    'wifi,internet,lan,jaringan,putus,koneksi,rto,lambat',
    'Panduan cepat pengecekan konektivitas jaringan lokal dan nirkabel sebelum melapor ke teknisi.',
    '["Matikan WiFi selama 10 detik lalu hubungkan kembali (atau cabut-pasang kabel LAN di PC Anda).","Periksa apakah perangkat lain di ruangan yang sama mengalami gangguan serupa.","Lakukan restart perangkat laptop/PC dan coba buka ulang browser atau aplikasi kerja."]',
    true
  ),
  (
    'kb-email',
    'Solusi Akun Domain Terkunci atau Lupa Password Email Dinas',
    'Akun & Akses Email',
    'password,sandi,terkunci,login,akun,email,sso,outlook',
    'Langkah verifikasi akun terkunci akibat salah sandi berulang atau sinkronisasi perangkat mobile.',
    '["Pastikan tombol CapsLock tidak aktif dan periksa ejaan username/email Anda.","Jika baru mengganti sandi, perbarui juga sandi tersimpan di Outlook/HP agar akun tidak terkunci otomatis.","Coba akses melalui mode Incognito/Private Browser untuk memastikan bukan masalah cache."]',
    true
  ),
  (
    'kb-printer',
    'Mengatasi Printer Paper Jam & Antrean Cetak (Spooler) Macet',
    'Printer & Scanner',
    'printer,cetak,print,paper jam,kertas,scanner,spooler,tinta',
    'Langkah aman membersihkan kertas tersangkut dan mereset antrean cetak pada printer jaringan.',
    '["Periksa apakah ada serpihan kertas tersangkut di baki input maupun penutup belakang printer.","Matikan printer selama 15 detik lalu nyalakan kembali hingga lampu indikator siap.","Pastikan kabel USB/jaringan terpasang rapat dan batalkan dokumen error pada Print Queue."]',
    true
  ),
  (
    'kb-bsod',
    'Penanganan Awal Komputer Hang atau Blue Screen (BSOD)',
    'Hardware & Komputer',
    'bsod,blue screen,restart,hang,lemot,mati,komputer,pc,laptop',
    'Tindakan darurat saat workstation mengalami freeze atau restart mendadak.',
    '["Catat atau foto kode error (Stop Code) yang muncul di layar biru.","Lepaskan perangkat USB eksternal yang tidak diperlukan lalu restart perangkat.","Pastikan ventilasi kipas tidak tertutup dan kabel daya/adaptor terpasang kencang."]',
    true
  ),
  (
    'kb-app',
    'Troubleshooting Error 500 atau Timeout pada Aplikasi Internal',
    'Sistem & Aplikasi',
    'aplikasi,error,500,timeout,sim,sistem,database,gagal',
    'Langkah pengecekan cepat saat sistem informasi mengalami gagal muat atau sesi habis.',
    '["Muat ulang halaman (Ctrl+F5) atau logout lalu login kembali ke aplikasi.","Lampirkan screenshot pesan error atau kode HTTP pada form pengaduan.","Catat menu dan jam kejadian agar teknisi dapat langsung menelusuri log server."]',
    true
  )
ON CONFLICT ("id") DO NOTHING;
