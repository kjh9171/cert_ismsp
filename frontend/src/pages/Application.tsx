import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  ListChecks,
  Printer,
  Save,
  Loader2,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Paperclip,
  FolderOpen,
  Scale,
  Copy,
} from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import type {
  CertApplication,
  CertMode,
  ChecklistItem,
  DocumentItem,
  AuditType,
} from "../types";
import { useToast } from "../components/Toast";
import { Card, CardHeader, ErrorState, ProgressBar, Skeleton, Toggle } from "../components/ui";
import { useAuth } from "../auth";

const AUDIT_TYPE_LABEL: Record<AuditType, string> = {
  INITIAL: "신규 인증 심사",
  SURVEILLANCE: "사후 심사",
  RENEWAL: "갱신 심사",
};

const EXEMPTION_SUFFIX =
  "(정보통신망법 제47조의7 제1항에 따른 완화 적용)";

type FormState = CertApplication & { certMode: CertMode };

/* ====================== 붙임1 미리보기(인쇄 영역) ====================== */
function ApplicationPreview({ form }: { form: FormState }) {
  const scopeText = form.isSpecialExemption
    ? form.scopeName
      ? `${form.scopeName.replace(/\s*$/, "")} ${EXEMPTION_SUFFIX}`
      : EXEMPTION_SUFFIX
    : form.scopeName || "—";

  const today = new Date();
  const dateStr = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;

  return (
    <div className="doc-sheet print-area mx-auto w-full max-w-[720px] rounded-[4px] bg-white p-8 text-[12px] leading-relaxed text-black shadow-soft ring-1 ring-slate-200/80 sm:p-11">
      <div className="text-center">
        <p className="text-[11px] font-bold text-slate-500">[붙임1]</p>
        <h2 className="mt-1 text-[22px] font-black tracking-tight text-black">
          정보보호 및 개인정보보호 관리체계
          <br />
          인증 신청서
        </h2>
        <p className="mt-2 text-[11px] text-slate-500">
          「정보보호 및 개인정보보호 관리체계 인증 등에 관한 고시」 제23조 관련
        </p>
      </div>

      <table className="mt-6 w-full border-collapse border border-black/70">
        <tbody>
          <tr>
            <th className="w-[18%] border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">업체명</th>
            <td className="w-[32%] border border-black/60 px-2 py-2 font-bold">{form.companyName || "—"}</td>
            <th className="w-[18%] border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">사업자등록번호</th>
            <td className="w-[32%] border border-black/60 px-2 py-2">{form.bizNo || "—"}</td>
          </tr>
          <tr>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">대표자</th>
            <td className="border border-black/60 px-2 py-2">{form.ceoName || "—"}</td>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">전화번호</th>
            <td className="border border-black/60 px-2 py-2">{form.phone || "—"}</td>
          </tr>
          <tr>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">주소</th>
            <td colSpan={3} className="border border-black/60 px-2 py-2">{form.address || "—"}</td>
          </tr>
          <tr>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">이메일</th>
            <td className="border border-black/60 px-2 py-2">{form.email || "—"}</td>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">심사구분</th>
            <td className="border border-black/60 px-2 py-2">{AUDIT_TYPE_LABEL[form.auditType]}</td>
          </tr>
          <tr>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">인증모드</th>
            <td className="border border-black/60 px-2 py-2">
              {form.certMode === "SINGLE" ? "단일인증" : "다수인증"}
              {form.certMode === "MULTI" && ` (인증서 ${form.certCount}건)`}
            </td>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 text-left font-black">특례 적용</th>
            <td className="border border-black/60 px-2 py-2">{form.isSpecialExemption ? "적용" : "미적용"}</td>
          </tr>
          <tr>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 align-top text-left font-black">인증범위</th>
            <td colSpan={3} className="border border-black/60 px-2 py-2 align-top">
              <p className="whitespace-pre-wrap font-semibold">{scopeText}</p>
            </td>
          </tr>
          <tr>
            <th className="border border-black/60 bg-slate-100 px-2 py-2 align-top text-left font-black">
              범위 내 개인정보 수
            </th>
            <td colSpan={3} className="border border-black/60 px-2 py-2">{form.personalInfoCount || "—"}</td>
          </tr>
          {form.certMode === "MULTI" && (
            <tr>
              <th className="border border-black/60 bg-slate-100 px-2 py-2 align-top text-left font-black">
                다수인증<br />현황
              </th>
              <td colSpan={3} className="border border-black/60 px-2 py-2">
                인원: 전체 {form.totalStaff}명 / 중복 {form.dupStaff}명 · 시스템: 전체 {form.totalSystems}개 / 중복 {form.dupSystems}개
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <p className="mt-6 text-[12px] leading-relaxed">
        위와 같이 「정보보호 및 개인정보보호 관리체계 인증 등에 관한 고시」에 따라 인증을 신청합니다.
      </p>
      <p className="mt-8 text-right text-[13px] font-bold">{dateStr}</p>
      <div className="mt-6 flex justify-end">
        <div className="w-56 border-b border-black/70 pb-1 text-center text-[12px]">
          신청인(대표자) {form.ceoName ? `: ${form.ceoName}` : ""} (인)
        </div>
      </div>
    </div>
  );
}

/* ====================== 신청서 폼 탭 ====================== */
function ApplicationFormTab({
  initial,
  onSaved,
}: {
  initial: FormState;
  onSaved: (app: CertApplication, certMode: CertMode, exemption: boolean) => void;
}) {
  const toast = useToast();
  const { user } = useAuth();
  const canWrite = user?.role !== "AUDITOR";
  const [form, setForm] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm(initial), [initial]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const staffPerCert = form.certCount > 0 ? form.dupStaff / form.certCount : 0;
  const systemsPerCert = form.certCount > 0 ? form.dupSystems / form.certCount : 0;
  const staffRatio = form.totalStaff > 0 ? Math.round((form.dupStaff / form.totalStaff) * 100) : 0;
  const systemsRatio = form.totalSystems > 0 ? Math.round((form.dupSystems / form.totalSystems) * 100) : 0;

  async function save() {
    if (form.dupStaff > form.totalStaff || form.dupSystems > form.totalSystems) {
      toast.error("중복 수는 전체 수보다 클 수 없습니다.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put<{ application: CertApplication; tenant: { certMode: CertMode; isSpecialExemption: boolean } }>(
        "/application",
        form,
      );
      toast.success("인증신청서 정보가 저장되었습니다.");
      onSaved(data.application, data.tenant.certMode, data.tenant.isSpecialExemption);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_480px] print:block">
      {/* 입력 폼 */}
      <div className="space-y-5 print:hidden">
        {/* 인증 모드 / 특례 */}
        <Card className="p-5">
          <CardHeader icon={Scale} title="인증 모드 및 인증특례" subtitle="다수인증 분할 계산과 신청서 문구 자동 반영" />
          <div className="space-y-4 px-1 pt-4">
            <div>
              <span className="label">인증 모드</span>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                {(["SINGLE", "MULTI"] as CertMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={!canWrite}
                    onClick={() => set("certMode", m)}
                    className={`rounded-lg py-2 text-[13px] font-black transition disabled:opacity-50 ${
                      form.certMode === m ? "bg-white text-brand-700 shadow" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    {m === "SINGLE" ? "단일인증" : "다수인증"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 px-4 py-3">
              <div>
                <p className="text-[13px] font-extrabold text-ink">인증특례 적용 (정보통신망법 제47조의7)</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
                  완화 적용 선택 시 붙임1 인증범위명에 특례 문구가 자동 삽입됩니다.
                </p>
              </div>
              <Toggle checked={form.isSpecialExemption} onChange={(v) => set("isSpecialExemption", v)} disabled={!canWrite} label="인증특례" />
            </div>

            {form.certMode === "MULTI" && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                <div className="mb-3 flex items-center gap-2 text-[13px] font-black text-blue-800">
                  <Copy size={15} />
                  중복 인원 · 중복 시스템 분할 계산기
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label">인증서 수</label>
                    <input type="number" min={1} className="input" value={form.certCount} disabled={!canWrite}
                      onChange={(e) => set("certCount", Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="label">전체 인원</label>
                    <input type="number" min={0} className="input" value={form.totalStaff} disabled={!canWrite}
                      onChange={(e) => set("totalStaff", Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="label">중복 인원(동일 법인)</label>
                    <input type="number" min={0} className="input" value={form.dupStaff} disabled={!canWrite}
                      onChange={(e) => set("dupStaff", Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="label">전체 시스템</label>
                    <input type="number" min={0} className="input" value={form.totalSystems} disabled={!canWrite}
                      onChange={(e) => set("totalSystems", Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="label">중복 시스템</label>
                    <input type="number" min={0} className="input" value={form.dupSystems} disabled={!canWrite}
                      onChange={(e) => set("dupSystems", Number(e.target.value))} />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px] sm:grid-cols-4">
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-blue-100">
                    <div className="font-bold text-slate-400">인증서당 중복 인원</div>
                    <div className="text-[15px] font-black text-blue-700">{staffPerCert.toFixed(1)}명</div>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-blue-100">
                    <div className="font-bold text-slate-400">중복 인원 비율</div>
                    <div className="text-[15px] font-black text-blue-700">{staffRatio}%</div>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-blue-100">
                    <div className="font-bold text-slate-400">인증서당 중복 시스템</div>
                    <div className="text-[15px] font-black text-blue-700">{systemsPerCert.toFixed(1)}개</div>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-blue-100">
                    <div className="font-bold text-slate-400">중복 시스템 비율</div>
                    <div className="text-[15px] font-black text-blue-700">{systemsRatio}%</div>
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-[11.5px] font-semibold leading-relaxed text-amber-800 ring-1 ring-amber-200">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  중복 인정은 동일 법인(동일 사업자등록번호) 내 인력·시스템에 한합니다. 타 법인의 인력과
                  시스템은 중복으로 인정되지 않아 별도의 심사 일수·범위 산정이 필요합니다.
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* 기본 정보 */}
        <Card className="p-5">
          <CardHeader icon={Building2} title="신청 기본 정보" subtitle="붙임1 신청서 항목과 실시간 연동됩니다" />
          <div className="grid grid-cols-1 gap-4 px-1 pt-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="companyName">업체명(법인명) *</label>
              <input id="companyName" className="input" value={form.companyName} disabled={!canWrite} onChange={(e) => set("companyName", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="bizNo">사업자등록번호</label>
              <input id="bizNo" className="input" placeholder="000-00-00000" value={form.bizNo} disabled={!canWrite} onChange={(e) => set("bizNo", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="ceoName">대표자</label>
              <input id="ceoName" className="input" value={form.ceoName} disabled={!canWrite} onChange={(e) => set("ceoName", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="phone">대표 전화</label>
              <input id="phone" className="input" value={form.phone} disabled={!canWrite} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="address">주소(사업장)</label>
              <input id="address" className="input" value={form.address} disabled={!canWrite} onChange={(e) => set("address", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="email">이메일</label>
              <input id="email" type="email" className="input" value={form.email} disabled={!canWrite} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="auditType">심사구분</label>
              <select id="auditType" className="input" value={form.auditType} disabled={!canWrite} onChange={(e) => set("auditType", e.target.value as AuditType)}>
                <option value="INITIAL">{AUDIT_TYPE_LABEL.INITIAL}</option>
                <option value="SURVEILLANCE">{AUDIT_TYPE_LABEL.SURVEILLANCE}</option>
                <option value="RENEWAL">{AUDIT_TYPE_LABEL.RENEWAL}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="scopeName">인증범위(서비스·시스템·장소 포함)</label>
              <textarea id="scopeName" rows={3} className="input" value={form.scopeName} disabled={!canWrite} onChange={(e) => set("scopeName", e.target.value)} />
              {form.isSpecialExemption && (
                <p className="mt-1.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800">
                  미리보기/인쇄 시 범위명 뒤에 「{EXEMPTION_SUFFIX}」 문구가 자동 추가됩니다.
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="picCount">범위 내 개인정보 수</label>
              <input id="picCount" className="input" placeholder="예: 약 12,000명(회원 및 임직원)" value={form.personalInfoCount} disabled={!canWrite} onChange={(e) => set("personalInfoCount", e.target.value)} />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" className="btn-primary" onClick={() => void save()} disabled={!canWrite || saving}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              신청서 정보 저장
            </button>
          </div>
        </Card>
      </div>

      {/* 실시간 미리보기 */}
      <div className="xl:sticky xl:top-[88px] xl:self-start">
        <div className="mb-3 flex items-center justify-between print:hidden">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-black text-slate-500">
            <FileText size={15} className="text-brand-600" />
            붙임1 실시간 미리보기
          </span>
          <button type="button" className="btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={15} />
            인쇄 / PDF
          </button>
        </div>
        <div className="rounded-[22px] border border-slate-200/70 bg-gradient-to-b from-slate-200/70 to-slate-300/40 p-3 shadow-inner-line sm:p-7 print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none">
          <ApplicationPreview form={form} />
        </div>
      </div>
    </div>
  );
}

/* ====================== 체크리스트 탭 ====================== */
function ChecklistTab({
  items,
  documents,
  onToggle,
  onLink,
  canWrite,
}: {
  items: ChecklistItem[];
  documents: DocumentItem[];
  onToggle: (item: ChecklistItem, next: boolean) => Promise<void>;
  onLink: (item: ChecklistItem, docId: string | null) => Promise<void>;
  canWrite: boolean;
}) {
  const required = items.filter((i) => i.category === "REQUIRED");
  const optional = items.filter((i) => i.category === "OPTIONAL");
  const ready = items.filter((i) => i.isReady).length;
  const reqReady = required.filter((i) => i.isReady).length;
  const reqRate = required.length ? Math.round((reqReady / required.length) * 100) : 0;

  const renderGroup = (title: string, list: ChecklistItem[], tone: "red" | "slate") => (
    <div>
      <div className="flex items-center gap-2 px-1 pb-2 pt-4">
        <span className={`chip ${tone === "red" ? "bg-red-100 text-red-700" : "bg-slate-200 text-slate-600"}`}>
          {title}
        </span>
        <span className="text-[11.5px] font-bold text-slate-400">
          {list.filter((i) => i.isReady).length}/{list.length} 준비 완료
        </span>
      </div>
      <div className="space-y-2.5">
        {list.map((item) => (
          <Card key={item.id} className={`p-4 transition ${item.isReady ? "ring-1 ring-emerald-200" : ""}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <button
                type="button"
                role="checkbox"
                aria-checked={item.isReady}
                disabled={!canWrite}
                onClick={() => void onToggle(item, !item.isReady)}
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition disabled:cursor-not-allowed ${
                  item.isReady ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white hover:border-brand-500"
                }`}
              >
                {item.isReady && <CheckCircle2 size={16} />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip bg-navy-50 font-mono text-navy-800">{item.docCode}</span>
                  <p className={`text-[13.5px] font-extrabold ${item.isReady ? "text-slate-400 line-through" : "text-ink"}`}>
                    {item.title}
                  </p>
                </div>
                {item.conditionNote && (
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">{item.conditionNote}</p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <div className="flex min-w-[240px] flex-1 items-center gap-1.5">
                    <Paperclip size={14} className="shrink-0 text-slate-400" />
                    <select
                      className="input py-1.5 text-[12px]"
                      value={item.linkedDocumentId ?? ""}
                      disabled={!canWrite}
                      onChange={(e) => void onLink(item, e.target.value || null)}
                    >
                      <option value="">연결된 문서 없음</option>
                      {documents.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} (v{d.version})
                        </option>
                      ))}
                    </select>
                  </div>
                  {item.linkedDocument && (
                    <span className="chip bg-emerald-50 text-emerald-700">
                      <CheckCircle2 size={12} />
                      {item.linkedDocument.title} v{item.linkedDocument.version}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-black text-navy-900">제출서류 준비 현황</h3>
            <p className="mt-0.5 text-[12px] text-slate-500">
              필수 {reqReady}/{required.length} · 전체 {ready}/{items.length}
            </p>
          </div>
          <Link to="/documents" className="btn-secondary btn-sm">
            <FolderOpen size={15} />
            문서함으로 이동
          </Link>
        </div>
        <ProgressBar value={reqRate} tone="emerald" className="mt-3" />
      </Card>
      {renderGroup("필수 서류", required, "red")}
      {renderGroup("선택 서류", optional, "slate")}
    </div>
  );
}

/* ====================== 페이지 컨테이너 ====================== */
export default function ApplicationPage() {
  const toast = useToast();
  const { user } = useAuth();
  const canWrite = user?.role !== "AUDITOR";

  const [tab, setTab] = useState<"form" | "checklist">("form");
  const [app, setApp] = useState<CertApplication | null>(null);
  const [certMode, setCertMode] = useState<CertMode>("SINGLE");
  const [exemption, setExemption] = useState(false);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appRes, checkRes, docRes] = await Promise.all([
        api.get("/application"),
        api.get("/checklist"),
        api.get("/documents"),
      ]);
      setApp(appRes.data.application);
      setCertMode(appRes.data.tenant?.certMode ?? "SINGLE");
      setExemption(appRes.data.tenant?.isSpecialExemption ?? false);
      setItems(checkRes.data.items);
      setDocuments(docRes.data.documents);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const initialForm = useMemo<FormState | null>(() => {
    if (!app) return null;
    return { ...app, certMode };
  }, [app, certMode]);

  async function toggleItem(item: ChecklistItem, next: boolean) {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isReady: next } : i)));
    try {
      const { data } = await api.patch<{ item: ChecklistItem }>(`/checklist/${item.id}`, { isReady: next });
      setItems((prev) => prev.map((i) => (i.id === item.id ? data.item : i)));
      toast.success(`"${item.title}" ${next ? "준비 완료" : "미준비"}로 변경되었습니다.`);
    } catch (e) {
      toast.error(getErrorMessage(e));
      void load();
    }
  }

  async function linkDocument(item: ChecklistItem, docId: string | null) {
    const previous = items;
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? { ...i, linkedDocumentId: docId, linkedDocument: documents.find((d) => d.id === docId) ? { id: docId!, title: documents.find((d) => d.id === docId)!.title, version: documents.find((d) => d.id === docId)!.version, originalFileName: null } : null }
          : i,
      ),
    );
    try {
      const { data } = await api.patch<{ item: ChecklistItem }>(`/checklist/${item.id}`, { linkedDocumentId: docId });
      setItems((prev) => prev.map((i) => (i.id === item.id ? data.item : i)));
      toast.success("체크리스트에 문서가 연결되었습니다.");
    } catch (e) {
      toast.error(getErrorMessage(e));
      setItems(previous);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Skeleton className="h-[560px] w-full" />
          <Skeleton className="h-[720px] w-full" />
        </div>
      </div>
    );
  }

  if (error || !app || !initialForm) {
    return <ErrorState message={error ?? "신청서 데이터를 불러올 수 없습니다."} onRetry={() => void load()} />;
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-xl font-black tracking-tight text-navy-900 sm:text-2xl">
            인증신청서 · 제출서류 체크리스트
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            붙임1 신청서 자동 생성·인쇄와 붙임1~6 제출서류 준비 상태를 관리합니다.
          </p>
        </div>
        <div className="flex rounded-2xl border border-slate-200/70 bg-slate-200/60 p-1.5 shadow-inner-line">
          <button
            type="button"
            onClick={() => setTab("form")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-black transition-all duration-200 ${
              tab === "form"
                ? "bg-white text-brand-700 shadow-soft"
                : "text-slate-500 hover:bg-white/60 hover:text-ink"
            }`}
          >
            <FileText size={16} />
            붙임1 신청서
          </button>
          <button
            type="button"
            onClick={() => setTab("checklist")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-black transition-all duration-200 ${
              tab === "checklist"
                ? "bg-white text-brand-700 shadow-soft"
                : "text-slate-500 hover:bg-white/60 hover:text-ink"
            }`}
          >
            <ListChecks size={16} />
            제출서류 체크리스트
          </button>
        </div>
      </div>

      {tab === "form" ? (
        <ApplicationFormTab
          initial={initialForm}
          onSaved={(savedApp, mode, ex) => {
            setApp(savedApp);
            setCertMode(mode);
            setExemption(ex);
          }}
        />
      ) : (
        <ChecklistTab items={items} documents={documents} onToggle={toggleItem} onLink={linkDocument} canWrite={canWrite} />
      )}
    </div>
  );
}
