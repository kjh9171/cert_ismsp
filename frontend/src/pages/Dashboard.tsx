import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarRange,
  ShieldCheck,
  ClipboardList,
  FolderOpen,
  ArrowRight,
  History,
  AlertTriangle,
  CheckCircle2,
  Circle,
  PauseCircle,
  Loader2,
  FileWarning,
} from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import type { DashboardSummary } from "../types";
import {
  auditActionLabel,
  formatDateTime,
  DOC_CATEGORY_LABEL,
  daysUntil,
} from "../lib/format";
import { Card, CardHeader, ErrorState, ProgressBar, Skeleton } from "../components/ui";

type Tone = "brand" | "emerald" | "amber" | "violet" | "navy" | "red";

const TONE_TILE: Record<Tone, string> = {
  brand:
    "bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 text-white shadow-[0_10px_20px_-8px_rgba(37,99,235,0.75)]",
  emerald:
    "bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-[0_10px_20px_-8px_rgba(5,150,105,0.75)]",
  amber:
    "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-[0_10px_20px_-8px_rgba(217,119,6,0.75)]",
  violet:
    "bg-gradient-to-br from-violet-400 to-violet-600 text-white shadow-[0_10px_20px_-8px_rgba(124,58,237,0.75)]",
  navy:
    "bg-gradient-to-br from-navy-500 via-navy-800 to-navy-950 text-white shadow-[0_10px_20px_-8px_rgba(27,42,74,0.8)]",
  red: "bg-gradient-to-br from-red-400 to-red-600 text-white shadow-[0_10px_20px_-8px_rgba(220,38,38,0.75)]",
};

const TONE_GLOW: Record<Tone, string> = {
  brand: "bg-brand-200/70",
  emerald: "bg-emerald-200/70",
  amber: "bg-amber-200/70",
  violet: "bg-violet-200/70",
  navy: "bg-navy-200/70",
  red: "bg-red-200/70",
};

function KpiCard({
  icon: Icon,
  label,
  value,
  unit,
  tone,
  children,
  to,
}: {
  icon: typeof CalendarRange;
  label: string;
  value: string | number;
  unit?: string;
  tone: Tone;
  children?: React.ReactNode;
  to?: string;
}) {
  const inner = (
    <Card className="group relative h-full overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-pop">
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full ${TONE_GLOW[tone]} opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-70`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11.5px] font-extrabold uppercase tracking-[0.05em] text-slate-500">
            {label}
          </p>
          <p className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-[34px] font-black leading-none tracking-[-0.035em] text-navy-950 tabular-nums">
              {value}
            </span>
            {unit && <span className="text-[13px] font-extrabold text-slate-400">{unit}</span>}
          </p>
        </div>
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] ring-1 ring-inset ring-white/40 ${TONE_TILE[tone]}`}
        >
          <Icon size={22} strokeWidth={2.1} />
        </span>
      </div>
      <div className="relative">{children}</div>
      {to && (
        <div className="relative mt-3.5 flex items-center gap-1 text-[11.5px] font-black text-brand-600 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100">
          자세히 보기 <ArrowRight size={13} strokeWidth={2.6} />
        </div>
      )}
    </Card>
  );
  if (to)
    return (
      <Link to={to} className="block h-full">
        {inner}
      </Link>
    );
  return inner;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="flex justify-between">
              <div className="w-full space-y-3">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-2 w-full" />
              </div>
              <Skeleton className="h-11 w-11 rounded-xl" />
            </div>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <Skeleton className="mb-5 h-5 w-48" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="mb-4 space-y-2">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-2.5 w-full" />
            </div>
          ))}
        </Card>
        <Card className="p-5">
          <Skeleton className="mb-5 h-5 w-40" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="mb-4 flex gap-3">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<DashboardSummary>("/dashboard/summary");
      setData(res.data);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) return <ErrorState message={error ?? "데이터가 없습니다."} onRetry={() => void load()} />;

  const { wbs, soa, checklist, documents, recentLogs } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight text-navy-900 sm:text-2xl">
            경영진 대시보드
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            ISMS-P 인증 프로젝트의 WBS · 통제항목 · 제출서류 · 문서함 현황을 한눈에 확인합니다.
          </p>
        </div>
        <button type="button" className="btn-secondary btn-sm" onClick={() => void load()}>
          <Loader2 size={14} className={loading ? "animate-spin" : ""} />
          새로고침
        </button>
      </div>

      {/* KPI 카드 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={CalendarRange} label="WBS 전체 진행률" value={wbs.avgProgress} unit="%" tone="brand" to="/wbs">
          <ProgressBar value={wbs.avgProgress} className="mt-3" />
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-slate-500">
            <span className="text-emerald-600">완료 {wbs.completed}</span>
            <span className="text-blue-600">진행 {wbs.inProgress}</span>
            <span className="text-slate-500">미착수 {wbs.notStarted}</span>
            {wbs.onHold > 0 && <span className="text-amber-600">보류 {wbs.onHold}</span>}
          </div>
        </KpiCard>

        <KpiCard icon={ShieldCheck} label="ISMS-P 통제항목 이행률" value={soa.implementationRate} unit="%" tone="emerald" to="/soa">
          <ProgressBar value={soa.implementationRate} tone="emerald" className="mt-3" />
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold">
            <span className="text-emerald-600">Y {soa.y}</span>
            <span className="text-red-600">N {soa.n}</span>
            <span className="text-slate-500">NA {soa.na}</span>
            <span className="ml-auto text-slate-400">총 {soa.total}개</span>
          </div>
        </KpiCard>

        <KpiCard icon={ClipboardList} label="필수 제출서류 준비율" value={checklist.requiredRate} unit="%" tone="violet" to="/application">
          <ProgressBar value={checklist.requiredRate} tone="amber" className="mt-3" />
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-slate-500">
            <span>
              필수 {checklist.requiredReady}/{checklist.requiredTotal}
            </span>
            <span>
              전체 {checklist.ready}/{checklist.total}
            </span>
            <span className="text-slate-400">선택 {checklist.optionalReady}/{checklist.optionalTotal}</span>
          </div>
        </KpiCard>

        <KpiCard
          icon={FolderOpen}
          label="보안 문서함"
          value={documents.total}
          unit="건"
          tone={documents.overdueCount > 0 ? "red" : "navy"}
          to="/documents"
        >
          <div className="mt-3 flex items-center gap-2 text-[11.5px] font-bold">
            {documents.expiringCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-amber-700">
                <FileWarning size={13} />
                검토 만료 예정 {documents.expiringCount}건
                {documents.overdueCount > 0 && ` (지남 ${documents.overdueCount})`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
                <CheckCircle2 size={13} />
                검토 일정 양호
              </span>
            )}
          </div>
          <div className="mt-2 text-[11px] font-bold text-slate-400">
            시행 {documents.active} · 초안 {documents.draft} · 보관 {documents.archived}
          </div>
        </KpiCard>
      </div>

      {/* 단계별 진행 + 감사 로그 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            icon={CalendarRange}
            title="16주 WBS 단계별 진행률"
            subtitle="5단계 16개 표준 작업 기준 · 진행률은 작업별 progress 평균"
            action={
              <Link to="/wbs" className="btn-secondary btn-sm">
                간트 차트 <ArrowRight size={14} />
              </Link>
            }
          />
          <div className="space-y-4 px-5 py-5">
            {wbs.phases.map((p) => (
              <div key={p.phase}>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-extrabold text-ink">{p.phase}</span>
                  <span className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                    <span className="text-emerald-600">{p.completed}완료</span>
                    <span className="text-blue-600">{p.inProgress}진행</span>
                    <span>{p.notStarted}미착수</span>
                    {p.onHold > 0 && <span className="text-amber-600">{p.onHold}보류</span>}
                    <span className="w-10 text-right text-[13px] font-black text-navy-800">
                      {p.avgProgress}%
                    </span>
                  </span>
                </div>
                <ProgressBar
                  value={p.avgProgress}
                  tone={p.avgProgress === 100 ? "emerald" : p.avgProgress > 0 ? "brand" : "navy"}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader icon={History} title="최근 감사 로그" subtitle="테넌트 내 최근 10건의 변경 이력" />
          <div className="max-h-[380px] flex-1 overflow-y-auto px-5 py-4">
            {recentLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">기록된 감사 로그가 없습니다.</div>
            ) : (
              <ol className="relative space-y-4 border-l-2 border-slate-100 pl-5">
                {recentLogs.map((log) => (
                  <li key={log.id} className="relative">
                    <span className="absolute -left-[27px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white ring-2 ring-slate-200">
                      {log.action.includes("DELETE") ? (
                        <AlertTriangle size={11} className="text-red-500" />
                      ) : log.action.includes("LOGIN") ? (
                        <CheckCircle2 size={11} className="text-emerald-500" />
                      ) : (
                        <Circle size={9} className="fill-brand-600 text-brand-600" />
                      )}
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-extrabold text-ink">
                        {auditActionLabel(log.action)}
                      </span>
                      <time className="shrink-0 text-[10.5px] font-semibold text-slate-400">
                        {formatDateTime(log.createdAt)}
                      </time>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {log.userName}
                      {log.targetType ? ` · ${log.targetType}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Card>
      </div>

      {/* SoA 영역 + 문서 검토 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            icon={ShieldCheck}
            title="ISMS-P 영역별 이행 현황"
            subtitle="관리체계 16 · 보호대책 64 · 개인정보 21"
            action={
              <Link to="/soa" className="btn-secondary btn-sm">
                운영명세서 <ArrowRight size={14} />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-3">
            {(
              [
                ["COMMON", "관리체계(공통)"],
                ["ISMS", "보호대책(ISMS)"],
                ["ISMS_P", "개인정보(ISMS-P)"],
              ] as const
            ).map(([key, label]) => {
              const s = soa.byScope[key];
              const rate = s.total ? Math.round((s.y / s.total) * 100) : 0;
              return (
                <div key={key} className="rounded-xl border border-slate-200 p-4">
                  <div className="text-[11.5px] font-black text-slate-500">{label}</div>
                  <div className="mt-1.5 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-navy-900">{rate}</span>
                    <span className="text-xs font-bold text-slate-400">%</span>
                    <span className="ml-auto text-[11px] font-bold text-slate-400">{s.total}항목</span>
                  </div>
                  <ProgressBar value={rate} tone={rate >= 70 ? "emerald" : rate >= 35 ? "brand" : "amber"} className="mt-2" />
                  <div className="mt-2 flex gap-2 text-[10.5px] font-bold">
                    <span className="text-emerald-600">Y {s.y}</span>
                    <span className="text-red-600">N {s.n}</span>
                    <span className="text-slate-500">NA {s.na}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="max-h-64 space-y-2.5 overflow-y-auto border-t border-slate-100 px-5 py-4">
            {soa.domains.map((d) => {
              const rate = d.total ? Math.round((d.y / d.total) * 100) : 0;
              return (
                <div key={d.domain} className="flex items-center gap-3">
                  <span className="w-44 shrink-0 truncate text-[11.5px] font-bold text-slate-600" title={d.domain}>
                    {d.domain}
                  </span>
                  <ProgressBar value={rate} tone={rate >= 70 ? "emerald" : "brand"} className="flex-1" />
                  <span className="w-20 shrink-0 text-right text-[10.5px] font-bold text-slate-400">
                    {d.y}/{d.total} · {rate}%
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            icon={FolderOpen}
            title="문서 검토 일정"
            subtitle="다음 검토일 기준 만료 임박 문서"
            action={
              <Link to="/documents" className="btn-secondary btn-sm">
                문서함 <ArrowRight size={14} />
              </Link>
            }
          />
          <div className="flex-1 space-y-2 px-4 py-4">
            {documents.recent.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <FolderOpen size={26} className="text-slate-300" />
                <p className="text-xs font-bold text-slate-500">업로드된 문서가 없습니다.</p>
                <Link to="/documents" className="btn-primary btn-sm mt-1">
                  첫 문서 업로드
                </Link>
              </div>
            ) : (
              documents.recent.map((d) => {
                const dd = daysUntil(d.nextReviewDate);
                const overdue = dd !== null && dd < 0;
                const soon = dd !== null && dd >= 0 && dd <= 30;
                return (
                  <Link
                    key={d.id}
                    to="/documents"
                    className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2.5 transition hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-[10px] font-black text-navy-800">
                      {DOC_CATEGORY_LABEL[d.category].slice(0, 2)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-extrabold text-ink">{d.title}</p>
                      <p className="text-[10.5px] font-semibold text-slate-400">
                        v{d.version} · 검토 {d.nextReviewDate ?? "미지정"}
                      </p>
                    </div>
                    {dd !== null && (overdue || soon) && (
                      <span
                        className={`chip shrink-0 ${
                          overdue ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {overdue ? `${Math.abs(dd)}일 지남` : `D-${dd}`}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
