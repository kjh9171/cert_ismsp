import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Download,
  Settings2,
  Trash2,
  Search,
  CalendarRange,
  Loader2,
  Check,
  GanttChartSquare,
} from "lucide-react";
import { api, apiUrl, getErrorMessage } from "../lib/api";
import type { WbsParams, WbsTask, WbsStatus } from "../types";
import { WBS_STATUS_LABEL, WBS_STATUS_STYLE, WBS_BAR_COLOR, formatDate } from "../lib/format";
import { useToast } from "../components/Toast";
import { Modal, ConfirmDialog } from "../components/Modal";
import { EmptyState, ErrorState, PageTitle, Skeleton } from "../components/ui";
import { useAuth } from "../auth";

const PHASE_OPTIONS = [
  "1단계. 사전 진단 및 착수",
  "2단계. 현황 분석 및 갭 진단",
  "3단계. 보호대책 수립 및 secuPrivacy 연계",
  "4단계. 증적 검증 및 모의 심사",
  "5단계. 본심사 대응 및 사후 상시 운영",
];

const STATUS_OPTIONS: WbsStatus[] = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"];

const LEFT_W = 720;
const WEEK_W = 40;

function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function currentWeekOf(params: WbsParams): number | null {
  const start = new Date(params.projectStartDate + "T00:00:00Z").getTime();
  const now = Date.now();
  const diffDays = Math.floor((now - start) / 86_400_000);
  const week = Math.floor(diffDays / 7) + 1;
  if (week < 1 || week > params.targetWeeks) return null;
  return week;
}

/* ---------------- 인라인 숫자 입력 ---------------- */
function NumberField({
  value,
  min,
  max,
  onCommit,
  disabled,
  ariaLabel,
}: {
  value: number;
  min: number;
  max: number;
  onCommit: (n: number) => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const commit = () => {
    const parsed = Number.parseInt(draft, 10);
    const next = Number.isNaN(parsed) ? value : Math.max(min, Math.min(max, parsed));
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };

  return (
    <input
      type="number"
      aria-label={ariaLabel}
      className="input px-1 py-1 text-center text-[11.5px] font-bold"
      value={draft}
      min={min}
      max={max}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") {
          setDraft(String(value));
          (e.target as HTMLInputElement).blur();
        }
      }}
    />
  );
}

/* ---------------- 인라인 진행률 슬라이더(디바운스) ---------------- */
function ProgressField({
  value,
  onCommit,
  disabled,
}: {
  value: number;
  onCommit: (n: number) => void;
  disabled?: boolean;
}) {
  const [v, setV] = useState(value);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => setV(value), [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="range"
        min={0}
        max={100}
        value={v}
        disabled={disabled}
        aria-label="진행률"
        className="h-1.5 w-full cursor-pointer accent-brand-600 disabled:cursor-not-allowed"
        onChange={(e) => {
          const n = Number(e.target.value);
          setV(n);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => onCommit(n), 350);
        }}
      />
      <span className="w-9 shrink-0 text-right text-[11px] font-black text-navy-800">{v}%</span>
    </div>
  );
}

/* ---------------- 파라미터 모달 ---------------- */
function ParamsModal({
  open,
  onClose,
  params,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  params: WbsParams | null;
  onSaved: (p: WbsParams) => void;
}) {
  const toast = useToast();
  const [startDate, setStartDate] = useState("");
  const [targetWeeks, setTargetWeeks] = useState(16);
  const [retainerMonths, setRetainerMonths] = useState(3);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && params) {
      setStartDate(params.projectStartDate);
      setTargetWeeks(params.targetWeeks);
      setRetainerMonths(params.retainerMonths);
    }
  }, [open, params]);

  async function save() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      toast.error("시작일은 YYYY-MM-DD 형식이어야 합니다.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.patch<{ params: WbsParams }>("/wbs/params", {
        projectStartDate: startDate,
        targetWeeks,
        retainerMonths,
      });
      toast.success("프로젝트 파라미터가 저장되고 일정이 재계산되었습니다.");
      onSaved(data.params);
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="프로젝트 파라미터 설정"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            취소
          </button>
          <button type="button" className="btn-primary" onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            저장 및 일정 재계산
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="p-start">프로젝트 시작일</label>
          <input id="p-start" type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="p-weeks">목표 기간(주)</label>
          <input id="p-weeks" type="number" min={4} max={52} className="input" value={targetWeeks} onChange={(e) => setTargetWeeks(Number(e.target.value))} />
        </div>
        <div>
          <label className="label" htmlFor="p-retainer">vCISO 리테이너(개월)</label>
          <input id="p-retainer" type="number" min={1} max={36} className="input" value={retainerMonths} onChange={(e) => setRetainerMonths(Number(e.target.value))} />
        </div>
      </div>
      <div className="mt-4 rounded-lg bg-navy-50 px-3.5 py-3 text-[12px] leading-relaxed text-navy-800">
        시작일·주차·기간을 변경하면 모든 작업의 종료 주차, 시작/종료일, 간트 막대 위치가 자동으로
        다시 계산됩니다. 목표 종료일:{" "}
        <b>{startDate ? addDaysISO(startDate, targetWeeks * 7 - 1) : "—"}</b> (시작일 + {targetWeeks}주)
      </div>
    </Modal>
  );
}

/* ---------------- 작업 추가 모달 ---------------- */
interface CreateDraft {
  code: string;
  phase: string;
  title: string;
  deliverable: string;
  owner: string;
  startWeek: number;
  durationWeeks: number;
  status: WbsStatus;
  progress: number;
}

function TaskCreateModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (t: WbsTask) => void;
}) {
  const toast = useToast();
  const [draft, setDraft] = useState<CreateDraft>({
    code: "",
    phase: PHASE_OPTIONS[0],
    title: "",
    deliverable: "",
    owner: "",
    startWeek: 1,
    durationWeeks: 1,
    status: "NOT_STARTED",
    progress: 0,
  });
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft({
        code: "",
        phase: PHASE_OPTIONS[0],
        title: "",
        deliverable: "",
        owner: "",
        startWeek: 1,
        durationWeeks: 1,
        status: "NOT_STARTED",
        progress: 0,
      });
      setFieldError(null);
    }
  }, [open]);

  const set = <K extends keyof CreateDraft>(key: K, value: CreateDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  async function save() {
    if (!/^\d+\.\d+$/.test(draft.code.trim())) {
      setFieldError("작업 코드는 예: 1.4, 3.6 형식(숫자.숫자)이어야 합니다.");
      return;
    }
    if (!draft.title.trim()) {
      setFieldError("세부 작업명을 입력해 주세요.");
      return;
    }
    setFieldError(null);
    setSaving(true);
    try {
      const { data } = await api.post<{ task: WbsTask }>("/wbs", draft);
      toast.success(`작업 ${data.task.code}이(가) 추가되었습니다.`);
      onCreated(data.task);
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="WBS 작업 추가"
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>취소</button>
          <button type="button" className="btn-primary" onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            추가
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label className="label" htmlFor="t-code">코드 *</label>
          <input id="t-code" className="input" placeholder="예: 1.4" value={draft.code} onChange={(e) => set("code", e.target.value)} />
        </div>
        <div className="sm:col-span-3">
          <label className="label" htmlFor="t-phase">단계 *</label>
          <select id="t-phase" className="input" value={draft.phase} onChange={(e) => set("phase", e.target.value)}>
            {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="sm:col-span-4">
          <label className="label" htmlFor="t-title">세부 작업명 *</label>
          <input id="t-title" className="input" placeholder="예: 개인정보 영향평가(PIA) 수행" value={draft.title} onChange={(e) => set("title", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="t-deliverable">주요 산출물</label>
          <input id="t-deliverable" className="input" placeholder="예: PIA 보고서" value={draft.deliverable} onChange={(e) => set("deliverable", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="t-owner">담당</label>
          <input id="t-owner" className="input" placeholder="예: vCISO / 보안담당자" value={draft.owner} onChange={(e) => set("owner", e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="t-start">시작 주차</label>
          <input id="t-start" type="number" min={1} max={52} className="input" value={draft.startWeek} onChange={(e) => set("startWeek", Number(e.target.value))} />
        </div>
        <div>
          <label className="label" htmlFor="t-dur">기간(주)</label>
          <input id="t-dur" type="number" min={1} max={52} className="input" value={draft.durationWeeks} onChange={(e) => set("durationWeeks", Number(e.target.value))} />
        </div>
        <div>
          <label className="label" htmlFor="t-status">상태</label>
          <select id="t-status" className="input" value={draft.status} onChange={(e) => set("status", e.target.value as WbsStatus)}>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{WBS_STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="t-prog">진행률(%)</label>
          <input id="t-prog" type="number" min={0} max={100} className="input" value={draft.progress} onChange={(e) => set("progress", Number(e.target.value))} />
        </div>
      </div>
      {fieldError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{fieldError}</p>}
    </Modal>
  );
}

/* ---------------- 작업 행 ---------------- */
function TaskRow({
  task,
  params,
  canWrite,
  onPatch,
  onDelete,
}: {
  task: WbsTask;
  params: WbsParams;
  canWrite: boolean;
  onPatch: (id: string, patch: Partial<WbsTask>) => Promise<boolean>;
  onDelete: (t: WbsTask) => void;
}) {
  const [saving, setSaving] = useState(false);

  async function patch(p: Partial<WbsTask>) {
    setSaving(true);
    const ok = await onPatch(task.id, p);
    setSaving(false);
    return ok;
  }

  const barLeft = (task.startWeek - 1) * WEEK_W + 2;
  const barWidth = Math.max(14, task.durationWeeks * WEEK_W - 4);

  return (
    <div className="flex border-b border-slate-100 transition hover:bg-brand-50/30">
      {/* 좌측 편집 영역 */}
      <div
        className="grid shrink-0 items-center gap-2 px-3 py-2"
        style={{ width: LEFT_W, gridTemplateColumns: "46px minmax(150px,1fr) 54px 54px 102px 120px 44px" }}
      >
        <span className="text-[12px] font-black text-brand-700">{task.code}</span>

        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-extrabold leading-tight text-ink" title={task.title}>
            {task.title}
          </p>
          <p className="mt-0.5 truncate text-[10.5px] font-medium text-slate-400" title={task.deliverable}>
            {task.owner ? `${task.owner} · ` : ""}
            {task.deliverable || "산출물 미지정"}
          </p>
        </div>

        <NumberField ariaLabel="시작 주차" value={task.startWeek} min={1} max={params.targetWeeks} disabled={!canWrite || saving} onCommit={(n) => void patch({ startWeek: n })} />
        <NumberField ariaLabel="기간(주)" value={task.durationWeeks} min={1} max={params.targetWeeks} disabled={!canWrite || saving} onCommit={(n) => void patch({ durationWeeks: n })} />

        <select
          aria-label="상태"
          className="input px-1.5 py-1 text-[11px] font-bold"
          value={task.status}
          disabled={!canWrite || saving}
          onChange={(e) => void patch({ status: e.target.value as WbsStatus })}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{WBS_STATUS_LABEL[s]}</option>
          ))}
        </select>

        <ProgressField value={task.progress} disabled={!canWrite || saving} onCommit={(n) => void patch({ progress: n })} />

        <div className="flex items-center justify-center gap-0.5">
          {saving ? (
            <Loader2 size={15} className="animate-spin text-brand-600" />
          ) : (
            <button
              type="button"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
              title="작업 삭제"
              disabled={!canWrite}
              onClick={() => onDelete(task)}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* 간트 영역 */}
      <div className="relative shrink-0" style={{ width: params.targetWeeks * WEEK_W, height: 52 }}>
        {Array.from({ length: params.targetWeeks }).map((_, i) => (
          <div key={i} className="absolute inset-y-0 border-l border-slate-100" style={{ left: i * WEEK_W, width: WEEK_W }} />
        ))}
        <div
          className="gantt-bar absolute flex h-[20px] cursor-default items-center overflow-hidden rounded-[6px] px-1.5 text-[10px] font-bold text-white"
          style={{
            left: barLeft,
            width: barWidth,
            top: "50%",
            transform: "translateY(-50%)",
            background: `linear-gradient(180deg, ${WBS_BAR_COLOR[task.status]} 0%, ${WBS_BAR_COLOR[task.status]} 55%, rgba(0,0,0,0.18) 130%), ${WBS_BAR_COLOR[task.status]}`,
            boxShadow: "0 2px 6px -1px rgba(10,19,38,0.35), inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -2px 0 rgba(0,0,0,0.12)",
          }}
          title={`${task.code} ${task.title}\n${task.startDate} ~ ${task.endDate} (${task.endWeek}주차 종료)\n상태: ${WBS_STATUS_LABEL[task.status]} · ${task.progress}%`}
        >
          <span className="truncate">
            {barWidth > 70 ? `${task.code} ${task.title}` : task.code}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 메인 페이지 ---------------- */
export default function WbsPage() {
  const toast = useToast();
  const { user } = useAuth();
  const canWrite = user?.role !== "AUDITOR";

  const [params, setParams] = useState<WbsParams | null>(null);
  const [tasks, setTasks] = useState<WbsTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | WbsStatus>("ALL");

  const [paramsOpen, setParamsOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WbsTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ params: WbsParams; tasks: WbsTask[] }>("/wbs");
      setParams(data.params);
      setTasks(data.tasks);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const phases = useMemo(() => {
    const seen: string[] = [];
    tasks.forEach((t) => {
      if (!seen.includes(t.phase)) seen.push(t.phase);
    });
    return seen;
  }, [tasks]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return tasks.filter((t) => {
      if (phaseFilter !== "ALL" && t.phase !== phaseFilter) return false;
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (term) {
        const hay = `${t.code} ${t.title} ${t.deliverable} ${t.owner}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [tasks, q, phaseFilter, statusFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, WbsTask[]>();
    filtered.forEach((t) => {
      if (!map.has(t.phase)) map.set(t.phase, []);
      map.get(t.phase)!.push(t);
    });
    return [...map.entries()].map(([phase, list]) => ({ phase, list }));
  }, [filtered]);

  const patchTask = useCallback(
    async (id: string, patch: Partial<WbsTask>): Promise<boolean> => {
      // 낙관적 업데이트
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      try {
        const { data } = await api.patch<{ task: WbsTask }>(`/wbs/${id}`, patch);
        setTasks((prev) => prev.map((t) => (t.id === id ? data.task : t)));
        return true;
      } catch (e) {
        toast.error(getErrorMessage(e, "저장에 실패했습니다. 입력값을 확인해 주세요."));
        void load();
        return false;
      }
    },
    [toast, load],
  );

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/wbs/${deleteTarget.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      toast.success(`작업 ${deleteTarget.code}이(가) 삭제되었습니다.`);
      setDeleteTarget(null);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setDeleting(false);
    }
  }

  function exportCsv() {
    const a = document.createElement("a");
    a.href = apiUrl("/wbs/export/csv");
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.info("WBS CSV 내보내기를 시작합니다.");
  }

  const currentWeek = params ? currentWeekOf(params) : null;
  const projectEnd = params ? addDaysISO(params.projectStartDate, params.targetWeeks * 7 - 1) : "";

  return (
    <div>
      <PageTitle
        title="16주 표준 WBS · 동적 간트 차트"
        description="시작일·주차·기간·상태·진행률을 인라인으로 수정하면 일정과 간트 막대가 자동 재계산됩니다."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => setParamsOpen(true)} disabled={!canWrite}>
              <Settings2 size={16} />
              <span className="hidden sm:inline">파라미터</span>
            </button>
            <button type="button" className="btn-secondary" onClick={exportCsv}>
              <Download size={16} />
              CSV
            </button>
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)} disabled={!canWrite}>
              <Plus size={16} />
              작업 추가
            </button>
          </>
        }
      />

      {/* 파라미터 요약 */}
      {params && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "프로젝트 시작일", value: formatDate(params.projectStartDate) },
            { label: `목표 종료일 (${params.targetWeeks}주)`, value: formatDate(projectEnd) },
            { label: "목표 기간", value: `${params.targetWeeks}주` },
            { label: "vCISO 리테이너", value: `${params.retainerMonths}개월` },
          ].map((c) => (
            <div key={c.label} className="card px-4 py-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400">{c.label}</p>
              <p className="mt-1 text-[15px] font-black text-navy-900">{c.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* 필터 바 */}
      <div className="card mb-4 flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="코드·작업명·산출물·담당 검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="input w-auto" value={phaseFilter} onChange={(e) => setPhaseFilter(e.target.value)} aria-label="단계 필터">
          <option value="ALL">전체 단계</option>
          {phases.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "ALL" | WbsStatus)} aria-label="상태 필터">
          <option value="ALL">전체 상태</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{WBS_STATUS_LABEL[s]}</option>)}
        </select>
        <span className="ml-auto text-[11.5px] font-bold text-slate-400">
          {filtered.length} / {tasks.length}개 작업
        </span>
      </div>

      {/* 보드 */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title="WBS 작업이 없습니다"
            description="작업 추가 버튼으로 16주 WBS를 구성하거나, 시드가 정상 실행되었는지 확인하세요."
            action={<button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}><Plus size={16} /> 작업 추가</button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="필터 조건에 맞는 작업이 없습니다"
            description="검색어 또는 단계/상태 필터를 변경해 보세요."
            action={
              <button type="button" className="btn-secondary" onClick={() => { setQ(""); setPhaseFilter("ALL"); setStatusFilter("ALL"); }}>
                필터 초기화
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <div style={{ minWidth: LEFT_W + (params?.targetWeeks ?? 16) * WEEK_W }}>
              {/* 주차 헤더 */}
              <div className="flex border-b-2 border-slate-200 bg-slate-50">
                <div
                  className="grid shrink-0 items-center gap-2 px-3 py-2 text-[10.5px] font-black uppercase tracking-wide text-slate-500"
                  style={{ width: LEFT_W, gridTemplateColumns: "46px minmax(150px,1fr) 54px 54px 102px 120px 44px" }}
                >
                  <span>ID</span>
                  <span>작업 / 산출물</span>
                  <span className="text-center">시작</span>
                  <span className="text-center">기간</span>
                  <span className="text-center">상태</span>
                  <span className="text-center">진행률</span>
                  <span />
                </div>
                <div className="relative shrink-0" style={{ width: (params?.targetWeeks ?? 16) * WEEK_W }}>
                  <div className="flex">
                    {Array.from({ length: params?.targetWeeks ?? 16 }).map((_, i) => (
                      <div
                        key={i}
                        className={`flex h-8 shrink-0 items-center justify-center border-l border-slate-200 text-[10px] font-black ${
                          currentWeek === i + 1 ? "bg-brand-600 text-white" : "text-slate-500"
                        }`}
                        style={{ width: WEEK_W }}
                      >
                        W{i + 1}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 단계 그룹 */}
              {groups.map((g) => (
                <div key={g.phase}>
                  <div
                    className="flex items-center gap-2 border-b border-slate-200 bg-navy-50/70 px-3 py-1.5"
                    style={{ minWidth: LEFT_W + (params?.targetWeeks ?? 16) * WEEK_W }}
                  >
                    <GanttChartSquare size={14} className="text-navy-800" />
                    <span className="text-[11.5px] font-black text-navy-800">{g.phase}</span>
                    <span className="chip bg-white text-slate-500 ring-1 ring-slate-200">{g.list.length}개</span>
                  </div>
                  {g.list.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      params={params!}
                      canWrite={canWrite}
                      onPatch={patchTask}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 범례 */}
      <div className="mt-3 flex flex-wrap items-center gap-3 px-1 text-[11px] font-bold text-slate-500">
        {STATUS_OPTIONS.map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm" style={{ background: WBS_BAR_COLOR[s] }} />
            {WBS_STATUS_LABEL[s]}
          </span>
        ))}
        <span className="ml-auto hidden items-center gap-1 text-slate-400 sm:inline-flex">
          <CalendarRange size={13} />
          막대 위치는 시작 주차·기간 기준으로 자동 계산됩니다.
        </span>
      </div>

      <ParamsModal open={paramsOpen} onClose={() => setParamsOpen(false)} params={params} onSaved={setParams} />
      <TaskCreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(t) => setTasks((p) => [...p, t])} />

      <ConfirmDialog
        open={!!deleteTarget}
        title="WBS 작업 삭제"
        message={
          <>
            <b>{deleteTarget?.code}</b> · {deleteTarget?.title} 작업을 삭제할까요?
            <br />
            삭제된 작업은 감사 로그에 기록되며 복구할 수 없습니다.
          </>
        }
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
