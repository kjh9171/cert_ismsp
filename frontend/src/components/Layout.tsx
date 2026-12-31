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
} from "lucide-react";
import { useAuth } from "../auth";
import { ROLE_LABEL } from "../lib/format";

const NAV_ITEMS = [
  { to: "/", label: "대시보드", icon: LayoutDashboard, end: true },
  { to: "/wbs", label: "WBS 일정표", icon: CalendarRange, end: false },
  { to: "/application", label: "인증신청 · 체크리스트", icon: ClipboardList, end: false },
  { to: "/soa", label: "운영명세서 (SoA)", icon: BookOpen, end: false },
  { to: "/documents", label: "보안 문서함", icon: FolderOpen, end: false },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { tenant } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-lg shadow-brand-600/30">
          <ShieldCheck size={22} className="text-white" />
        </span>
        <div>
          <div className="text-[17px] font-black leading-none tracking-tight text-white">
            CertLab
          </div>
          <div className="mt-1 text-[10.5px] font-semibold leading-tight text-navy-100/80">
            vCISO · ISMS-P · ISO 27001
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-bold transition ${
                  isActive
                    ? "bg-brand-600 text-white shadow-md shadow-brand-900/40"
                    : "text-navy-100/75 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon size={18} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mx-3 mb-4 rounded-xl bg-white/5 p-3.5 ring-1 ring-white/10">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-navy-100">
          <Lock size={12} />
          테넌트 격리 활성
        </div>
        <div className="mt-1.5 truncate text-[11px] leading-relaxed text-navy-100/70">
          {tenant?.name ?? "기본 테넌트"}
          <br />
          모든 데이터는 tenant_id로 스코프됩니다.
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

  return (
    <div className="min-h-screen">
      {/* 데스크톱 사이드바 */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-800 lg:block">
        <SidebarContent />
      </aside>

      {/* 모바일 드로어 */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-[80] lg:hidden">
          <div
            className="absolute inset-0 bg-navy-900/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy-800 shadow-pop">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 z-10 rounded-lg p-1.5 text-navy-100 hover:bg-white/10"
              aria-label="메뉴 닫기"
            >
              <X size={20} />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="btn-ghost btn-sm lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="메뉴 열기"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 truncate text-sm font-extrabold text-navy-900">
              <Building2 size={16} className="shrink-0 text-brand-600" />
              <span className="truncate">{tenant?.name ?? user?.tenantName ?? "CertLab"}</span>
            </div>
            <div className="truncate text-[11px] font-medium text-slate-400">
              구독형 vCISO 기반 ISMS-P · ISO/IEC 27001 통합 인증 관리
            </div>
          </div>

          {user && (
            <span className="chip hidden bg-navy-50 text-navy-800 md:inline-flex">
              <ShieldCheck size={12} />
              {ROLE_LABEL[user.role]}
            </span>
          )}
          <div className="hidden text-right sm:block">
            <div className="max-w-[180px] truncate text-xs font-extrabold text-ink">
              {user?.name ?? "—"}
            </div>
            <div className="max-w-[200px] truncate text-[10.5px] text-slate-400">{user?.email}</div>
          </div>
          <button type="button" className="btn-secondary btn-sm" onClick={() => void logout()}>
            <LogOut size={15} />
            <span className="hidden sm:inline">로그아웃</span>
          </button>
        </header>

        <main className="print-root mx-auto w-full max-w-[1500px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <Outlet />
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-6 py-3.5 text-[11px] leading-relaxed text-slate-400">
          <span className="font-bold text-slate-500">CertLab</span> · vCISO 통합 인증 관리 플랫폼 ·
          DB/Backend는 내부 네트워크로 격리되고 웹 콘솔만 공개 경로로 제공됩니다.
        </footer>
      </div>
    </div>
  );
}
