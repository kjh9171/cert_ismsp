import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Download,
  BookOpen,
  Pencil,
  Loader2,
  FileText,
  Link2,
  Archive,
} from "lucide-react";
import { api, apiUrl, getErrorMessage } from "../lib/api";
import type { SoaControl, OperatingStatus, CertScope } from "../types";
import {
  OPERATING_LABEL,
  OPERATING_STYLE,
  SCOPE_LABEL,
  SCOPE_STYLE,
} from "../lib/format";
import { useToast } from "../components/Toast";
import { Modal } from "../components/Modal";
import { EmptyState, ErrorState, PageTitle, Skeleton } from "../components/ui";
import { useAuth } from "../auth";

type StatusFilter = "ALL" | OperatingStatus;
type ScopeFilter = "ALL" | CertScope;

const STATUS_VALUES: OperatingStatus[] = ["Y", "N", "NA"];

/* ---------------- 상세 편집 모달 ---------------- */
function ControlEditModal({
  control,
  canWrite,
  onClose,
  onSaved,
}: {
  control: SoaControl | null;
  canWrite: boolean;
  onClose: () => void;
  onSaved: (c: SoaControl) => void;
}) {
  const toast = useToast();
  const [status, setStatus] = useState<OperatingStatus>("N");
  const [description, setDescription] = useState("");
  const [relatedDoc, setRelatedDoc] = useState("");
  const [evidenceRecord, setEvidenceRecord] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (control) {
      setStatus(control.operatingStatus);
      setDescription(control.description);
      setRelatedDoc(control.relatedDoc);
      setEvidenceRecord(control.evidenceRecord);
    }
  }, [control]);

  async function save() {
    if (!control) return;
    setSaving(true);
    try {
      const { data } = await api.patch<{ item: SoaControl }>(`/soa/${control.id}`, {
        operatingStatus: status,
        description,
        relatedDoc,
        evidenceRecord,
      });
      toast.success(`${control.controlCode} 항목이 저장되었습니다.`);
      onSaved(data.item);
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={!!control}
      onClose={onClose}
      size="lg"
      title={
        control ? (
          <span className="flex items-center gap-2">
            <span className="font-mono text-brand-700">{control.controlCode}</span>
            <span className="text-slate-700">{control.title}</span>
          </span>
        ) : (
          ""
        )
      }
      footer={
        canWrite ? (
          <>
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              취소
            </button>
            <button type="button" className="btn-primary" onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}
              저장
            </button>
          </>
        ) : (
          <button type="button" className="btn-secondary" onClick={onClose}>
            닫기
          </button>
        )
      }
    >
      {control && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className="chip bg-slate-100 text-slate-600">{control.domain}</span>
            <span className={`chip ${SCOPE_STYLE[control.certScope]}`}>{SCOPE_LABEL[control.certScope]}</span>
          </div>

          <div>
            <label className="label">운영 여부</label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_VALUES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={!canWrite}
                  onClick={() => setStatus(s)}
                  className={`rounded-lg border px-3 py-2 text-[13px] font-black transition disabled:opacity-60 ${
                    status === s
                      ? "border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-600/15"
                      : "border-slate-300 bg-white text-slate-500 hover:border-brand-400"
                  }`}
                >
                  {OPERATING_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="soa-desc">운영현황 (또는 미선택 사유)</label>
            <textarea
              id="soa-desc"
              rows={5}
              className="input"
              disabled={!canWrite}
              placeholder="현재 운영 중인 통제 활동, 절차, 미적용 사유 등을 구체적으로 기술"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="soa-doc">
              <Link2 size={12} className="mr-1 inline" />
              관련문서 (장·절·조)
            </label>
            <input
              id="soa-doc"
              className="input"
              disabled={!canWrite}
              placeholder="예: 정보보호정책서 제4장 4.2, 접근통제지침 3.1"
              value={relatedDoc}
              onChange={(e) => setRelatedDoc(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="soa-evid">
              <Archive size={12} className="mr-1 inline" />
              기록 (증적자료)
            </label>
            <textarea
              id="soa-evid"
              rows={3}
              className="input"
              disabled={!canWrite}
              placeholder="예: 접근권한 신청/회수 대장, 분기별 검토 회의록, 로그 추출물"
              value={evidenceRecord}
              onChange={(e) => setEvidenceRecord(e.target.value)}
            />
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ---------------- 메인 페이지 ---------------- */
export default function SoaPage() {
  const toast = useToast();
  const { user } = useAuth();
  const canWrite = user?.role !== "AUDITOR";

  const [items, setItems] = useState<SoaControl[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [domain, setDomain] = useState("ALL");
  const [scope, setScope] = useState<ScopeFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [editing, setEditing] = useState<SoaControl | null>(null);
  const [statusSavingId, setStatusSavingId] = useState<string | null>(null);

  // 검색 디바운스
  useEffect(() => {
    const t = window.setTimeout(() => setQ(qInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [qInput]);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    if (domain !== "ALL") p.set("domain", domain);
    if (scope !== "ALL") p.set("scope", scope);
    if (status !== "ALL") p.set("status", status);
    if (q) p.set("q", q);
    return p.toString();
  }, [domain, scope, status, q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ items: SoaControl[]; domains: string[] }>(`/soa?${queryString}`);
      setItems(data.items);
      setDomains(data.domains);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(control: SoaControl, next: OperatingStatus) {
    if (control.operatingStatus === next) return;
    setStatusSavingId(control.id);
    // 낙관적 업데이트
    setItems((prev) => prev.map((c) => (c.id === control.id ? { ...c, operatingStatus: next } : c)));
    try {
      const { data } = await api.patch<{ item: SoaControl }>(`/soa/${control.id}`, { operatingStatus: next });
      setItems((prev) => prev.map((c) => (c.id === control.id ? data.item : c)));
      toast.success(`${control.controlCode} → ${OPERATING_LABEL[next]} 저장`);
    } catch (e) {
      toast.error(getErrorMessage(e));
      void load();
    } finally {
      setStatusSavingId(null);
    }
  }

  function exportCsv() {
    const qs = queryString ? `?${queryString}` : "";
    const a = document.createElement("a");
    a.href = apiUrl(`/soa/export/csv${qs}`);
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.info("운영명세서 CSV 내보내기를 시작합니다.");
  }

  const counts = useMemo(() => {
    const c = { Y: 0, N: 0, NA: 0 };
    items.forEach((i) => {
      c[i.operatingStatus] += 1;
    });
    return c;
  }, [items]);

  return (
    <div>
      <PageTitle
        title="운영명세서 (SoA) · ISMS-P 101개 통제항목"
        description="관리체계 16 · 보호대책 64 · 개인정보 처리단계 21. 상태는 클릭 즉시 저장되고, 상세 내용은 편집 모달에서 관리합니다."
        actions={
          <button type="button" className="btn-secondary" onClick={exportCsv}>
            <Download size={16} />
            CSV 내보내기
          </button>
        }
      />

      {/* 필터 */}
      <div className="card mb-4 space-y-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="기준번호·통제항목·관련문서·증적 검색"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
            />
          </div>
          <select className="input w-auto max-w-[240px]" value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="영역 필터">
            <option value="ALL">전체 영역</option>
            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="input w-auto" value={scope} onChange={(e) => setScope(e.target.value as ScopeFilter)} aria-label="인증구분 필터">
            <option value="ALL">전체 인증구분</option>
            <option value="COMMON">공통(관리체계)</option>
            <option value="ISMS">ISMS(보호대책)</option>
            <option value="ISMS_P">ISMS-P(개인정보)</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            {(["ALL", "Y", "N", "NA"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-md px-3 py-1.5 text-[12px] font-black transition ${
                  status === s ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-ink"
                }`}
              >
                {s === "ALL" ? "전체" : OPERATING_LABEL[s]}
              </button>
            ))}
          </div>
          <span className="text-[11.5px] font-bold text-slate-400">
            {loading ? "조회 중…" : `${items.length}개 항목`}
            {!loading && status === "ALL" && (
              <>
                {" "}· <span className="text-emerald-600">Y {counts.Y}</span>{" "}
                <span className="text-red-600">N {counts.N}</span>{" "}
                <span className="text-slate-500">NA {counts.NA}</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* 테이블 */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="조건에 맞는 통제항목이 없습니다"
            description="필터 또는 검색어를 변경하거나 초기화해 보세요."
            action={
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setQInput(""); setQ(""); setDomain("ALL"); setScope("ALL"); setStatus("ALL"); }}
              >
                필터 초기화
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50">
                <tr className="border-b border-slate-200">
                  <th className="th w-24">기준번호</th>
                  <th className="th w-44">영역</th>
                  <th className="th min-w-[220px]">통제항목명</th>
                  <th className="th w-24">인증구분</th>
                  <th className="th w-44">운영여부</th>
                  <th className="th min-w-[200px]">운영현황 / 관련문서 / 증적</th>
                  <th className="th w-16 text-center">편집</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 align-top transition hover:bg-brand-50/30">
                    <td className="td">
                      <span className="font-mono text-[12px] font-black text-brand-700">{c.controlCode}</span>
                    </td>
                    <td className="td">
                      <span className="text-[11.5px] font-bold text-slate-500">{c.domain}</span>
                    </td>
                    <td className="td">
                      <button
                        type="button"
                        onClick={() => setEditing(c)}
                        className="text-left text-[13px] font-extrabold leading-snug text-ink transition hover:text-brand-700 hover:underline"
                      >
                        {c.title}
                      </button>
                    </td>
                    <td className="td">
                      <span className={`chip ${SCOPE_STYLE[c.certScope]}`}>{SCOPE_LABEL[c.certScope]}</span>
                    </td>
                    <td className="td">
                      <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                        {STATUS_VALUES.map((s) => (
                          <button
                            key={s}
                            type="button"
                            disabled={!canWrite || statusSavingId === c.id}
                            onClick={() => void changeStatus(c, s)}
                            className={`rounded-md px-2 py-1 text-[11px] font-black transition disabled:cursor-not-allowed ${
                              c.operatingStatus === s
                                ? OPERATING_STYLE[s] + " shadow-sm"
                                : "text-slate-400 hover:text-ink"
                            }`}
                            title={OPERATING_LABEL[s]}
                          >
                            {statusSavingId === c.id && c.operatingStatus !== s ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              s
                            )}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="td">
                      <div className="max-w-[360px] space-y-1">
                        {c.description ? (
                          <p className="line-clamp-2 text-[11.5px] leading-relaxed text-slate-600">{c.description}</p>
                        ) : (
                          <p className="text-[11px] italic text-slate-300">운영현황 미작성</p>
                        )}
                        {c.relatedDoc && (
                          <p className="truncate text-[10.5px] font-bold text-blue-700" title={c.relatedDoc}>
                            <Link2 size={11} className="mr-0.5 inline" />
                            {c.relatedDoc}
                          </p>
                        )}
                        {c.evidenceRecord && (
                          <p className="truncate text-[10.5px] font-semibold text-slate-400" title={c.evidenceRecord}>
                            <Archive size={11} className="mr-0.5 inline" />
                            {c.evidenceRecord}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="td text-center">
                      <button
                        type="button"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                        title="상세 편집"
                        onClick={() => setEditing(c)}
                      >
                        <Pencil size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ControlEditModal
        control={editing}
        canWrite={canWrite}
        onClose={() => setEditing(null)}
        onSaved={(updated) => setItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))}
      />
    </div>
  );
}
