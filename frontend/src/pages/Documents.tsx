import { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  Search,
  Download,
  Trash2,
  FolderOpen,
  FileText,
  Loader2,
  Paperclip,
  CalendarClock,
  User,
} from "lucide-react";
import { api, apiUrl, getErrorMessage } from "../lib/api";
import type { DocumentItem, DocCategory, DocStatus, CertScope } from "../types";
import {
  DOC_CATEGORY_LABEL,
  DOC_CATEGORY_STYLE,
  DOC_STATUS_LABEL,
  DOC_STATUS_STYLE,
  SCOPE_LABEL,
  SCOPE_STYLE,
  formatDate,
  daysUntil,
} from "../lib/format";
import { useToast } from "../components/Toast";
import { Modal, ConfirmDialog } from "../components/Modal";
import { EmptyState, ErrorState, PageTitle, Skeleton } from "../components/ui";
import { useAuth } from "../auth";

const CATEGORIES: DocCategory[] = ["POLICY", "GUIDELINE", "PROCEDURE", "RECORD", "EVIDENCE"];
const STATUSES: DocStatus[] = ["DRAFT", "ACTIVE", "ARCHIVED"];
const SCOPES: CertScope[] = ["COMMON", "ISMS", "ISMS_P"];

const ALLOWED_EXT = [".pdf", ".docx", ".xlsx", ".hwp", ".png", ".jpg", ".jpeg"];
const MAX_MB = 20;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/* ---------------- 업로드 모달 ---------------- */
interface UploadDraft {
  category: DocCategory;
  title: string;
  version: string;
  certScope: CertScope;
  owner: string;
  status: DocStatus;
  nextReviewDate: string;
}

function UploadModal({
  open,
  onClose,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: (d: DocumentItem) => void;
}) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<UploadDraft>({
    category: "EVIDENCE",
    title: "",
    version: "1.0",
    certScope: "COMMON",
    owner: "",
    status: "ACTIVE",
    nextReviewDate: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft({
        category: "EVIDENCE",
        title: "",
        version: "1.0",
        certScope: "COMMON",
        owner: "",
        status: "ACTIVE",
        nextReviewDate: "",
      });
      setFile(null);
      setFileError(null);
    }
  }, [open]);

  const set = <K extends keyof UploadDraft>(key: K, value: UploadDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  function pickFile(f: File | null) {
    setFileError(null);
    if (!f) {
      setFile(null);
      return;
    }
    const lower = f.name.toLowerCase();
    const ext = lower.slice(lower.lastIndexOf("."));
    if (!ALLOWED_EXT.includes(ext)) {
      setFileError(`허용되지 않은 확장자입니다. (${ALLOWED_EXT.join(", ")})`);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setFileError(`파일 크기는 ${MAX_MB}MB를 초과할 수 없습니다.`);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(f);
    setDraft((d) => (d.title.trim() ? d : { ...d, title: f.name.replace(/\.[^.]+$/, "") }));
  }

  async function submit() {
    if (!draft.title.trim()) {
      toast.error("문서명을 입력해 주세요.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("category", draft.category);
      fd.append("title", draft.title);
      fd.append("version", draft.version || "1.0");
      fd.append("certScope", draft.certScope);
      fd.append("owner", draft.owner);
      fd.append("status", draft.status);
      fd.append("nextReviewDate", draft.nextReviewDate);
      if (file) fd.append("file", file);

      const { data } = await api.post<{ document: DocumentItem }>("/documents", fd);
      toast.success(file ? "문서가 업로드되었습니다." : "문서 메타데이터가 등록되었습니다.");
      onUploaded(data.document);
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="문서 업로드 / 등록"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={uploading}>취소</button>
          <button type="button" className="btn-primary" onClick={() => void submit()} disabled={uploading}>
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {file ? "업로드" : "메타데이터 등록"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* 파일 선택 */}
        <div>
          <label className="label">첨부 파일 (선택)</label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center transition hover:border-brand-400 hover:bg-brand-50/50"
          >
            {file ? (
              <>
                <FileText size={26} className="text-brand-600" />
                <span className="max-w-full truncate text-[13px] font-extrabold text-ink">{file.name}</span>
                <span className="text-[11px] font-bold text-slate-400">{formatBytes(file.size)}</span>
              </>
            ) : (
              <>
                <Upload size={26} className="text-slate-400" />
                <span className="text-[13px] font-bold text-slate-600">클릭하여 파일 선택</span>
                <span className="text-[11px] text-slate-400">
                  {ALLOWED_EXT.join(" · ")} / 최대 {MAX_MB}MB
                </span>
              </>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept={ALLOWED_EXT.join(",")}
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          {fileError && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] font-bold text-red-700">{fileError}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="d-title">문서명 *</label>
            <input id="d-title" className="input" value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="예: 정보보호 정책서" />
          </div>
          <div>
            <label className="label" htmlFor="d-cat">문서 분류</label>
            <select id="d-cat" className="input" value={draft.category} onChange={(e) => set("category", e.target.value as DocCategory)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{DOC_CATEGORY_LABEL[c]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="d-ver">버전</label>
            <input id="d-ver" className="input" value={draft.version} onChange={(e) => set("version", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="d-scope">인증구분</label>
            <select id="d-scope" className="input" value={draft.certScope} onChange={(e) => set("certScope", e.target.value as CertScope)}>
              {SCOPES.map((s) => <option key={s} value={s}>{SCOPE_LABEL[s]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="d-status">상태</label>
            <select id="d-status" className="input" value={draft.status} onChange={(e) => set("status", e.target.value as DocStatus)}>
              {STATUSES.map((s) => <option key={s} value={s}>{DOC_STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="d-owner">제개정 주체 / 담당</label>
            <input id="d-owner" className="input" value={draft.owner} onChange={(e) => set("owner", e.target.value)} placeholder="예: 정보보호팀" />
          </div>
          <div>
            <label className="label" htmlFor="d-review">다음 검토일</label>
            <input id="d-review" type="date" className="input" value={draft.nextReviewDate} onChange={(e) => set("nextReviewDate", e.target.value)} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- 메인 페이지 ---------------- */
export default function DocumentsPage() {
  const toast = useToast();
  const { user } = useAuth();
  const canWrite = user?.role !== "AUDITOR";

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<"ALL" | DocCategory>("ALL");
  const [q, setQ] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category !== "ALL") params.set("category", category);
      if (q.trim()) params.set("q", q.trim());
      const qs = params.toString();
      const { data } = await api.get<{ documents: DocumentItem[] }>(`/documents${qs ? `?${qs}` : ""}`);
      setDocuments(data.documents);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [category, q]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 300);
    return () => window.clearTimeout(t);
  }, [load]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/documents/${deleteTarget.id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.title}" 문서가 삭제되었습니다.`);
      setDeleteTarget(null);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageTitle
        title="보안 문서함"
        description="정책·지침·절차·기록·증적을 버전과 검토 주기로 관리합니다. 파일은 서버 볼륨에 안전하게 저장됩니다."
        actions={
          <button type="button" className="btn-primary" onClick={() => setUploadOpen(true)} disabled={!canWrite}>
            <Upload size={16} />
            문서 업로드
          </button>
        }
      />

      {/* 필터 */}
      <div className="card mb-4 flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("ALL")}
            className={`rounded-lg px-3 py-1.5 text-[12px] font-black transition ${
              category === "ALL" ? "bg-navy-800 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            }`}
          >
            전체
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-black transition ${
                category === c ? "bg-navy-800 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {DOC_CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
        <div className="relative lg:ml-auto lg:w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="문서명·담당자 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {/* 목록 */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="문서가 없습니다"
            description="정책·지침·절차·기록·증적 문서를 업로드하고 체크리스트와 연결하세요."
            action={
              canWrite ? (
                <button type="button" className="btn-primary" onClick={() => setUploadOpen(true)}>
                  <Upload size={16} /> 첫 문서 업로드
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] border-collapse">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  <th className="th w-24">분류</th>
                  <th className="th min-w-[260px]">문서명 / 파일</th>
                  <th className="th w-20">버전</th>
                  <th className="th w-24">인증구분</th>
                  <th className="th w-28">담당</th>
                  <th className="th w-24">상태</th>
                  <th className="th w-36">다음 검토일</th>
                  <th className="th w-28">등록일</th>
                  <th className="th w-24 text-center">작업</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => {
                  const dd = daysUntil(d.nextReviewDate);
                  const overdue = dd !== null && dd < 0;
                  const soon = dd !== null && dd >= 0 && dd <= 30;
                  return (
                    <tr key={d.id} className="border-b border-slate-100 transition hover:bg-brand-50/30">
                      <td className="td">
                        <span className={`chip ${DOC_CATEGORY_STYLE[d.category]}`}>
                          {DOC_CATEGORY_LABEL[d.category]}
                        </span>
                      </td>
                      <td className="td">
                        <p className="text-[13px] font-extrabold text-ink">{d.title}</p>
                        {d.originalFileName ? (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                            <Paperclip size={11} />
                            <span className="max-w-[280px] truncate">{d.originalFileName}</span>
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[11px] italic text-slate-300">파일 없음(메타데이터)</p>
                        )}
                      </td>
                      <td className="td">
                        <span className="font-mono text-[12px] font-bold text-slate-600">v{d.version}</span>
                      </td>
                      <td className="td">
                        <span className={`chip ${SCOPE_STYLE[d.certScope]}`}>{SCOPE_LABEL[d.certScope]}</span>
                      </td>
                      <td className="td">
                        <span className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-600">
                          <User size={12} className="text-slate-400" />
                          {d.owner || "—"}
                        </span>
                      </td>
                      <td className="td">
                        <span className={`chip ${DOC_STATUS_STYLE[d.status]}`}>{DOC_STATUS_LABEL[d.status]}</span>
                      </td>
                      <td className="td">
                        {d.nextReviewDate ? (
                          <div className="flex flex-col gap-1">
                            <span className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-600">
                              <CalendarClock size={12} className="text-slate-400" />
                              {formatDate(d.nextReviewDate)}
                            </span>
                            {dd !== null && (overdue || soon) && (
                              <span className={`chip w-fit ${overdue ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                                {overdue ? `${Math.abs(dd)}일 지남` : `D-${dd}`}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[12px] text-slate-300">미지정</span>
                        )}
                      </td>
                      <td className="td text-[12px] font-semibold text-slate-500">{formatDate(d.createdAt)}</td>
                      <td className="td">
                        <div className="flex items-center justify-center gap-1">
                          <a
                            href={d.filePath ? apiUrl(`/documents/${d.id}/download`) : undefined}
                            aria-disabled={!d.filePath}
                            onClick={(e) => {
                              if (!d.filePath) e.preventDefault();
                            }}
                            className={`rounded-lg p-2 transition ${
                              d.filePath
                                ? "text-brand-600 hover:bg-brand-50"
                                : "cursor-not-allowed text-slate-300"
                            }`}
                            title={d.filePath ? "다운로드" : "첨부 파일 없음"}
                          >
                            <Download size={16} />
                          </a>
                          {canWrite && (
                            <button
                              type="button"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                              title="삭제"
                              onClick={() => setDeleteTarget(d)}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={(d) => setDocuments((prev) => [d, ...prev])} />

      <ConfirmDialog
        open={!!deleteTarget}
        title="문서 삭제"
        message={
          <>
            <b>{deleteTarget?.title}</b> 문서와 첨부 파일을 영구 삭제할까요?
            <br />
            연결된 체크리스트 항목의 문서 연결도 해제되며, 삭제 이력은 감사 로그에 남습니다.
          </>
        }
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
