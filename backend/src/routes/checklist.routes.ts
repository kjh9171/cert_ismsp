import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ApiError, assertUuid } from "../lib/http";
import { requireAuth, requireWrite, currentUser } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { writeAudit } from "../lib/audit";

export const checklistRouter = Router();

checklistRouter.use(requireAuth);

const patchSchema = z
  .object({
    isReady: z.coerce.boolean().optional(),
    conditionNote: z.string().max(2000).optional(),
    linkedDocumentId: z.string().uuid().nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "변경할 필드가 없습니다." });

checklistRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const items = await prisma.submissionChecklist.findMany({
      where: { tenantId: user.tenantId },
      orderBy: [{ category: "asc" }, { docCode: "asc" }],
      include: {
        linkedDocument: {
          select: { id: true, title: true, version: true, originalFileName: true },
        },
      },
    });
    res.json({ items });
  }),
);

checklistRouter.patch(
  "/:id",
  requireWrite,
  validate(patchSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const id = assertUuid(req.params.id);
    const body = req.body as z.infer<typeof patchSchema>;

    const existing = await prisma.submissionChecklist.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing) throw new ApiError(404, "체크리스트 항목을 찾을 수 없습니다.");

    // 연결 문서가 같은 테넌트 소속인지 검증(IDOR 방지)
    if (body.linkedDocumentId) {
      const doc = await prisma.document.findFirst({
        where: { id: body.linkedDocumentId, tenantId: user.tenantId },
        select: { id: true },
      });
      if (!doc) throw new ApiError(400, "연결할 문서를 찾을 수 없습니다.");
    }

    const item = await prisma.submissionChecklist.update({
      where: { id },
      data: {
        ...(body.isReady !== undefined ? { isReady: body.isReady } : {}),
        ...(body.conditionNote !== undefined ? { conditionNote: body.conditionNote } : {}),
        ...(body.linkedDocumentId !== undefined
          ? { linkedDocumentId: body.linkedDocumentId }
          : {}),
      },
      include: {
        linkedDocument: {
          select: { id: true, title: true, version: true, originalFileName: true },
        },
      },
    });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "UPDATE_CHECKLIST",
      targetType: "SUBMISSION_CHECKLIST",
      targetId: id,
      detail: { docCode: existing.docCode, ...body },
    });

    res.json({ item });
  }),
);
