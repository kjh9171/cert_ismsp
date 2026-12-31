import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

/** 정상 흐름에서 의도적으로 발생시키는 HTTP 오류 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown> | unknown;

/** async 라우트의 예외를 에러 핸들러로 전달 */
export function asyncHandler(fn: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/** UUID 형식 검증 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertUuid(value: string, field = "id"): string {
  if (!UUID_RE.test(value)) {
    throw new ApiError(400, `유효하지 않은 ${field} 형식입니다.`);
  }
  return value;
}

interface ErrorWithCode {
  code?: string;
  name?: string;
  message?: string;
  meta?: unknown;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ApiError) {
    res.status(err.status).json({
      error: {
        code: err.code ?? `HTTP_${err.status}`,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "입력값 검증에 실패했습니다.",
        details: err.flatten(),
      },
    });
    return;
  }

  const e = err as ErrorWithCode;

  // CORS 허용 목록 밖 Origin
  if (e?.message && e.message.startsWith("CORS")) {
    res.status(403).json({
      error: { code: "CORS_FORBIDDEN", message: "허용되지 않은 Origin입니다." },
    });
    return;
  }

  // Prisma
  if (e?.code === "P2002") {
    res.status(409).json({
      error: { code: "DUPLICATE", message: "이미 존재하는 데이터입니다(고유 제약 위반).", details: e.meta },
    });
    return;
  }
  if (e?.code === "P2025") {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "대상 데이터를 찾을 수 없습니다." } });
    return;
  }

  // Multer
  if (e?.name === "MulterError") {
    const message =
      e.code === "LIMIT_FILE_SIZE"
        ? "파일 크기가 제한을 초과했습니다."
        : `파일 업로드 오류: ${e.message ?? e.code}`;
    res.status(400).json({ error: { code: "UPLOAD_ERROR", message } });
    return;
  }

  console.error("[error] 처리되지 않은 오류:", err);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    },
  });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: { code: "ROUTE_NOT_FOUND", message: "요청한 API 경로를 찾을 수 없습니다." } });
}
