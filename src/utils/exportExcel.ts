import * as XLSX from "xlsx";
import { HelpdeskTicket, ReportConfig, ExportOptions } from "../types";
import { INDO_MONTHS } from "./dateUtils";

export function exportTicketsToExcel(
  tickets: HelpdeskTicket[],
  year: number,
  month: number,
  config: ReportConfig,
  options: ExportOptions = { showReporter: true }
) {
  const monthName =
    month === 0 ? "Semua Bulan (Jan - Des)" : INDO_MONTHS[month - 1];
  const workbook = XLSX.utils.book_new();
  const showReporter = options.showReporter !== false;

  // 1. Build Header info
  const totalTickets = tickets.length;
  const completedTickets = tickets.filter((t) => t.status === "Selesai").length;
  const inProgressTickets = tickets.filter(
    (t) => t.status === "Dalam Proses" || t.status === "Baru"
  ).length;
  const escalatedTickets = tickets.filter(
    (t) => t.status === "Eskalasi Vendor" || t.status === "Menunggu Part"
  ).length;
  const totalMinutes = tickets.reduce(
    (acc, t) => acc + (t.durationMinutes || 0),
    0
  );
  const avgMinutes =
    totalTickets > 0 ? Math.round(totalMinutes / totalTickets) : 0;
  const avgDurationStr =
    avgMinutes >= 60
      ? `${Math.floor(avgMinutes / 60)} Jam ${avgMinutes % 60} Menit`
      : `${avgMinutes} Menit`;

  // Build Table Header dynamically based on showReporter
  const tableHeader = [
    "No",
    "No. Tiket",
    "Hari & Tanggal",
    "Jam Aduan",
    ...(showReporter ? ["Nama Pelapor", "Divisi / Unit Kerja"] : []),
    "Kategori Gangguan",
    "Subkategori",
    "Prioritas",
    "Judul Gangguan",
    "Deskripsi Keluhan",
    "Analisis Akar Masalah (Root Cause)",
    "Tindakan & Solusi Teknis",
    "Tindakan Pencegahan",
    "Teknisi Penanggung Jawab",
    "Durasi Penanganan",
    "Status Tiket",
    "Waktu Penyelesaian",
  ];

  const periodSubtitle =
    month === 0
      ? `Periode: Tahun ${year} (Rekapitulasi Semua Bulan / Tahunan)`
      : `Periode: ${monthName} ${year}`;

  const rows: any[][] = [
    [config.institutionName.toUpperCase()],
    [config.departmentName.toUpperCase()],
    ["LAPORAN REKAPITULASI TIKET ADUAN HELPDESK & PENANGANAN GANGGUAN IT"],
    [periodSubtitle],
    [
      `Dicetak pada: ${new Date().toLocaleDateString("id-ID", {
        dateStyle: "full",
      })}`,
    ],
    [],
    ["RINGKASAN METRIK PELAYANAN HELPDESK:"],
    ["Total Tiket Aduan", totalTickets, "", "Tiket Selesai", completedTickets],
    [
      "Tingkat Penyelesaian",
      totalTickets
        ? `${Math.round((completedTickets / totalTickets) * 100)}%`
        : "0%",
      "",
      "Baru / Dalam Proses",
      inProgressTickets,
    ],
    [
      "Rata-rata Durasi Penanganan (MTTR)",
      avgDurationStr,
      "",
      "Eskalasi / Tertunda",
      escalatedTickets,
    ],
    [],
    tableHeader,
  ];

  // 2. Data rows
  tickets.forEach((t, idx) => {
    const row = [
      idx + 1,
      t.ticketNumber,
      `${t.dayName}, ${t.date}`,
      t.time,
      ...(showReporter ? [t.reporterName, t.reporterDept] : []),
      t.category,
      t.subCategory || "-",
      t.priority,
      t.problemTitle,
      t.problemDescription,
      t.rootCause || "-",
      t.actionTaken || "-",
      t.preventiveAction || "-",
      t.technicianName,
      t.durationFormatted || `${t.durationMinutes} Menit`,
      t.status,
      t.resolutionDate || "-",
    ];
    rows.push(row);
  });

  // 3. Signature block
  rows.push([]);
  rows.push([]);
  rows.push([
    "",
    "",
    "",
    "Mengetahui / Menyetujui:",
    "",
    "",
    "",
    "",
    "",
    "",
    `${config.city}, ${new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })}`,
  ]);
  rows.push([
    "",
    "",
    "",
    config.headTitle,
    "",
    "",
    "",
    "",
    "",
    "",
    config.technicianLeadTitle,
  ]);
  rows.push([]);
  rows.push([]);
  rows.push([]);
  rows.push([
    "",
    "",
    "",
    `(${config.headName})`,
    "",
    "",
    "",
    "",
    "",
    "",
    `(${config.technicianLeadName})`,
  ]);
  if (config.headNip || config.technicianLeadNip) {
    rows.push([
      "",
      "",
      "",
      config.headNip ? `NIP: ${config.headNip}` : "",
      "",
      "",
      "",
      "",
      "",
      "",
      config.technicianLeadNip ? `NIP: ${config.technicianLeadNip}` : "",
    ]);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(rows);

  const colWidths = [
    { wch: 5 },
    { wch: 18 },
    { wch: 22 },
    { wch: 12 },
    ...(showReporter ? [{ wch: 18 }, { wch: 22 }] : []),
    { wch: 24 },
    { wch: 26 },
    { wch: 12 },
    { wch: 30 },
    { wch: 45 },
    { wch: 45 },
    { wch: 50 },
    { wch: 40 },
    { wch: 25 },
    { wch: 16 },
    { wch: 15 },
    { wch: 22 },
  ];
  worksheet["!cols"] = colWidths;

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    `Rekap Helpdesk ${monthName}`
  );

  const fileName = `Rekap_Tiket_Helpdesk_${monthName}_${year}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}
