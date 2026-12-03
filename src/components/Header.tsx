import React, { useState, useRef, useEffect } from "react";
import {
  Settings,
  LogIn,
  LogOut,
  Users,
  MessageSquarePlus,
  LayoutList,
  UserCircle2,
  BookOpen,
  BarChart3,
  Building2,
  KeyRound,
  ChevronDown,
  Home,
  LayoutDashboard,
  SlidersHorizontal,
} from "lucide-react";
import LogoPolkam from "../assets/images/polkam.png";
import { UserAccount, UserRole } from "../types";

export type ActiveTab = "dashboard" | "complaint" | "kb" | "recap" | "analytics";

interface HeaderProps {
  mode: "user" | "admin";
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onGoHome: () => void;
  ticketsCount: number;
  newTicketsCount: number;
  onOpenSettings: () => void;
  onOpenDepartments: () => void;
  onOpenProfile: () => void;
  onOpenAccountSettings: () => void;
  onOpenChangePassword: () => void;
  onNavigateLogin: () => void;
  onOpenUserManagement: () => void;
  onLogout: () => void;
  currentUser: UserAccount | null;
  userRole: UserRole;
  institutionName: string;
  departmentName: string;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  activeTab,
  onTabChange,
  onGoHome,
  ticketsCount,
  newTicketsCount,
  onOpenSettings,
  onOpenDepartments,
  onOpenProfile,
  onOpenAccountSettings,
  onOpenChangePassword,
  onNavigateLogin,
  onOpenUserManagement,
  onLogout,
  currentUser,
  userRole,
  institutionName,
  departmentName,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const navBtnClass = (isActive: boolean) =>
    `flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
      isActive
        ? "bg-white text-violet-700 shadow-xs border border-zinc-200/80"
        : "text-zinc-600 hover:text-zinc-950 hover:bg-white/70"
    }`;

  return (
    <header className="liquid-navbar text-zinc-950 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand & Institution -> click goes back to Landing Page */}
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
            title="Kembali ke Landing Page"
          >
            <div className="w-10 h-10 rounded-2xl bg-white border border-zinc-200 p-1.5 flex items-center justify-center shrink-0">
              <img
                src={LogoPolkam}
                alt="Logo Instansi"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-zinc-950 truncate">
                Helpdesk IT
              </h1>
              <p className="text-[11px] text-zinc-500 truncate max-w-[200px] sm:max-w-xs">
                {mode === "admin"
                  ? `Dashboard Admin • ${departmentName}`
                  : `Dashboard User • ${institutionName}`}
              </p>
            </div>
          </button>

          {/* Center Navigation Menus */}
          <nav className="flex items-center gap-1 bg-zinc-100/90 p-1 rounded-2xl border border-zinc-200/80 order-3 lg:order-2 w-full lg:w-auto overflow-x-auto">
            {mode === "user" ? (
              <>
                <button
                  type="button"
                  onClick={() => onTabChange("dashboard")}
                  className={navBtnClass(activeTab === "dashboard")}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("complaint")}
                  className={navBtnClass(activeTab === "complaint")}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Buat Tiket</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("kb")}
                  className={navBtnClass(activeTab === "kb")}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Pusat Bantuan</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("recap")}
                  className={navBtnClass(activeTab === "recap")}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  <span>Tiket Saya</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-md font-bold ${
                      activeTab === "recap"
                        ? "bg-violet-600 text-white"
                        : "bg-zinc-200/80 text-zinc-700"
                    }`}
                  >
                    {ticketsCount}
                  </span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onTabChange("dashboard")}
                  className={navBtnClass(activeTab === "dashboard")}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  <span>Workspace Tiket</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-md font-bold ${
                      activeTab === "dashboard"
                        ? "bg-violet-600 text-white"
                        : "bg-zinc-200/80 text-zinc-700"
                    }`}
                  >
                    {ticketsCount}
                  </span>
                  {newTicketsCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded-md font-bold bg-rose-600 text-white">
                      {newTicketsCount} baru
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("analytics")}
                  className={navBtnClass(activeTab === "analytics")}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Analitik</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("kb")}
                  className={navBtnClass(activeTab === "kb")}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Kelola Panduan</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("complaint")}
                  className={navBtnClass(activeTab === "complaint")}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Input Tiket</span>
                </button>
              </>
            )}
          </nav>

          {/* Right Controls (Strict RBAC — separated Admin & User workspaces) */}
          <div className="flex items-center gap-2 order-2 lg:order-3">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Ke Beranda"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-800 transition cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Beranda</span>
            </button>

            {!currentUser ? (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white border border-zinc-800 font-semibold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-violet-400" />
                <span>Masuk</span>
              </button>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Menu akun pengguna"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white hover:bg-violet-50 border border-zinc-200 text-xs font-semibold text-zinc-900 transition cursor-pointer"
                >
                  <UserCircle2 className="w-4 h-4 text-violet-700 shrink-0" />
                  <span className="hidden sm:inline max-w-[130px] truncate">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] uppercase text-zinc-500">
                    ({userRole})
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white/98 backdrop-blur-xl border border-zinc-200 rounded-2xl p-1.5 text-xs shadow-2xl z-50">
                    <div className="px-3 py-2 border-b border-zinc-200/80 mb-1">
                      <p className="font-bold text-zinc-950 truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-zinc-500 truncate">
                        {currentUser.email || `@${currentUser.username}`} • {userRole}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenProfile();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-800 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                    >
                      <UserCircle2 className="w-3.5 h-3.5" />
                      <span>Profil Saya</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAccountSettings();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-800 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Pengaturan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenChangePassword();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-800 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Keamanan &amp; Kata Sandi</span>
                    </button>

                    {userRole === "admin" && (
                      <>
                        <div className="my-1 border-t border-zinc-200/70" />
                        <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Administrasi Sistem
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenUserManagement();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-700 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Kelola Akun</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenDepartments();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-700 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          <span>Master Unit Kerja</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenSettings();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-700 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Kop Surat &amp; Laporan</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onGoHome();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-zinc-700 hover:bg-violet-50 hover:text-violet-700 font-medium cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Landing Page</span>
                    </button>

                    <div className="my-1 border-t border-slate-200/70" />

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
