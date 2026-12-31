import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { ApiError } from "../lib/http";

type Source = "body" | "query" | "params";

/**
 * Zod 검증 미들웨어.
 * - body/params: 파싱된 값으로 교체
 * - query: Express 4의 req.query는 getter일 수 있어 res.locals.query에 저장
 *   핸들러에서는 `res.locals.query as T`로 사용한다.
 */
export function validate(schema: ZodTypeAny, source: Source = "body") {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(
        new ApiError(
          400,
          "입력값이 올바르지 않습니다. 필수 항목과 형식을 확인해 주세요.",
          result.error.flatten(),
          "VALIDATION_ERROR",
        ),
      );
      return;
    }

    if (source === "query") {
      res.locals.query = result.data;
    } else {
      try {
        (req as unknown as Record<string, unknown>)[source] = result.data;
      } catch {
        // getter-only인 경우 locals에 보관
        res.locals[source] = result.data;
      }
    }
    next();
  };
}
