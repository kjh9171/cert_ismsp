export type Role = "SUPER_ADMIN" | "TENANT_ADMIN" | "AUDITOR";
export type CertMode = "SINGLE" | "MULTI";
export type AuditType = "INITIAL" | "SURVEILLANCE" | "RENEWAL";
export type WbsStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD";
export type CertScope = "COMMON" | "ISMS" | "ISMS_P";
export type OperatingStatus = "Y" | "N" | "NA";
export type DocCategory = "POLICY" | "GUIDELINE" | "PROCEDURE" | "RECORD" | "EVIDENCE";
export type DocStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type ChecklistCategory = "REQUIRED" | "OPTIONAL";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  tenantId: string;
  tenantName?: string;
}

export interface TenantInfo {
  id: string;
  name: string;
  bizNo?: string | null;
  certMode: CertMode;
  isSpecialExemption: boolean;
  projectStartDate: string;
  targetWeeks: number;
  retainerMonths: number;
}

export interface LoginResponse {
  user: AuthUser;
  tenant: TenantInfo;
}

export interface WbsTask {
  id: string;
  code: string;
  phase: string;
  title: string;
  deliverable: string;
  owner: string;
  startWeek: number;
  durationWeeks: number;
  endWeek: number;
  startDate: string;
  endDate: string;
  status: WbsStatus;
  progress: number;
  sortOrder: number;
  updatedAt: string;
}

export interface WbsParams {
  projectStartDate: string;
  targetWeeks: number;
  retainerMonths: number;
}

export interface WbsResponse {
  params: WbsParams;
  tasks: WbsTask[];
}

export interface CertApplication {
  id: string;
  tenantId: string;
  companyName: string;
  bizNo: string;
  ceoName: string;
  phone: string;
  address: string;
  email: string;
  auditType: AuditType;
  scopeName: string;
  personalInfoCount: string;
  isSpecialExemption: boolean;
  certCount: number;
  totalStaff: number;
  dupStaff: number;
  totalSystems: number;
  dupSystems: number;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  docCode: string;
  title: string;
  category: ChecklistCategory;
  conditionNote: string | null;
  isReady: boolean;
  linkedDocumentId: string | null;
  linkedDocument?: {
    id: string;
    title: string;
    version: string;
    originalFileName: string | null;
  } | null;
  updatedAt: string;
}

export interface SoaControl {
  id: string;
  controlCode: string;
  domain: string;
  title: string;
  certScope: CertScope;
  operatingStatus: OperatingStatus;
  description: string;
  relatedDoc: string;
  evidenceRecord: string;
  updatedAt: string;
}

export interface DocumentItem {
  id: string;
  category: DocCategory;
  title: string;
  version: string;
  certScope: CertScope;
  owner: string;
  status: DocStatus;
  filePath: string | null;
  originalFileName: string | null;
  mimeType: string | null;
  nextReviewDate: string | null;
  uploadedById: string | null;
  uploadedBy?: { name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  detail: unknown;
  createdAt: string;
  userName: string;
  userEmail: string | null;
}

export interface DashboardSummary {
  tenant: TenantInfo | null;
  wbs: {
    total: number;
    completed: number;
    inProgress: number;
    notStarted: number;
    onHold: number;
    avgProgress: number;
    phases: Array<{
      phase: string;
      total: number;
      completed: number;
      inProgress: number;
      notStarted: number;
      onHold: number;
      avgProgress: number;
    }>;
  };
  soa: {
    total: number;
    y: number;
    n: number;
    na: number;
    implementationRate: number;
    byScope: Record<CertScope, { total: number; y: number; n: number; na: number }>;
    domains: Array<{ domain: string; total: number; y: number; n: number; na: number }>;
  };
  checklist: {
    total: number;
    ready: number;
    rate: number;
    requiredTotal: number;
    requiredReady: number;
    requiredRate: number;
    optionalTotal: number;
    optionalReady: number;
  };
  documents: {
    total: number;
    active: number;
    draft: number;
    archived: number;
    expiringCount: number;
    overdueCount: number;
    recent: Array<{
      id: string;
      title: string;
      category: DocCategory;
      version: string;
      status: DocStatus;
      nextReviewDate: string | null;
      createdAt: string;
    }>;
  };
  recentLogs: AuditLogItem[];
}
