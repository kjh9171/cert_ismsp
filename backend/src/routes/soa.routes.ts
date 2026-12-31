import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, ApiError, assertUuid } from "../lib/http";
import { requireAuth, requireWrite, currentUser } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { writeAudit } from "../lib/audit";
import { toCsv, sendCsv } from "../lib/csv";

export const soaRouter = Router();

soaRouter.use(requireAuth);

const querySchema = z.object({
  domain: z.string().max(200).optional(),
  scope: z.enum(["COMMON", "ISMS", "ISMS_P"]).optional(),
  status: z.enum(["Y", "N", "NA"]).optional(),
  q: z.string().max(200).optional(),
});

const patchSchema = z
  .object({
    operatingStatus: z.enum(["Y", "N", "NA"]).optional(),
    description: z.string().max(20000).optional(),
    relatedDoc: z.string().max(4000).optional(),
    evidenceRecord: z.string().max(8000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "변경할 필드가 없습니다." });

type SoaQuery = z.infer<typeof querySchema>;

function buildWhere(tenantId: string, q: SoaQuery): Prisma.SoaControlWhereInput {
  const where: Prisma.SoaControlWhereInput = { tenantId };
  if (q.domain) where.domain = q.domain;
  if (q.scope) where.certScope = q.scope;
  if (q.status) where.operatingStatus = q.status;
  if (q.q && q.q.trim()) {
    const term = q.q.trim();
    where.OR = [
      { controlCode: { contains: term, mode: "insensitive" } },
      { title: { contains: term, mode: "insensitive" } },
      { domain: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { relatedDoc: { contains: term, mode: "insensitive" } },
      { evidenceRecord: { contains: term, mode: "insensitive" } },
    ];
  }
  return where;
}

// 운영명세서 목록(필터/검색) + 필터 옵션
soaRouter.get(
  "/",
  validate(querySchema, "query"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const q = (res.locals.query ?? {}) as SoaQuery;
    const where = buildWhere(user.tenantId, q);

    const [items, domainRows] = await Promise.all([
      prisma.soaControl.findMany({
        where,
        orderBy: [{ controlCode: "asc" }],
      }),
      prisma.soaControl.findMany({
        where: { tenantId: user.tenantId },
        select: { domain: true },
        distinct: ["domain"],
        orderBy: { domain: "asc" },
      }),
    ]);

    // controlCode 정렬을 코드 숫자 기준으로 보정(문자열 정렬 시 1.10 < 1.2)
    const codeParts = (code: string) => code.split(".").map((n) => Number(n));
    items.sort((a, b) => {
      const pa = codeParts(a.controlCode);
      const pb = codeParts(b.controlCode);
      for (let i = 0; i < 3; i += 1) {
        if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
      }
      return a.controlCode.localeCompare(b.controlCode);
    });

    res.json({
      items,
      domains: domainRows.map((d) => d.domain),
      total: items.length,
    });
  }),
);

// CSV 내보내기(현재 필터 반영)
soaRouter.get(
  "/export/csv",
  validate(querySchema, "query"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const q = (res.locals.query ?? {}) as SoaQuery;
    const where = buildWhere(user.tenantId, q);

    const items = await prisma.soaControl.findMany({ where });
    const codeParts = (code: string) => code.split(".").map((n) => Number(n));
    items.sort((a, b) => {
      const pa = codeParts(a.controlCode);
      const pb = codeParts(b.controlCode);
      for (let i = 0; i < 3; i += 1) {
        if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
      }
      return 0;
    });

    const csv = toCsv(items as unknown as Array<Record<string, unknown>>, [
      { key: "controlCode", header: "기준번호" },
      { key: "domain", header: "영역" },
      { key: "title", header: "통제항목명" },
      { key: "certScope", header: "인증구분" },
      { key: "operatingStatus", header: "운영여부" },
      { key: "description", header: "운영현황(또는 미선택 사유)" },
      { key: "relatedDoc", header: "관련문서(장·절·조)" },
      { key: "evidenceRecord", header: "기록(증적자료)" },
    ]);

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "EXPORT_SOA",
      targetType: "SOA",
      detail: { filters: q, count: items.length },
    });

    sendCsv(res, `CertLab_ISMS-P_운영명세서_${new Date().toISOString().slice(0, 10)}.csv`, csv);
  }),
);

// 항목 수정(인라인 저장)
soaRouter.patch(
  "/:id",
  requireWrite,
  validate(patchSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const id = assertUuid(req.params.id);
    const body = req.body as z.infer<typeof patchSchema>;

    const existing = await prisma.soaControl.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing) throw new ApiError(404, "운영명세서 항목을 찾을 수 없습니다.");

    const item = await prisma.soaControl.update({
      where: { id },
      data: {
        ...(body.operatingStatus !== undefined ? { operatingStatus: body.operatingStatus } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.relatedDoc !== undefined ? { relatedDoc: body.relatedDoc } : {}),
        ...(body.evidenceRecord !== undefined ? { evidenceRecord: body.evidenceRecord } : {}),
      },
    });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "UPDATE_SOA",
      targetType: "SOA_CONTROL",
      targetId: id,
      detail: { controlCode: existing.controlCode, fields: Object.keys(body) },
    });

    res.json({ item });
  }),
);
