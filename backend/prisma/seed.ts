/**
 * CertLab ISMS-P 통합 플랫폼 초기 시드
 * - 기본 테넌트 / 슈퍼 어드민
 * - 16개 표준 WBS (docs/WBS 일정표 기반)
 * - ISMS-P 101개 통제항목 (별첨 운영명세서 v2.3 기반: 관리체계 16 + 보호대책 64 + 개인정보 21)
 * - 제출서류 체크리스트
 *
 * 멱등성: 모든 마스터 데이터는 createMany(skipDuplicates) / upsert(update:{})로
 * 생성만 하고 기존 행(사용자 편집 포함)을 덮어쓰지 않는다.
 * 재시드로 초기화하려면 docker volume을 삭제해야 한다(README 참고).
 */
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import {
  PrismaClient,
  Role,
  CertMode,
  AuditType,
  WbsStatus,
  ChecklistCategory,
  CertScope,
  OperatingStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

const TENANT_ID = "00000000-0000-0000-0000-000000000001";
const ADMIN_ID = "00000000-0000-0000-0000-000000000002";

interface WbsSeedRow {
  code: string;
  phase: string;
  title: string;
  deliverable: string;
  owner: string;
  startWeek: number;
  durationWeeks: number;
}

interface SoaSeedRow {
  code: string;
  chapter: string;
  sectionCode: string;
  domain: string;
  title: string;
  detail: string;
  demoStatus: "Y" | "N" | "NA";
}

function loadJson<T>(fileName: string): T {
  const candidates = [
    path.join(__dirname, "data", fileName),
    path.join(process.cwd(), "prisma", "data", fileName),
    path.join(process.cwd(), "data", fileName),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
    }
  }
  throw new Error(`시드 데이터 파일을 찾을 수 없습니다: ${fileName} (${candidates.join(", ")})`);
}

/**
 * 데모 진행 상태.
 * 실제 WBS 엑셀 원본은 전체 "미착수/0"이지만,
 * 첫 기동 시 대시보드·간트·필터를 바로 시연할 수 있도록 단계별로 현실적인 진행값을 부여한다.
 * (최초 생성 시에만 적용되며 이후 사용자 수정은 보존된다.)
 */
const WBS_DEMO_STATE: Record<string, { status: WbsStatus; progress: number }> = {
  "1.1": { status: WbsStatus.COMPLETED, progress: 100 },
  "1.2": { status: WbsStatus.COMPLETED, progress: 100 },
  "1.3": { status: WbsStatus.COMPLETED, progress: 100 },
  "2.1": { status: WbsStatus.COMPLETED, progress: 100 },
  "2.2": { status: WbsStatus.IN_PROGRESS, progress: 70 },
  "2.3": { status: WbsStatus.IN_PROGRESS, progress: 45 },
  "3.1": { status: WbsStatus.IN_PROGRESS, progress: 30 },
  "3.2": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "3.3": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "3.4": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "3.5": { status: WbsStatus.ON_HOLD, progress: 10 },
  "4.1": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "4.2": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "4.3": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "5.1": { status: WbsStatus.NOT_STARTED, progress: 0 },
  "5.2": { status: WbsStatus.NOT_STARTED, progress: 0 },
};

const CHECKLIST_SEED: Array<{
  docCode: string;
  title: string;
  category: ChecklistCategory;
  conditionNote: string;
  isReady: boolean;
}> = [
  {
    docCode: "REQ-01",
    title: "대표자 공문(인증 신청 공문)",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "대표이사 명의로 인증기관에 제출하는 신청 공문",
    isReady: true,
  },
  {
    docCode: "ATT-1",
    title: "붙임1. 정보보호 및 개인정보보호 관리체계 인증 신청서",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "인증범위·심사구분을 정확히 기재. 인증특례 적용 시 범위명에 완화 적용 문구 포함",
    isReady: true,
  },
  {
    docCode: "ATT-2",
    title: "붙임2. 인증범위 및 서비스·시스템 현황",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "인증 범위 내 서비스/시스템 목록, 네트워크 구성도, 물리적 장소",
    isReady: false,
  },
  {
    docCode: "ATT-3",
    title: "붙임3. 개인정보 처리 현황",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "개인정보 처리 흐름도, 처리 목적·항목·보유기간, 제3자 제공 현황",
    isReady: false,
  },
  {
    docCode: "BIZ-01",
    title: "사업자등록증 사본",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "최신 사업자등록증(다수인증 시 인증서별 법인 서류)",
    isReady: true,
  },
  {
    docCode: "ISMS-01",
    title: "정보보호·개인정보보호 정책/지침/절차서",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "관리체계 16개 통제항목 및 보호대책 이행을 뒷받침하는 문서 체계",
    isReady: false,
  },
  {
    docCode: "EVID-01",
    title: "기술적 보호조치 증적(접근통제·암호화·로그·백업 등)",
    category: ChecklistCategory.REQUIRED,
    conditionNote: "설정 화면, 내보내기, 점검표, 로그 샘플 등 증적 자료",
    isReady: false,
  },
  {
    docCode: "ATT-4",
    title: "붙임4. (해당 시) 소기업·소상공인 확인서",
    category: ChecklistCategory.OPTIONAL,
    conditionNote: "소기업/소상공인 심사비 할인 대상인 경우 제출",
    isReady: false,
  },
  {
    docCode: "ATT-5",
    title: "붙임5. (해당 시) 공공기관 고시/지정 증빙",
    category: ChecklistCategory.OPTIONAL,
    conditionNote: "공시 대상기관 등 할인·특례에 해당하는 경우 제출(붙임4·5 생략 가능 구간 확인)",
    isReady: false,
  },
  {
    docCode: "ATT-6",
    title: "붙임6. 매출액 확인서(재무제표·부가세 증명 등)",
    category: ChecklistCategory.OPTIONAL,
    conditionNote: "심사일수·수수료 산정 근거인 매출액 구간 확인용",
    isReady: false,
  },
  {
    docCode: "PRIV-01",
    title: "개인정보 처리방침 및 내부 관리계획",
    category: ChecklistCategory.OPTIONAL,
    conditionNote: "홈페이지 공개 처리방침과 개인정보 내부 관리계획(개인정보보호법 제31조)",
    isReady: false,
  },
];

async function main(): Promise<void> {
  const tenantName = process.env.SEED_TENANT_NAME?.trim() || "CertLab Demo Corp";
  const tenantBizNo = process.env.SEED_TENANT_BIZ_NO?.trim() || "123-45-67890";
  const adminEmail = (process.env.SEED_ADMIN_EMAIL?.trim() || "admin@certlab.work").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe!2027#";

  // 1) Tenant (id 고정으로 멱등 보장, 기존 테넌트 정보는 덮어쓰지 않음)
  await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {},
    create: {
      id: TENANT_ID,
      name: tenantName,
      bizNo: tenantBizNo,
      certMode: CertMode.SINGLE,
      isSpecialExemption: false,
    },
  });

  // 2) Super admin
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      id: ADMIN_ID,
      tenantId: TENANT_ID,
      email: adminEmail,
      passwordHash,
      name: "CertLab vCISO",
      role: Role.SUPER_ADMIN,
    },
  });

  // 3) 기본 인증신청서
  await prisma.certApplication.upsert({
    where: { tenantId: TENANT_ID },
    update: {},
    create: {
      tenantId: TENANT_ID,
      companyName: tenantName,
      bizNo: tenantBizNo,
      ceoName: "김대표",
      phone: "02-0000-0000",
      address: "서울특별시 강남구 테헤란로 000, CertLab 타워 00층",
      email: adminEmail,
      auditType: AuditType.INITIAL,
      scopeName:
        "정보보호 및 개인정보보호 관리체계(ISMS-P) 인증 범위 – 본사 사업장 및 클라우드 기반 SaaS 서비스 운영 전체",
      personalInfoCount: "약 12,000명(서비스 회원 및 임직원)",
      isSpecialExemption: false,
      certCount: 1,
      totalStaff: 24,
      dupStaff: 0,
      totalSystems: 8,
      dupSystems: 0,
    },
  });

  // 4) 16 WBS tasks
  const wbsRows = loadJson<WbsSeedRow[]>("wbs_tasks.json");
  await prisma.wbsTask.createMany({
    skipDuplicates: true,
    data: wbsRows.map((t, i) => {
      const demo = WBS_DEMO_STATE[t.code] ?? {
        status: WbsStatus.NOT_STARTED,
        progress: 0,
      };
      return {
        tenantId: TENANT_ID,
        code: t.code,
        phase: t.phase,
        title: t.title,
        deliverable: t.deliverable ?? "",
        owner: t.owner ?? "",
        startWeek: t.startWeek,
        durationWeeks: t.durationWeeks,
        status: demo.status,
        progress: demo.progress,
        sortOrder: i,
      };
    }),
  });

  // 5) 101 SoA controls
  const soaRows = loadJson<SoaSeedRow[]>("soa_controls.json");
  await prisma.soaControl.createMany({
    skipDuplicates: true,
    data: soaRows.map((c) => {
      const certScope = c.code.startsWith("1.")
        ? CertScope.COMMON
        : c.code.startsWith("2.")
          ? CertScope.ISMS
          : CertScope.ISMS_P;
      const operatingStatus =
        c.demoStatus === "Y"
          ? OperatingStatus.Y
          : c.demoStatus === "NA"
            ? OperatingStatus.NA
            : OperatingStatus.N;
      return {
        tenantId: TENANT_ID,
        controlCode: c.code,
        domain: c.domain,
        title: c.title,
        certScope,
        operatingStatus,
        description: c.detail ?? "",
      };
    }),
  });

  // 6) Checklist
  await prisma.submissionChecklist.createMany({
    skipDuplicates: true,
    data: CHECKLIST_SEED.map((item) => ({
      tenantId: TENANT_ID,
      docCode: item.docCode,
      title: item.title,
      category: item.category,
      conditionNote: item.conditionNote,
      isReady: item.isReady,
    })),
  });

  const [userCount, wbsCount, soaCount, checklistCount] = await Promise.all([
    prisma.user.count({ where: { tenantId: TENANT_ID } }),
    prisma.wbsTask.count({ where: { tenantId: TENANT_ID } }),
    prisma.soaControl.count({ where: { tenantId: TENANT_ID } }),
    prisma.submissionChecklist.count({ where: { tenantId: TENANT_ID } }),
  ]);

  console.log("[seed] 완료:", {
    tenant: tenantName,
    admin: adminEmail,
    users: userCount,
    wbs: wbsCount,
    soa: soaCount,
    checklist: checklistCount,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("[seed] 실패:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
