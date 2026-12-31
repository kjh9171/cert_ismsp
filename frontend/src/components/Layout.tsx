import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarRange,
  ClipboardList,
  BookOpen,
  FolderOpen,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Building2,
  Lock,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../auth";
import { ROLE_LABEL } from "../lib/format";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
  hint: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "대시보드", icon: LayoutDashboard, end: true, hint: "Executive Overview" },
  { to: "/wbs", label: "WBS 일정표", icon: CalendarRange, end: false, hint: "16주 간트" },
  { to: "/application", label: "인증신청 · 체크리스트", icon: ClipboardList, end: false, hint: "붙임1~6" },
  { to: "/soa", label: "운영명세서 (SoA)", icon: BookOpen, end: false, hint: "101개 통제항목" },
  { to: "/documents", label: "보안 문서함", icon: FolderOpen, end: false, hint: "Evidence Repository" },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function BrandMark({ size = "lg" }: { size?: "lg" | "sm" }) {
  const box = size === "lg" ? "h-11 w-11 rounded-[14px]" : "h-9 w-9 rounded-[11px]";
  const icon = size === "lg" ? 23 : 19;
  return (
    <span
      className={`relative flex ${box} shrink-0 items-center justify-center bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 shadow-brand-sm`}
    >
      <ShieldCheck size={icon} className="text-white" strokeWidth={2.3} />
      <span className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/25" />
    </span>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { tenant } = useAuth();
  return (
    <div className="relative flex h-full flex-col">
      {/* 앰비언트 글로우 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-navy-400/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.5]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "linear-gradient(to bottom, black, transparent 75%)",
            WebkitMaskImage: "linear-gradient(to bottom, black, transparent 75%)",
          }}
        />
      </div>

      <div className="relative flex items-center gap-3 px-5 pb-6 pt-6">
        <BrandMark />
        <div className="min-w-0">
          <div className="text-[19px] font-black leading-none tracking-[-0.03em] text-white">CertLab</div>
          <div className="mt-1.5 truncate text-[10px] font-bold uppercase tracking-[0.14em] text-navy-200/70">
            vCISO · ISMS-P · ISO 27001
          </div>
        </div>
      </div>

      <div className="relative px-5 pb-2">
        <p className="text-[10px] font-black uppercase tracking-[0.22em] text-navy-200/45">Workspace</p>
      </div>

      <nav className="relative flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              title={item.hint}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[13.5px] font-bold transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-brand-sm"
                    : "text-navy-100/70 hover:bg-white/[0.07] hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute -left-3 top-1/2 h-7 w-[3.5px] -translate-y-1/2 rounded-r-full bg-brand-300" />
                  )}
                  <span
                    className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] transition-all duration-200 ${
                      isActive
                        ? "bg-white/[0.18] text-white shadow-inner-line"
                        : "bg-white/[0.05] text-navy-100/75 group-hover:bg-white/[0.12] group-hover:text-white"
                    }`}
                  >
                    <Icon size={17.5} strokeWidth={2.1} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate leading-tight">{item.label}</span>
                    <span
                      className={`mt-0.5 block truncate text-[9.5px] font-bold uppercase tracking-[0.12em] ${
                        isActive ? "text-white/65" : "text-navy-200/35 group-hover:text-navy-200/60"
                      }`}
                    >
                      {item.hint}
                    </span>
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="relative px-4 pb-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-[11px] font-black text-navy-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
              <Lock size={12.5} strokeWidth={2.5} />
            </span>
            테넌트 격리 활성
          </div>
          <p className="mt-2 truncate text-[11.5px] font-bold text-white/90">{tenant?.name ?? "기본 테넌트"}</p>
          <p className="mt-0.5 text-[10.5px] font-medium leading-relaxed text-navy-200/60">
            모든 데이터는 tenant_id로 스코프됩니다.
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[9.5px] font-black uppercase tracking-[0.16em] text-navy-200/45">
            <ShieldCheck size={11} />
            CertLab Security Console v1.0
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, tenant, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const current = NAV_ITEMS.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to),
  );
  const currentLabel = current?.label ?? "CertLab Console";

  return (
    <div className="min-h-screen">
      {/* 데스크톱 사이드바 */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-[268px] bg-navy-900 shadow-[8px_0_32px_-16px_rgba(10,19,38,0.55)] lg:block">
        <SidebarContent />
      </aside>

      {/* 모바일 드로어 */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-[80] lg:hidden">
          <div
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[292px] max-w-[86vw] bg-navy-900 shadow-pop animate-fade-up">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="icon-btn absolute right-3 top-5 z-10 !text-navy-100 hover:!bg-white/10 hover:!text-white"
              aria-label="메뉴 닫기"
            >
              <X size={20} />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-[268px]">
        <header className="no-print sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-slate-200/75 bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            className="icon-btn -ml-1 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="메뉴 열기"
          >
            <Menu size={21} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[10.5px] font-black uppercase tracking-[0.14em] text-slate-400">
              <span className="hidden sm:inline">CertLab Console</span>
              <ChevronRight size={11} className="hidden sm:inline" />
              <span className="truncate text-brand-700">{currentLabel}</span>
            </div>
            <div className="mt-1 flex min-w-0 items-center gap-2">
              <Building2 size={15} className="shrink-0 text-navy-700" strokeWidth={2.3} />
              <h1 className="truncate text-[15.5px] font-black tracking-[-0.02em] text-navy-950">
                {tenant?.name ?? user?.tenantName ?? "CertLab"}
              </h1>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-[3px] text-[10px] font-black text-emerald-700 ring-1 ring-inset ring-emerald-600/15 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
                테넌트 활성
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-[10px] border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-[10.5px] font-black text-slate-600 xl:inline-flex">
              <Lock size={12.5} className="text-brand-600" strokeWidth={2.5} />
              TLS · 보안 연결
            </span>

            {user && (
              <span className="chip hidden bg-navy-50 text-navy-800 ring-navy-900/[0.07] lg:inline-flex">
                <ShieldCheck size={12} strokeWidth={2.5} />
                {ROLE_LABEL[user.role]}
              </span>
            )}

            <div className="hidden items-center gap-2.5 rounded-[14px] border border-slate-200/80 bg-white py-1.5 pl-1.5 pr-3 shadow-xs sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-gradient-to-br from-navy-600 via-navy-800 to-navy-950 text-[12px] font-black tracking-wide text-white shadow-inner-line">
                {user ? initialsOf(user.name) : "CL"}
              </span>
              <div className="leading-tight">
                <div className="max-w-[150px] truncate text-[12.5px] font-extrabold text-navy-900">
                  {user?.name ?? "—"}
                </div>
                <div className="max-w-[180px] truncate text-[10.5px] font-semibold text-slate-400">
                  {user?.email}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-secondary btn-sm !px-2.5"
              onClick={() => void logout()}
              title="로그아웃"
            >
              <LogOut size={15.5} strokeWidth={2.3} />
              <span className="hidden md:inline">로그아웃</span>
            </button>
          </div>
        </header>

        <main className="print-root mx-auto w-full max-w-[1520px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>

        <footer className="no-print border-t border-slate-200/70 bg-white/70 px-6 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-2 text-[10.5px] font-semibold text-slate-400">
            <p>
              <span className="font-black text-slate-500">CertLab Security Console</span> · 구독형
              vCISO 기반 ISMS-P · ISO/IEC 27001 통합 인증 관리
            </p>
            <p className="flex items-center gap-1.5">
              <Lock size={11} />
              로컬 Docker 격리 · DB/Backend 내부 네트워크 · 모든 접근은 감사 로그에 기록
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
