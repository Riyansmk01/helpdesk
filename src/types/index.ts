export type PriorityLevel = "Rendah" | "Sedang" | "Tinggi" | "Kritis";
export type TicketStatus =
  | "Baru"
  | "Dalam Proses"
  | "Selesai"
  | "Eskalasi Vendor"
  | "Menunggu Part";

export interface TicketComment {
  id: string;
  ticketId: string;
  authorName: string;
  authorRole: string;
  message: string;
  isInternal: boolean;
  createdAt: string;
}

export interface TicketHistory {
  id: string;
  ticketId: string;
  actorName: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface HelpdeskTicket {
  id: string;
  ticketNumber: string;
  date: string; // YYYY-MM-DD
  dayName: string;
  time: string;
  reporterName: string;
  reporterDept: string;
  reporterContact?: string | null;
  category: string;
  subCategory?: string;
  priority: PriorityLevel;
  problemTitle: string;
  problemDescription: string;
  attachmentName?: string | null;
  attachmentData?: string | null;
  hasAttachment?: boolean;
  technicianName: string;
  assignedToId?: string | null;
  createdById?: string | null;
  durationMinutes: number;
  durationFormatted: string;
  rootCause: string;
  actionTaken: string;
  preventiveAction: string;
  status: TicketStatus;
  resolutionDate?: string | null;
  institutionContext?: string | null;
  csatRating?: number | null;
  csatComment?: string | null;
  source?: string;
  queueNumber?: number | null;
  deletedAt?: string | null;
  createdAt?: string;
  comments?: TicketComment[];
  histories?: TicketHistory[];
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  keywords: string;
  summary: string;
  steps: string[];
  isPublished: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

export interface ComplaintPayload {
  reporterName: string;
  reporterDept: string;
  reporterContact?: string;
  category: string;
  subCategory: string;
  problemTitle: string;
  problemDescription: string;
  attachmentName?: string;
  attachmentData?: string;
}

export interface ReportConfig {
  institutionName: string;
  departmentName: string;
  reportTitle: string;
  city: string;
  headName: string;
  headTitle: string;
  headNip?: string;
  technicianLeadName: string;
  technicianLeadTitle: string;
  technicianLeadNip?: string;
}

export interface GenerationParams {
  year: number;
  month: number;
  count: number;
  categoryFilter: string;
  institutionContext: string;
  customTopic?: string;
  technician?: string;
}

export interface ExportOptions {
  showReporter?: boolean;
}

export interface AIAnalysisResult {
  akarMasalah: string;
  solusiTeknis: string;
  tindakanPencegahan: string;
  estimasiWaktu: string;
  tingkatKesulitan: string;
  rekomendasiEskalasi?: string;
}

export type UserRole = "admin" | "operator" | "user" | "viewer";

export interface UserAccount {
  id: string;
  username: string;
  email?: string | null;
  authProvider?: string;
  name: string;
  role: "admin" | "operator" | "user";
  password?: string;
  createdAt: string;
}

export interface UserPreferences {
  defaultDept: string;
  defaultContact: string;
  ticketViewMode: "cards" | "table";
}

export interface KopSurat {
  nama_instansi: string;
  unit_kerja: string;
  kota: string;
  nama_pimpinan: string;
  jabatan_pimpinan: string;
  nip?: string;
  nama_koordinator: string;
  jabatan_koordinator: string;
  nip_koordinator?: string;
}
