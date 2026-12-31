import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ApiError, assertUuid } from "../lib/http";
import { requireAuth, requireWrite, currentUser } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { writeAudit } from "../lib/audit";
import { uploadSingle, resolveStoredPath } from "../lib/upload";
import { toDateOnly, parseDateOnlySafe } from "../lib/date";

export const documentRouter = Router();

documentRouter.use(requireAuth);

const listQuerySchema = z.object({
  category: z
    .enum(["POLICY", "GUIDELINE", "PROCEDURE", "RECORD", "EVIDENCE"])
    .optional(),
  q: z.string().max(200).optional(),
});

const createSchema = z.object({
  category: z.enum(["POLICY", "GUIDELINE", "PROCEDURE", "RECORD", "EVIDENCE"]),
  title: z.string().min(1, "문서명을 입력해 주세요.").max(300),
  version: z.string().max(50).optional().default("1.0"),
  certScope: z.enum(["COMMON", "ISMS", "ISMS_P"]).optional().default("COMMON"),
  owner: z.string().max(200).optional().default(""),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional().default("ACTIVE"),
  nextReviewDate: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .optional()
    .transform((v) => (v ? v : null)),
});

// 문서 목록
documentRouter.get(
  "/",
  validate(listQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const q = (res.locals.query ?? {}) as z.infer<typeof listQuerySchema>;

    const where: Record<string, unknown> = { tenantId: user.tenantId };
    if (q.category) where.category = q.category;
    if (q.q && q.q.trim()) {
      const term = q.q.trim();
      where.OR = [
        { title: { contains: term, mode: "insensitive" } },
        { originalFileName: { contains: term, mode: "insensitive" } },
        { owner: { contains: term, mode: "insensitive" } },
        { version: { contains: term, mode: "insensitive" } },
      ];
    }

    const documents = await prisma.document.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { uploadedBy: { select: { name: true } } },
    });

    res.json({
      documents: documents.map((d) => ({
        ...d,
        nextReviewDate: d.nextReviewDate ? toDateOnly(d.nextReviewDate) : null,
      })),
    });
  }),
);

// 문서 업로드/메타데이터 생성 (multipart/form-data)
documentRouter.post(
  "/",
  requireWrite,
  uploadSingle,
  validate(createSchema, "body"),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const body = req.body as z.infer<typeof createSchema>;
    const file = req.file;

    const doc = await prisma.document.create({
      data: {
        tenantId: user.tenantId,
        category: body.category,
        title: body.title,
        version: body.version || "1.0",
        certScope: body.certScope,
        owner: body.owner ?? "",
        status: body.status,
        nextReviewDate: body.nextReviewDate ? parseDateOnlySafe(body.nextReviewDate) : null,
        filePath: file?.filename ?? null,
        originalFileName: file?.originalname ?? null,
        mimeType: file?.mimetype ?? null,
        uploadedById: user.sub,
      },
    });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: file ? "UPLOAD_DOC" : "CREATE_DOC",
      targetType: "DOCUMENT",
      targetId: doc.id,
      detail: { title: doc.title, category: doc.category, fileName: doc.originalFileName },
    });

    res.status(201).json({ document: doc });
  }),
);

// 다운로드 (tenant 스코프 + 경로 검증 + attachment)
documentRouter.get(
  "/:id/download",
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const id = assertUuid(req.params.id);

    const doc = await prisma.document.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!doc) throw new ApiError(404, "문서를 찾을 수 없습니다.");
    if (!doc.filePath) throw new ApiError(400, "이 문서에 첨부된 파일이 없습니다.");

    const absPath = resolveStoredPath(doc.filePath);
    if (!fs.existsSync(absPath)) {
      throw new ApiError(404, "저장된 파일이 존재하지 않습니다(볼륨 유실). 관리자에게 문의하세요.");
    }

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "DOWNLOAD_DOC",
      targetType: "DOCUMENT",
      targetId: doc.id,
      detail: { title: doc.title, fileName: doc.originalFileName },
    });

    const downloadName =
      doc.originalFileName || `${doc.title}${path.extname(doc.filePath) || ""}`;
    // res.download는 Content-Disposition: attachment 와 UTF-8 filename* 를 자동 설정
    res.download(absPath, downloadName);
  }),
);

// 삭제 (메타데이터 + 저장 파일)
documentRouter.delete(
  "/:id",
  requireWrite,
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const id = assertUuid(req.params.id);

    const doc = await prisma.document.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!doc) throw new ApiError(404, "문서를 찾을 수 없습니다.");

    if (doc.filePath) {
      try {
        fs.unlinkSync(resolveStoredPath(doc.filePath));
      } catch (e) {
        console.warn("[documents] 파일 삭제 실패(계속 진행):", e);
      }
    }

    await prisma.document.delete({ where: { id } });

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "DELETE_DOC",
      targetType: "DOCUMENT",
      targetId: id,
      detail: { title: doc.title, fileName: doc.originalFileName },
    });

    res.json({ ok: true });
  }),
);
