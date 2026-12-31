import { Router } from "express";
import { z } from "zod";
import { AuditType, CertMode } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { requireAuth, requireWrite, currentUser } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { writeAudit } from "../lib/audit";

export const applicationRouter = Router();

applicationRouter.use(requireAuth);

const applicationSchema = z.object({
  companyName: z.string().max(200).optional().default(""),
  bizNo: z.string().max(50).optional().default(""),
  ceoName: z.string().max(100).optional().default(""),
  phone: z.string().max(50).optional().default(""),
  address: z.string().max(300).optional().default(""),
  email: z.string().max(200).optional().default(""),
  auditType: z.enum(["INITIAL", "SURVEILLANCE", "RENEWAL"]).optional(),
  scopeName: z.string().max(2000).optional().default(""),
  personalInfoCount: z.string().max(200).optional().default(""),
  isSpecialExemption: z.coerce.boolean().optional(),
  certCount: z.coerce.number().int().min(1).max(1000).optional(),
  totalStaff: z.coerce.number().int().min(0).max(1_000_000).optional(),
  dupStaff: z.coerce.number().int().min(0).max(1_000_000).optional(),
  totalSystems: z.coerce.number().int().min(0).max(1_000_000).optional(),
  dupSystems: z.coerce.number().int().min(0).max(1_000_000).optional(),
  // Tenant 소유 인증 모드(신청서 테이블에는 없는 필드)
  certMode: z.enum(["SINGLE", "MULTI"]).optional(),
});

async function loadOrCreate(tenantId: string) {
  let app = await prisma.certApplication.findUnique({ where: { tenantId } });
  if (!app) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    app = await prisma.certApplication.create({
      data: {
        tenantId,
        companyName: tenant?.name ?? "",
        bizNo: tenant?.bizNo ?? "",
      },
    });
  }
  return app;
}

applicationRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const [application, tenant] = await Promise.all([
      loadOrCreate(user.tenantId),
      prisma.tenant.findUnique({ where: { id: user.tenantId } }),
    ]);
    res.json({ application, tenant: tenant ? { certMode: tenant.certMode, isSpecialExemption: tenant.isSpecialExemption } : null });
  }),
);

applicationRouter.put(
  "/",
  requireWrite,
  validate(applicationSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const body = req.body as z.infer<typeof applicationSchema>;

    // 중복 수가 전체 수를 초과하지 않도록 서버 측 보정/검증
    if (body.dupStaff !== undefined && body.totalStaff !== undefined && body.dupStaff > body.totalStaff) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "중복 인원은 전체 인원보다 클 수 없습니다.",
        },
      });
      return;
    }
    if (body.dupSystems !== undefined && body.totalSystems !== undefined && body.dupSystems > body.totalSystems) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "중복 시스템 수는 전체 시스템 수보다 클 수 없습니다.",
        },
      });
      return;
    }

    const { certMode, ...appFields } = body;

    const application = await prisma.certApplication.upsert({
      where: { tenantId: user.tenantId },
      create: {
        tenantId: user.tenantId,
        ...appFields,
        auditType: (appFields.auditType ?? AuditType.INITIAL) as AuditType,
      },
      update: {
        ...appFields,
        ...(appFields.auditType ? { auditType: appFields.auditType as AuditType } : {}),
      },
    });

    const tenant = await prisma.tenant.update({
      where: { id: user.tenantId },
      data: {
        ...(certMode ? { certMode: certMode as CertMode } : {}),
        ...(body.isSpecialExemption !== undefined
          ? { isSpecialExemption: body.isSpecialExemption }
          : {}),
      },
    });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "UPDATE_APPLICATION",
      targetType: "CERT_APPLICATION",
      targetId: application.id,
      detail: { certMode, isSpecialExemption: body.isSpecialExemption },
    });

    res.json({
      application,
      tenant: { certMode: tenant.certMode, isSpecialExemption: tenant.isSpecialExemption },
    });
  }),
);
