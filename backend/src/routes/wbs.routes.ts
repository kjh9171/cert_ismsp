import { Router } from "express";
import { z } from "zod";
import { Prisma, WbsStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, ApiError, assertUuid } from "../lib/http";
import { requireAuth, requireWrite, currentUser } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { writeAudit } from "../lib/audit";
import { toCsv, sendCsv } from "../lib/csv";
import { computeTaskSchedule, parseDateOnly } from "../lib/schedule";

export const wbsRouter = Router();

wbsRouter.use(requireAuth);

const statusEnum = z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"]);

const paramsSchema = z.object({
  projectStartDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "날짜는 YYYY-MM-DD 형식이어야 합니다.")
    .optional(),
  targetWeeks: z.coerce.number().int().min(4).max(52).optional(),
  retainerMonths: z.coerce.number().int().min(1).max(36).optional(),
});

const createSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(20)
    .regex(/^\d+\.\d+$/, "코드는 예: 1.1 형식이어야 합니다."),
  phase: z.string().min(1).max(200),
  title: z.string().min(1).max(300),
  deliverable: z.string().max(1000).optional().default(""),
  owner: z.string().max(200).optional().default(""),
  startWeek: z.coerce.number().int().min(1).max(52),
  durationWeeks: z.coerce.number().int().min(1).max(52),
  status: statusEnum.optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
});

const updateSchema = z
  .object({
    phase: z.string().min(1).max(200).optional(),
    title: z.string().min(1).max(300).optional(),
    deliverable: z.string().max(1000).optional(),
    owner: z.string().max(200).optional(),
    startWeek: z.coerce.number().int().min(1).max(52).optional(),
    durationWeeks: z.coerce.number().int().min(1).max(52).optional(),
    status: statusEnum.optional(),
    progress: z.coerce.number().int().min(0).max(100).optional(),
    sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "변경할 필드가 없습니다." });

async function getTenantOrThrow(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant) throw new ApiError(404, "테넌트 정보를 찾을 수 없습니다.");
  return tenant;
}

function serializeTask(
  task: Prisma.WbsTaskGetPayload<Record<string, never>>,
  startDate: Date,
) {
  const schedule = computeTaskSchedule(startDate, task.startWeek, task.durationWeeks);
  return {
    id: task.id,
    code: task.code,
    phase: task.phase,
    title: task.title,
    deliverable: task.deliverable,
    owner: task.owner,
    startWeek: task.startWeek,
    durationWeeks: task.durationWeeks,
    endWeek: schedule.endWeek,
    startDate: schedule.startDate,
    endDate: schedule.endDate,
    status: task.status,
    progress: task.progress,
    sortOrder: task.sortOrder,
    updatedAt: task.updatedAt,
  };
}

// WBS 목록 + 프로젝트 파라미터
wbsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const tenant = await getTenantOrThrow(user.tenantId);
    const tasks = await prisma.wbsTask.findMany({
      where: { tenantId: user.tenantId },
      orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    });

    res.json({
      params: {
        projectStartDate: tenant.projectStartDate.toISOString().slice(0, 10),
        targetWeeks: tenant.targetWeeks,
        retainerMonths: tenant.retainerMonths,
      },
      tasks: tasks.map((t) => serializeTask(t, tenant.projectStartDate)),
    });
  }),
);

// 프로젝트 파라미터 수정(시작일/목표기간/리테이너)
wbsRouter.patch(
  "/params",
  requireWrite,
  validate(paramsSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const body = req.body as z.infer<typeof paramsSchema>;

    const data: Prisma.TenantUpdateInput = {};
    if (body.projectStartDate) data.projectStartDate = parseDateOnly(body.projectStartDate);
    if (body.targetWeeks !== undefined) data.targetWeeks = body.targetWeeks;
    if (body.retainerMonths !== undefined) data.retainerMonths = body.retainerMonths;

    const tenant = await prisma.tenant.update({
      where: { id: user.tenantId },
      data,
    });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "UPDATE_WBS_PARAMS",
      targetType: "TENANT",
      targetId: tenant.id,
      detail: body,
    });

    res.json({
      params: {
        projectStartDate: tenant.projectStartDate.toISOString().slice(0, 10),
        targetWeeks: tenant.targetWeeks,
        retainerMonths: tenant.retainerMonths,
      },
    });
  }),
);

// CSV 내보내기 (/:id 보다 먼저 정의)
wbsRouter.get(
  "/export/csv",
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const tenant = await getTenantOrThrow(user.tenantId);
    const tasks = await prisma.wbsTask.findMany({
      where: { tenantId: user.tenantId },
      orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    });
    const rows = tasks.map((t) => serializeTask(t, tenant.projectStartDate));

    const csv = toCsv(rows as unknown as Array<Record<string, unknown>>, [
      { key: "code", header: "ID" },
      { key: "phase", header: "단계" },
      { key: "title", header: "세부 작업명" },
      { key: "deliverable", header: "주요 산출물" },
      { key: "owner", header: "담당" },
      { key: "startWeek", header: "시작 주차" },
      { key: "durationWeeks", header: "기간(주)" },
      { key: "endWeek", header: "종료 주차" },
      { key: "startDate", header: "시작일" },
      { key: "endDate", header: "종료일" },
      { key: "status", header: "상태" },
      { key: "progress", header: "진행률(%)" },
    ]);

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "EXPORT_WBS",
      targetType: "WBS",
    });

    sendCsv(res, `CertLab_WBS_${new Date().toISOString().slice(0, 10)}.csv`, csv);
  }),
);

// 작업 추가
wbsRouter.post(
  "/",
  requireWrite,
  validate(createSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const body = req.body as z.infer<typeof createSchema>;

    const exists = await prisma.wbsTask.findUnique({
      where: { tenantId_code: { tenantId: user.tenantId, code: body.code } },
    });
    if (exists) throw new ApiError(409, `이미 존재하는 WBS 코드입니다: ${body.code}`);

    const maxOrder = await prisma.wbsTask.aggregate({
      where: { tenantId: user.tenantId },
      _max: { sortOrder: true },
    });

    const task = await prisma.wbsTask.create({
      data: {
        tenantId: user.tenantId,
        code: body.code,
        phase: body.phase,
        title: body.title,
        deliverable: body.deliverable ?? "",
        owner: body.owner ?? "",
        startWeek: body.startWeek,
        durationWeeks: body.durationWeeks,
        status: (body.status ?? WbsStatus.NOT_STARTED) as WbsStatus,
        progress: body.progress ?? 0,
        sortOrder: body.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "CREATE_WBS",
      targetType: "WBS_TASK",
      targetId: task.id,
      detail: { code: task.code, title: task.title },
    });

    const tenant = await getTenantOrThrow(user.tenantId);
    res.status(201).json({ task: serializeTask(task, tenant.projectStartDate) });
  }),
);

// 작업 수정(인라인 편집)
wbsRouter.patch(
  "/:id",
  requireWrite,
  validate(updateSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const id = assertUuid(req.params.id);
    const body = req.body as z.infer<typeof updateSchema>;

    const existing = await prisma.wbsTask.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) throw new ApiError(404, "WBS 작업을 찾을 수 없습니다.");

    const data: Prisma.WbsTaskUpdateInput = { ...body };
    if (body.status) data.status = body.status as WbsStatus;
    // 진행률 100%이면 자동 완료, 0%이면서 완료 상태가 아니면 상태 보정은 하지 않음(사용자 의도 존중)
    if (body.progress === 100 && body.status === undefined) {
      data.status = WbsStatus.COMPLETED;
    }

    const task = await prisma.wbsTask.update({ where: { id }, data });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "UPDATE_WBS",
      targetType: "WBS_TASK",
      targetId: task.id,
      detail: body,
    });

    const tenant = await getTenantOrThrow(user.tenantId);
    res.json({ task: serializeTask(task, tenant.projectStartDate) });
  }),
);

// 작업 삭제
wbsRouter.delete(
  "/:id",
  requireWrite,
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const id = assertUuid(req.params.id);

    const existing = await prisma.wbsTask.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) throw new ApiError(404, "WBS 작업을 찾을 수 없습니다.");

    await prisma.wbsTask.delete({ where: { id } });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "DELETE_WBS",
      targetType: "WBS_TASK",
      targetId: id,
      detail: { code: existing.code, title: existing.title },
    });

    res.json({ ok: true });
  }),
);
