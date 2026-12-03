import { useState, useEffect, useCallback } from "react";
import {
  HelpdeskTicket,
  ReportConfig,
  UserAccount,
  UserPreferences,
  UserRole,
  KopSurat,
  KnowledgeArticle,
  DepartmentItem,
} from "./types";
import { Header, ActiveTab } from "./components/Header";
import { StatsCards } from "./components/StatsCards";
import { GenerationControlPanel } from "./components/GenerationControlPanel";
import { ViewerPeriodBar } from "./components/ViewerPeriodBar";
import { TicketsTable } from "./components/TicketsTable";
import { ComplaintForm } from "./components/ComplaintForm";
import { LandingPage } from "./components/LandingPage";
import { UserDashboard } from "./components/UserDashboard";
import { KnowledgeBaseView } from "./components/KnowledgeBaseView";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { TicketDetailModal } from "./components/TicketDetailModal";
import { TicketEditModal } from "./components/TicketEditModal";
import { ReportConfigModal } from "./components/ReportConfigModal";
import { LoginPage } from "./components/LoginPage";
import { UserManagementModal } from "./components/UserManagementModal";
import { DepartmentManagementModal } from "./components/DepartmentManagementModal";
import { UserProfileSettingsPage } from "./components/UserProfileSettingsPage";
import { CheckCircle, AlertCircle } from "lucide-react";

export default function App() {
  const now = new Date();
  const [route, setRoute] = useState<string>(() => window.location.pathname || "/");
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(0);
  const [showDeleted, setShowDeleted] = useState<boolean>(false);

  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [kbArticles, setKbArticles] = useState<KnowledgeArticle[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [technicians, setTechnicians] = useState<
    { id: string; name: string; username: string; role: string }[]
  >([]);
  const [globalStats, setGlobalStats] = useState<{
    activeTickets: number;
    completedTickets: number;
    avgCsat: number | null;
  } | null>(null);

  const [notification, setNotification] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [ticketsLoadError, setTicketsLoadError] = useState<string | null>(null);

  const [showReporterColumn, setShowReporterColumn] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const userRole: UserRole = currentUser ? currentUser.role : "viewer";
  const isStaff = userRole === "admin" || userRole === "operator";
  const [userPrefs, setUserPrefs] = useState<UserPreferences>({
    defaultDept: "",
    defaultContact: "",
    ticketViewMode: "cards",
  });

  useEffect(() => {
    if (!currentUser?.id) return;
    try {
      const raw = localStorage.getItem(`helpdesk_user_prefs_${currentUser.id}`);
      const fallbackView: "cards" | "table" =
        currentUser.role === "admin" || currentUser.role === "operator" ? "table" : "cards";
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserPreferences>;
        setUserPrefs({
          defaultDept: parsed.defaultDept || "",
          defaultContact: parsed.defaultContact || "",
          ticketViewMode:
            parsed.ticketViewMode === "cards" || parsed.ticketViewMode === "table"
              ? parsed.ticketViewMode
              : fallbackView,
        });
      } else {
        setUserPrefs({ defaultDept: "", defaultContact: "", ticketViewMode: fallbackView });
      }
    } catch {}
  }, [currentUser?.id, currentUser?.role]);

  const handleSavePreferences = (next: UserPreferences) => {
    setUserPrefs(next);
    if (currentUser?.id) {
      try {
        localStorage.setItem(`helpdesk_user_prefs_${currentUser.id}`, JSON.stringify(next));
      } catch {}
    }
  };

  const [selectedFormCategory, setSelectedFormCategory] = useState<string | undefined>(undefined);
  const [selectedKbArticleId, setSelectedKbArticleId] = useState<string | null>(null);
  const [liveRefreshTick, setLiveRefreshTick] = useState<number>(0);
  const [pendingPortalTarget, setPendingPortalTarget] = useState<{
    tab: ActiveTab;
    category?: string;
    articleId?: string;
  } | null>(null);

  // Sub-page view selections
  const [selectedTicketForDetail, setSelectedTicketForDetail] =
    useState<HelpdeskTicket | null>(null);
  const [selectedTicketForEdit, setSelectedTicketForEdit] =
    useState<HelpdeskTicket | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<HelpdeskTicket | null>(
    null
  );
  const [ticketToPermDelete, setTicketToPermDelete] =
    useState<HelpdeskTicket | null>(null);

  const [reportConfig, setReportConfig] = useState<ReportConfig>({
    institutionName: "Politeknik Kampar",
    departmentName: "ICT Center",
    reportTitle:
      "LAPORAN REKAPITULASI TIKET ADUAN HELPDESK & PENANGANAN GANGGUAN",
    city: "Kampar",
    headName: "Mahdiawan",
    headTitle: "KA. ICT",
    headNip: "123",
    technicianLeadName: "Rahmat Hamdani",
    technicianLeadTitle: "Fullstack Developer",
    technicianLeadNip: "",
  });

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || "/");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback((targetPath: string) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, "", targetPath);
    }
    setRoute(targetPath);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success") => {
      setNotification({ message, type });
      setTimeout(() => {
        setNotification((curr) => (curr?.message === message ? null : curr));
      }, 4500);
    },
    []
  );

  // Verify HttpOnly session cookie on startup
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
        } else {
          setCurrentUser(null);
        }
      })
      .catch(() => setCurrentUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const tabToRoute = useCallback((mode: "admin" | "user", tab: ActiveTab): string => {
    if (mode === "admin") {
      if (tab === "analytics") return "/admin/analitik";
      if (tab === "kb") return "/admin/panduan";
      if (tab === "complaint") return "/admin/input";
      return "/admin";
    }
    if (tab === "complaint") return "/user/buat";
    if (tab === "kb") return "/user/panduan";
    if (tab === "recap") return "/user/tiket";
    return "/user";
  }, []);

  // Enforce strict RBAC route separation (Staff -> /admin only, User -> /user only)
  useEffect(() => {
    if (!authChecked || !currentUser) return;
    if ((route === "/admin" || route.startsWith("/admin/")) && !isStaff) {
      navigateTo("/user");
      showToast("Akses ditolak. Halaman ini khusus Admin atau Petugas.", "error");
    } else if ((route === "/user" || route.startsWith("/user/")) && isStaff) {
      navigateTo("/admin");
    } else if (route === "/login") {
      navigateTo(isStaff ? "/admin" : "/user");
    }
  }, [authChecked, currentUser, isStaff, route, navigateTo, showToast]);

  const fetchKopSurat = useCallback(async () => {
    try {
      const res = await fetch("/api/kop-surat");
      if (res.ok) {
        const kop: KopSurat | null = await res.json();
        if (kop) {
          setReportConfig((prev) => ({
            ...prev,
            institutionName: kop.nama_instansi || prev.institutionName,
            departmentName: kop.unit_kerja || prev.departmentName,
            city: kop.kota || prev.city,
            headName: kop.nama_pimpinan || prev.headName,
            headTitle: kop.jabatan_pimpinan || prev.headTitle,
            headNip: kop.nip ?? "",
            technicianLeadName: kop.nama_koordinator || prev.technicianLeadName,
            technicianLeadTitle:
              kop.jabatan_koordinator || prev.technicianLeadTitle,
            technicianLeadNip: kop.nip_koordinator ?? "",
          }));
        }
      }
    } catch (err) {
      console.error("Gagal memuat konfigurasi kop surat:", err);
    }
  }, []);

  const fetchKbArticles = useCallback(async (isStaff: boolean) => {
    try {
      const res = await fetch(`/api/kb${isStaff ? "?all=true" : ""}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.articles)) setKbArticles(data.articles);
      }
    } catch {}
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await fetch("/api/departments");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.departments)) setDepartments(data.departments);
      }
    } catch {}
  }, []);

  const fetchTechnicians = useCallback(async () => {
    try {
      const res = await fetch("/api/users/technicians");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.technicians)) setTechnicians(data.technicians);
      }
    } catch {}
  }, []);

  const fetchGlobalStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats/summary");
      if (res.ok) {
        const data = await res.json();
        setGlobalStats({
          activeTickets: Number(data.activeTickets) || 0,
          completedTickets: Number(data.completedTickets) || 0,
          avgCsat: typeof data.avgCsat === "number" ? data.avgCsat : null,
        });
      }
    } catch {}
  }, []);

  const fetchTickets = useCallback(
    async (
      targetYear: number,
      targetMonth: number,
      deletedOnly: boolean
    ) => {
      try {
        const params = new URLSearchParams({
          year: String(targetYear),
          month: String(targetMonth),
        });
        if (deletedOnly) params.set("includeDeleted", "true");

        setTicketsLoadError(null);
        const res = await fetch(`/api/tickets?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.tickets)) {
            setTickets(data.tickets);
          }
        } else {
          const errData = await res.json().catch(() => null);
          setTicketsLoadError(
            errData?.error || `Gagal memuat daftar tiket (HTTP ${res.status}).`
          );
        }
      } catch (err) {
        console.error("Failed to load tickets:", err);
        setTicketsLoadError("Koneksi terganggu saat memuat daftar tiket.");
      }
    },
    []
  );

  useEffect(() => {
    fetchKopSurat();
    fetchDepartments();
    fetchGlobalStats();
  }, [fetchKopSurat, fetchDepartments, fetchGlobalStats]);

  useEffect(() => {
    if (!authChecked) return;
    fetchKbArticles(isStaff);
    if (isStaff) {
      fetchTechnicians();
    } else {
      setTechnicians([]);
    }
  }, [authChecked, isStaff, fetchKbArticles, fetchTechnicians]);

  useEffect(() => {
    if (!authChecked) return;
    if (!currentUser) {
      setTickets([]);
      setTicketsLoadError(null);
      return;
    }
    fetchTickets(year, month, showDeleted);
  }, [authChecked, currentUser, year, month, showDeleted, fetchTickets]);

  // Real-time SSE sync for tickets, comments, KB, and system metadata
  useEffect(() => {
    if (!authChecked) return;
    const es = new EventSource("/api/events");

    const onTicketsChanged = () => {
      if (currentUser) {
        fetchTickets(year, month, showDeleted);
      }
      fetchGlobalStats();
      setLiveRefreshTick((n) => n + 1);
    };
    const onKbChanged = () => {
      fetchKbArticles(isStaff);
    };
    const onMetaChanged = () => {
      fetchKopSurat();
      fetchDepartments();
    };

    es.addEventListener("tickets:changed", onTicketsChanged);
    es.addEventListener("kb:changed", onKbChanged);
    es.addEventListener("meta:changed", onMetaChanged);

    return () => {
      es.removeEventListener("tickets:changed", onTicketsChanged);
      es.removeEventListener("kb:changed", onKbChanged);
      es.removeEventListener("meta:changed", onMetaChanged);
      es.close();
    };
  }, [
    authChecked,
    currentUser,
    isStaff,
    year,
    month,
    showDeleted,
    fetchTickets,
    fetchGlobalStats,
    fetchKbArticles,
    fetchKopSurat,
    fetchDepartments,
  ]);

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    const staffUser = user.role === "admin" || user.role === "operator";
    const mode: "admin" | "user" = staffUser ? "admin" : "user";

    let targetRoute = staffUser ? "/admin" : "/user";
    if (pendingPortalTarget) {
      if (pendingPortalTarget.category) {
        setSelectedFormCategory(pendingPortalTarget.category);
      }
      if (pendingPortalTarget.articleId) {
        setSelectedKbArticleId(pendingPortalTarget.articleId);
      }
      targetRoute = tabToRoute(mode, pendingPortalTarget.tab);
      setPendingPortalTarget(null);
    }

    navigateTo(targetRoute);
    showToast(
      `Selamat datang, ${user.name}. Anda masuk sebagai ${user.role.toUpperCase()}.`,
      "success"
    );
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    try {
      localStorage.removeItem("helpdesk_my_tickets");
    } catch {}
    setCurrentUser(null);
    setTickets([]);
    setSelectedTicketForDetail(null);
    setSelectedTicketForEdit(null);
    setShowDeleted(false);
    navigateTo("/");
    showToast("Anda telah keluar dari sesi.", "info");
  };

  const handleRequireLogin = () => {
    navigateTo("/login");
    showToast(
      "Silakan masuk terlebih dahulu untuk melanjutkan.",
      "info"
    );
  };

  const handleEnterPortal = (
    targetTab: "dashboard" | "complaint" | "kb" = "dashboard",
    category?: string,
    articleId?: string
  ) => {
    if (category) setSelectedFormCategory(category);
    if (articleId !== undefined) setSelectedKbArticleId(articleId || null);

    if (!currentUser) {
      setPendingPortalTarget({ tab: targetTab, category, articleId });
      navigateTo("/login");
      return;
    }

    navigateTo(tabToRoute(isStaff ? "admin" : "user", targetTab));
  };

  const handleComplaintSubmitted = (createdTicket: HelpdeskTicket) => {
    const parts = createdTicket.date.split("-");
    const tYear = Number(parts[0]) || year;
    const tMonth = Number(parts[1]) || month;

    if (year === tYear && (month === 0 || month === tMonth)) {
      setTickets((prev) => [createdTicket, ...prev]);
    } else {
      setYear(tYear);
      setMonth(tMonth);
    }
    fetchGlobalStats();
    showToast(
      `Tiket pengaduan ${createdTicket.ticketNumber} berhasil dikirim.`,
      "success"
    );
  };

  // Lazy-load Excel export module on demand
  const handleExportExcel = async () => {
    if (!isStaff) {
      handleRequireLogin();
      return;
    }
    if (tickets.length === 0) {
      showToast("Tidak ada data tiket untuk diekspor.", "error");
      return;
    }
    const { exportTicketsToExcel } = await import("./utils/exportExcel");
    exportTicketsToExcel(tickets, year, month, reportConfig, {
      showReporter: showReporterColumn,
    });
    showToast(
      `Laporan Excel (.xlsx) berhasil diunduh${
        !showReporterColumn ? " (tanpa kolom Pelapor & Unit)" : ""
      }.`,
      "success"
    );
  };

  // Lazy-load PDF export module on demand
  const handleExportPdf = async () => {
    if (!isStaff) {
      handleRequireLogin();
      return;
    }
    if (tickets.length === 0) {
      showToast("Tidak ada data tiket untuk diekspor.", "error");
      return;
    }
    const { exportTicketsToPdf } = await import("./utils/exportPdf");
    exportTicketsToPdf(tickets, year, month, reportConfig, {
      showReporter: showReporterColumn,
    });
    showToast(
      `Laporan PDF berhasil dibuat${
        !showReporterColumn ? " (tanpa kolom Pelapor & Unit)" : ""
      }.`,
      "success"
    );
  };

  const handleTicketPatched = (patchedTicket: HelpdeskTicket) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === patchedTicket.id ? patchedTicket : t))
    );
    if (selectedTicketForDetail?.id === patchedTicket.id) {
      setSelectedTicketForDetail(patchedTicket);
    }
    showToast("Terima kasih! Penilaian kepuasan Anda telah tersimpan.", "success");
  };
  const handleSaveTicket = async (savedTicket: HelpdeskTicket) => {
    if (!isStaff) {
      handleRequireLogin();
      return;
    }

    const isExisting = tickets.some((t) => t.id === savedTicket.id);
    try {
      if (isExisting) {
        const res = await fetch(`/api/tickets/${savedTicket.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedTicket),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || "Gagal memperbarui tiket.");
        }
        const result = await res.json();
        const updatedTicket = result.ticket || savedTicket;
        setTickets((prev) =>
          prev.map((t) => (t.id === savedTicket.id ? updatedTicket : t))
        );
        if (selectedTicketForDetail?.id === savedTicket.id) {
          setSelectedTicketForDetail(updatedTicket);
        }
        showToast(
          `Tiket ${updatedTicket.ticketNumber} berhasil diperbarui.`,
          "success"
        );
      } else {
        const res = await fetch("/api/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savedTicket),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || "Gagal menyimpan tiket baru.");
        }
        const result = await res.json();
        const created = result.ticket || savedTicket;
        setTickets((prev) => [created, ...prev]);
        showToast(
          `Tiket ${created.ticketNumber} berhasil disimpan.`,
          "success"
        );
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Gagal menyimpan tiket.", "error");
    }
  };

  const handleDeleteTicket = (ticketId: string) => {
    if (!isStaff) {
      handleRequireLogin();
      return;
    }
    const target = tickets.find((t) => t.id === ticketId);
    if (target) {
      setTicketToDelete(target);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleConfirmDeleteTicket = async () => {
    if (!ticketToDelete) return;
    try {
      const res = await fetch(`/api/tickets/${ticketToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal mengarsipkan tiket.");
      setTickets((prev) => prev.filter((t) => t.id !== ticketToDelete.id));
      showToast(
        `Tiket ${ticketToDelete.ticketNumber} dipindahkan ke Arsip Terhapus.`,
        "info"
      );
      setTicketToDelete(null);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Gagal menghapus tiket.", "error");
      setTicketToDelete(null);
    }
  };

  const handleRestoreTicket = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/restore`, { method: "POST" });
      if (!res.ok) throw new Error("Gagal memulihkan tiket.");
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      showToast("Tiket berhasil dipulihkan ke daftar aktif.", "success");
    } catch (err: any) {
      showToast(err.message || "Gagal memulihkan tiket.", "error");
    }
  };

  const handlePermanentDeleteTicket = (ticketId: string) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (target) {
      setTicketToPermDelete(target);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!ticketToPermDelete) return;
    try {
      const res = await fetch(`/api/tickets/${ticketToPermDelete.id}/permanent`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus permanen.");
      setTickets((prev) => prev.filter((t) => t.id !== ticketToPermDelete.id));
      showToast(
        `Tiket ${ticketToPermDelete.ticketNumber} dihapus permanen dari database.`,
        "info"
      );
      setTicketToPermDelete(null);
    } catch (err: any) {
      showToast(err.message || "Gagal menghapus permanen.", "error");
      setTicketToPermDelete(null);
    }
  };

  const handleOpenAddTicket = () => {
    if (!isStaff) {
      handleRequireLogin();
      return;
    }
    setSelectedTicketForEdit(null);
    navigateTo("/admin/tickets/new");
  };

  const handleEditTicket = (ticket: HelpdeskTicket) => {
    if (!isStaff) {
      handleRequireLogin();
      return;
    }
    setSelectedTicketForEdit(ticket);
    navigateTo(`/admin/tickets/${ticket.id}/edit`);
  };

  const handleViewDetail = (ticket: HelpdeskTicket) => {
    setSelectedTicketForDetail(ticket);
    const prefix = (route === "/admin" || route.startsWith("/admin/")) && isStaff ? "/admin" : "/user";
    navigateTo(`${prefix}/tickets/${ticket.id}`);
  };

  const handleSaveReportConfig = async (newConfig: KopSurat): Promise<void> => {
    const response = await fetch("/api/kop-surat", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(newConfig),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => null);
      throw new Error(
        result?.message ?? "Gagal menyimpan konfigurasi kop surat."
      );
    }

    setReportConfig((prev) => ({
      ...prev,
      institutionName: newConfig.nama_instansi,
      departmentName: newConfig.unit_kerja,
      city: newConfig.kota,
      headName: newConfig.nama_pimpinan,
      headTitle: newConfig.jabatan_pimpinan,
      headNip: newConfig.nip || "",
      technicianLeadName: newConfig.nama_koordinator,
      technicianLeadTitle: newConfig.jabatan_koordinator,
      technicianLeadNip: newConfig.nip_koordinator || "",
    }));

    showToast("Pengaturan kop surat berhasil diperbarui.", "success");
  };

  const isAdminRoute = route === "/admin" || route.startsWith("/admin/");
  const isUserRoute = route === "/user" || route.startsWith("/user/");
  const isProtectedRoute = isAdminRoute || isUserRoute;

  if (route === "/login") {
    return (
      <LoginPage
        institutionName={reportConfig.institutionName}
        departmentName={reportConfig.departmentName}
        onLoginSuccess={(user) => handleLoginSuccess(user)}
        onBackToPortal={() => navigateTo("/")}
      />
    );
  }

  if (isProtectedRoute && !authChecked) {
    return (
      <div className="liquid-canvas min-h-screen flex items-center justify-center px-4">
        <div className="liquid-glass-strong rounded-3xl p-6 max-w-sm w-full space-y-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-200/70 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-36 rounded bg-zinc-200/80" />
              <div className="h-2.5 w-24 rounded bg-zinc-200/60" />
            </div>
          </div>
          <div className="h-2.5 w-full rounded bg-zinc-200/60" />
          <p className="text-[11px] font-semibold text-zinc-500 text-center pt-1">
            Memeriksa sesi Portal Helpdesk...
          </p>
        </div>
      </div>
    );
  }

  if (isProtectedRoute && !currentUser) {
    return (
      <LoginPage
        institutionName={reportConfig.institutionName}
        departmentName={reportConfig.departmentName}
        onLoginSuccess={(user) => handleLoginSuccess(user)}
        onBackToPortal={() => navigateTo("/")}
      />
    );
  }

  if (!isProtectedRoute) {
    return (
      <LandingPage
        institutionName={reportConfig.institutionName}
        departmentName={reportConfig.departmentName}
        city={reportConfig.city}
        kbArticles={kbArticles}
        currentUser={currentUser}
        onEnterPortal={handleEnterPortal}
        onNavigateLogin={() => navigateTo("/login")}
      />
    );
  }

  const dashboardMode: "user" | "admin" = isStaff ? "admin" : "user";
  const basePath = dashboardMode === "admin" ? "/admin" : "/user";
  const newTicketsCount = tickets.filter((t) => t.status === "Baru").length;

  const activeTab: ActiveTab = (() => {
    if (dashboardMode === "admin") {
      if (route === "/admin/analitik") return "analytics";
      if (route === "/admin/panduan") return "kb";
      if (route === "/admin/input") return "complaint";
      return "dashboard";
    }
    if (route === "/user/buat") return "complaint";
    if (route === "/user/panduan") return "kb";
    if (route === "/user/tiket") return "recap";
    return "dashboard";
  })();

  const editMatch = route.match(/^\/admin\/tickets\/([^/]+)\/edit$/);
  const detailMatch = route.match(/^\/(?:user|admin)\/tickets\/([^/]+)$/);
  const detailId = detailMatch?.[1] || null;
  const activeDetailTicket = detailId
    ? (selectedTicketForDetail?.id === detailId
        ? selectedTicketForDetail
        : tickets.find((t) => t.id === detailId) || ({ id: detailId } as HelpdeskTicket))
    : null;
  const activeEditTicket = editMatch?.[1]
    ? (selectedTicketForEdit?.id === editMatch[1]
        ? selectedTicketForEdit
        : tickets.find((t) => t.id === editMatch[1]) || null)
    : null;

  const handleTabChange = (tab: ActiveTab) => {
    if (tab !== "dashboard" && tab !== "recap" && showDeleted) {
      setShowDeleted(false);
    }
    navigateTo(tabToRoute(dashboardMode, tab));
  };

  return (
    <div className="liquid-canvas text-zinc-950 flex flex-col font-sans antialiased selection:bg-violet-600 selection:text-white">
      <Header
        mode={dashboardMode}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onGoHome={() => navigateTo("/")}
        ticketsCount={tickets.length}
        newTicketsCount={newTicketsCount}
        onOpenSettings={() => navigateTo("/admin/settings")}
        onOpenDepartments={() => navigateTo("/admin/departments")}
        onOpenProfile={() => navigateTo(`${basePath}/profil`)}
        onOpenAccountSettings={() =>
          navigateTo(dashboardMode === "admin" ? "/admin/akun" : "/user/pengaturan")
        }
        onOpenChangePassword={() => navigateTo(`${basePath}/password`)}
        onNavigateLogin={() => navigateTo("/login")}
        onOpenUserManagement={() => navigateTo("/admin/users")}
        onLogout={handleLogout}
        currentUser={currentUser}
        userRole={userRole}
        institutionName={reportConfig.institutionName}
        departmentName={reportConfig.departmentName}
      />

      {notification && (
        <div className="fixed top-20 right-4 z-50 max-w-md animate-in slide-in-from-top-3 duration-200">
          <div
            className={`liquid-glass-strong flex items-start gap-3 p-4 rounded-2xl border text-xs font-semibold ${
              notification.type === "success"
                ? "border-emerald-300 text-emerald-900"
                : notification.type === "error"
                ? "border-rose-300 text-rose-900"
                : "border-violet-300 text-violet-950"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  notification.type === "error"
                    ? "text-rose-600"
                    : "text-violet-600"
                }`}
              />
            )}
            <div className="flex-1">{notification.message}</div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {ticketsLoadError && (activeTab === "dashboard" || activeTab === "recap") && (
          <div
            role="alert"
            className="mb-4 liquid-glass rounded-2xl px-4 py-3 border border-rose-200 bg-rose-50/75 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{ticketsLoadError}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchTickets(year, month, showDeleted)}
              className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer transition"
            >
              Muat Ulang
            </button>
          </div>
        )}
        {ticketToDelete && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <p className="text-rose-900">
              Arsipkan tiket <strong className="font-mono">{ticketToDelete.ticketNumber}</strong> (
              <span className="italic">{ticketToDelete.problemTitle}</span>) ke Arsip Terhapus?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTicketToDelete(null)}
                className="px-3.5 py-1.5 font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteTicket}
                className="px-3.5 py-1.5 font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer"
              >
                Ya, Arsipkan
              </button>
            </div>
          </div>
        )}

        {ticketToPermDelete && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <p className="text-rose-900">
              Hapus permanen tiket <strong className="font-mono">{ticketToPermDelete.ticketNumber}</strong>? Data tidak dapat dipulihkan.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTicketToPermDelete(null)}
                className="px-3.5 py-1.5 font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPermanentDelete}
                className="px-3.5 py-1.5 font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        )}

        {route === "/admin/settings" && dashboardMode === "admin" ? (
          <ReportConfigModal
            isOpen
            config={reportConfig}
            onClose={() => navigateTo("/admin")}
            onSave={handleSaveReportConfig}
          />
        ) : route === "/admin/departments" && dashboardMode === "admin" ? (
          <DepartmentManagementModal
            isOpen
            onClose={() => navigateTo("/admin")}
            departments={departments}
            onRefresh={fetchDepartments}
            onShowToast={showToast}
          />
        ) : route === "/admin/users" && dashboardMode === "admin" ? (
          <UserManagementModal
            isOpen
            onClose={() => navigateTo("/admin")}
            currentUserId={currentUser?.id || ""}
          />
        ) : route === "/admin/profil" ||
          route === "/admin/akun" ||
          route === "/admin/password" ||
          route === "/user/profil" ||
          route === "/user/pengaturan" ||
          route === "/user/password" ? (
          currentUser ? (
            <UserProfileSettingsPage
              currentUser={currentUser}
              departments={departments}
              preferences={userPrefs}
              ticketsCount={tickets.length}
              initialTab={
                route.endsWith("/password")
                  ? "security"
                  : route.endsWith("/pengaturan") || route.endsWith("/akun")
                  ? "settings"
                  : "profile"
              }
              onTabNavigate={(tab) => {
                if (tab === "security") navigateTo(`${basePath}/password`);
                else if (tab === "settings")
                  navigateTo(dashboardMode === "admin" ? "/admin/akun" : "/user/pengaturan");
                else navigateTo(`${basePath}/profil`);
              }}
              onUserUpdated={(updated) => setCurrentUser(updated)}
              onSavePreferences={handleSavePreferences}
              onClose={() => navigateTo(basePath)}
              onShowToast={showToast}
            />
          ) : null
        ) : route === "/admin/tickets/new" && dashboardMode === "admin" ? (
          <TicketEditModal
            isOpen
            ticket={null}
            departments={departments}
            technicians={technicians}
            year={year}
            month={month}
            onClose={() => navigateTo("/admin")}
            onSave={handleSaveTicket}
          />
        ) : editMatch && dashboardMode === "admin" ? (
          <TicketEditModal
            isOpen
            ticket={activeEditTicket}
            departments={departments}
            technicians={technicians}
            year={year}
            month={month}
            onClose={() => navigateTo(`/admin/tickets/${editMatch[1]}`)}
            onSave={handleSaveTicket}
          />
        ) : detailMatch && activeDetailTicket ? (
          <TicketDetailModal
            ticket={activeDetailTicket}
            liveRefreshTick={liveRefreshTick}
            defaultAuthorName={currentUser?.name || ""}
            isOwner={Boolean(
              currentUser?.id && activeDetailTicket.createdById === currentUser.id
            )}
            onClose={() => {
              setSelectedTicketForDetail(null);
              navigateTo(basePath);
            }}
            onEdit={dashboardMode === "admin" ? handleEditTicket : undefined}
            onUpdateTicket={handleSaveTicket}
            onTicketPatched={handleTicketPatched}
            userRole={userRole}
            onRequireLogin={handleRequireLogin}
          />
        ) : dashboardMode === "user" && activeTab === "dashboard" ? (
          <UserDashboard
            institutionName={reportConfig.institutionName}
            departmentName={reportConfig.departmentName}
            currentUser={currentUser}
            tickets={tickets}
            kbArticles={kbArticles}
            globalStats={globalStats}
            onCreateTicket={() => handleTabChange("complaint")}
            onGoToRecap={() => handleTabChange("recap")}
            onOpenKb={(articleId) => {
              setSelectedKbArticleId(articleId || null);
              handleTabChange("kb");
            }}
            onViewTicket={handleViewDetail}
          />
        ) : activeTab === "complaint" ? (
          <ComplaintForm
            institutionName={reportConfig.institutionName}
            departmentName={reportConfig.departmentName}
            tickets={tickets}
            departments={departments}
            kbArticles={kbArticles}
            initialCategory={selectedFormCategory}
            defaultReporterName={currentUser?.name || ""}
            defaultReporterDept={userPrefs.defaultDept}
            defaultReporterContact={userPrefs.defaultContact || currentUser?.email || ""}
            userRole={userRole}
            onSubmitted={handleComplaintSubmitted}
            onGoToRecap={() =>
              handleTabChange(dashboardMode === "user" ? "recap" : "dashboard")
            }
            onGoToKb={() => handleTabChange("kb")}
            onViewTicket={handleViewDetail}
          />
        ) : activeTab === "kb" ? (
          <KnowledgeBaseView
            articles={kbArticles}
            initialArticleId={selectedKbArticleId}
            userRole={userRole}
            onRefresh={() => fetchKbArticles(isStaff)}
            onGoToComplaint={() => handleTabChange("complaint")}
            onShowToast={showToast}
          />
        ) : activeTab === "analytics" && dashboardMode === "admin" ? (
          <AnalyticsDashboard tickets={tickets} />
        ) : (
          <>
            {!showDeleted && (
              <StatsCards
                tickets={tickets}
                year={year}
                month={month}
                onSelectMonth={(m) => setMonth(m)}
              />
            )}

            {dashboardMode === "admin" ? (
              <GenerationControlPanel
                year={year}
                month={month}
                onYearChange={(newYear) => setYear(newYear)}
                onMonthChange={(newMonth) => setMonth(newMonth)}
                onExportExcel={handleExportExcel}
                onExportPdf={handleExportPdf}
                onAddNewTicket={handleOpenAddTicket}
                ticketsCount={tickets.length}
                showReporterColumn={showReporterColumn}
                onToggleReporterColumn={() =>
                  setShowReporterColumn(!showReporterColumn)
                }
              />
            ) : (
              <ViewerPeriodBar
                year={year}
                month={month}
                onYearChange={(newYear) => setYear(newYear)}
                onMonthChange={(newMonth) => setMonth(newMonth)}
                ticketsCount={tickets.length}
                onOpenComplaintForm={() => handleTabChange("complaint")}
              />
            )}

            <TicketsTable
              tickets={tickets}
              institutionName={reportConfig.institutionName}
              currentUserId={currentUser?.id}
              showReporterColumn={showReporterColumn}
              onToggleReporterColumn={() =>
                setShowReporterColumn(!showReporterColumn)
              }
              onViewDetail={handleViewDetail}
              onEditTicket={handleEditTicket}
              onDeleteTicket={handleDeleteTicket}
              onAnalyzeWithAI={handleViewDetail}
              userRole={userRole}
              defaultViewMode={userPrefs.ticketViewMode}
              showDeleted={dashboardMode === "admin" ? showDeleted : false}
              onToggleDeleted={() => setShowDeleted((s) => !s)}
              onRestoreTicket={handleRestoreTicket}
              onPermanentDeleteTicket={handlePermanentDeleteTicket}
              onQuickStatusChange={
                dashboardMode === "admin"
                  ? (ticket, nextStatus) =>
                      handleSaveTicket({ ...ticket, status: nextStatus })
                  : undefined
              }
            />
          </>
        )}
      </main>

      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-200/80 bg-white/50 backdrop-blur-md">
        <p>
          {reportConfig.institutionName} • {reportConfig.departmentName} — Sistem Layanan Helpdesk IT
        </p>
      </footer>
    </div>
  );
}
