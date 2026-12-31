import type { ReactNode } from "react";
import { Loader2, Inbox, RefreshCw, type LucideIcon } from "lucide-react";

export function Spinner({ size = 18, className = "" }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={`animate-spin text-brand-600 ${className}`} />;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon: Icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-50 to-navy-100 text-navy-800 ring-1 ring-inset ring-navy-900/5">
            <Icon size={17} strokeWidth={2.2} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-[15px] font-extrabold leading-tight tracking-[-0.015em] text-navy-900">
            {title}
          </h3>
          {subtitle && <p className="mt-1 text-[11.5px] font-medium leading-relaxed text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
      <span className="relative flex h-16 w-16 items-center justify-center rounded-[20px] bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-400 shadow-inner-line">
        <Icon size={30} strokeWidth={1.8} />
        <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-[3px] border-white bg-slate-300" />
      </span>
      <p className="mt-2 text-[14.5px] font-extrabold tracking-[-0.01em] text-navy-900">{title}</p>
      {description && (
        <p className="max-w-sm text-[12.5px] font-medium leading-relaxed text-slate-500">{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-gradient-to-br from-red-50 to-red-100/70 text-red-500 shadow-inner-line">
        <RefreshCw size={28} strokeWidth={2} />
      </span>
      <div>
        <p className="text-[14.5px] font-extrabold text-red-700">데이터를 불러오지 못했습니다</p>
        <p className="mx-auto mt-1.5 max-w-md text-[12.5px] font-medium leading-relaxed text-slate-500">{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn-secondary btn-sm mt-1" onClick={onRetry}>
          <RefreshCw size={14} />
          다시 시도
        </button>
      )}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "brand",
  className = "",
}: {
  value: number;
  tone?: "brand" | "emerald" | "amber" | "red" | "navy";
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const gradients: Record<string, string> = {
    brand: "linear-gradient(90deg,#3D76F5,#2563EB 60%,#1D4ED8)",
    emerald: "linear-gradient(90deg,#34D399,#059669)",
    amber: "linear-gradient(90deg,#FBBF24,#D97706)",
    red: "linear-gradient(90deg,#F87171,#DC2626)",
    navy: "linear-gradient(90deg,#334B7A,#1B2A4A)",
  };
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-200/80 ${className}`}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ width: `${v}%`, backgroundImage: gradients[tone], boxShadow: "0 0 0 1px rgba(255,255,255,0.15) inset" }}
      />
    </div>
  );
}

export function Badge({
  children,
  className = "bg-slate-100 text-slate-600",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`chip ${className}`}>{children}</span>;
}

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? "bg-gradient-to-r from-brand-500 to-brand-700 shadow-[inset_0_1px_2px_rgba(0,0,0,0.2)]"
          : "bg-slate-300 shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]"
      }`}
    >
      <span
        className={`inline-block h-[20px] w-[20px] transform rounded-full bg-white shadow-md transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          checked ? "translate-x-[23px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

export function PageTitle({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="relative pl-3.5">
        <span className="absolute left-0 top-1 h-[calc(100%-6px)] w-[4px] rounded-full bg-gradient-to-b from-brand-400 via-brand-600 to-navy-800" />
        {eyebrow && (
          <p className="mb-1 text-[10.5px] font-black uppercase tracking-[0.16em] text-brand-600">{eyebrow}</p>
        )}
        <h1 className="text-[22px] font-black leading-tight tracking-[-0.03em] text-navy-950 sm:text-[26px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-3xl text-[12.5px] font-medium leading-relaxed text-slate-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
