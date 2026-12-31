import type {
  CertScope,
  DocCategory,
  DocStatus,
  OperatingStatus,
  Role,
  WbsStatus,
} from "../types";

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const date = formatDate(d);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${date} ${hh}:${mm}`;
}

export const WBS_STATUS_LABEL: Record<WbsStatus, string> = {
  NOT_STARTED: "미착수",
  IN_PROGRESS: "진행 중",
  COMPLETED: "완료",
  ON_HOLD: "보류",
};

export const WBS_STATUS_STYLE: Record<WbsStatus, string> = {
  NOT_STARTED: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  ON_HOLD: "bg-amber-100 text-amber-800",
};

export const WBS_BAR_COLOR: Record<WbsStatus, string> = {
  NOT_STARTED: "#94A3B8",
  IN_PROGRESS: "#2563EB",
  COMPLETED: "#059669",
  ON_HOLD: "#D97706",
};

export const SCOPE_LABEL: Record<CertScope, string> = {
  COMMON: "공통",
  ISMS: "ISMS",
  ISMS_P: "ISMS-P",
};

export const SCOPE_STYLE: Record<CertScope, string> = {
  COMMON: "bg-slate-100 text-slate-700",
  ISMS: "bg-indigo-100 text-indigo-700",
  ISMS_P: "bg-violet-100 text-violet-700",
};

export const OPERATING_LABEL: Record<OperatingStatus, string> = {
  Y: "Y · 이행",
  N: "N · 미이행",
  NA: "NA · 해당없음",
};

export const OPERATING_STYLE: Record<OperatingStatus, string> = {
  Y: "bg-emerald-100 text-emerald-700",
  N: "bg-red-100 text-red-700",
  NA: "bg-slate-200 text-slate-600",
};

export const DOC_CATEGORY_LABEL: Record<DocCategory, string> = {
  POLICY: "정책",
  GUIDELINE: "지침",
  PROCEDURE: "절차",
  RECORD: "기록/로그",
  EVIDENCE: "증적",
};

export const DOC_CATEGORY_STYLE: Record<DocCategory, string> = {
  POLICY: "bg-navy-800 text-white",
  GUIDELINE: "bg-blue-100 text-blue-700",
  PROCEDURE: "bg-cyan-100 text-cyan-700",
  RECORD: "bg-slate-200 text-slate-700",
  EVIDENCE: "bg-emerald-100 text-emerald-700",
};

export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  DRAFT: "초안",
  ACTIVE: "시행중",
  ARCHIVED: "폐기/보관",
};

export const DOC_STATUS_STYLE: Record<DocStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  ACTIVE: "bg-emerald-100 text-emerald-700",
  ARCHIVED: "bg-zinc-200 text-zinc-500",
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "CertLab vCISO",
  TENANT_ADMIN: "고객사 관리자",
  AUDITOR: "심사원(읽기)",
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  LOGIN_SUCCESS: "로그인",
  LOGIN_FAILED: "로그인 실패",
  LOGOUT: "로그아웃",
  UPDATE_WBS_PARAMS: "WBS 파라미터 변경",
  CREATE_WBS: "WBS 작업 생성",
  UPDATE_WBS: "WBS 작업 수정",
  DELETE_WBS: "WBS 작업 삭제",
  EXPORT_WBS: "WBS CSV 내보내기",
  UPDATE_APPLICATION: "인증신청서 저장",
  UPDATE_CHECKLIST: "체크리스트 변경",
  UPDATE_SOA: "운영명세서 수정",
  EXPORT_SOA: "운영명세서 CSV 내보내기",
  UPLOAD_DOC: "문서 업로드",
  CREATE_DOC: "문서 메타데이터 생성",
  DOWNLOAD_DOC: "문서 다운로드",
  DELETE_DOC: "문서 삭제",
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABEL[action] ?? action;
}

/** D-day 계산(오늘 기준 일수). 음수=지남, null=날짜 없음 */
export function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}
