import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../lib/http";

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * 단일 백엔드 컨테이너용 인메모리 고정 윈도우 레이트 리미터.
 * 다중 인스턴스/수평 확장 시 Redis 기반 저장소로 교체해야 한다(현재 배포는 단일 컨테이너).
 */
export function createRateLimit(options: {
  windowMs: number;
  max: number;
  keyPrefix: string;
  /** 키에 이메일 등 추가 식별자를 붙일지 여부(로그인용) */
  includeEmail?: boolean;
}) {
  const buckets = new Map<string, Bucket>();

  // 만료 버킷 주기 정리
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, 5 * 60 * 1000);
  // 프로세스 종료를 막지 않도록 타이머 unref
  if (typeof timer.unref === "function") timer.unref();

  return function rateLimit(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();

    // Cloudflare Tunnel 환경에서는 CF-Connecting-IP가 실제 방문자 IP
    const cfIp = req.headers["cf-connecting-ip"];
    const forwarded = req.headers["x-forwarded-for"];
    const firstForwarded =
      typeof forwarded === "string" && forwarded.length > 0
        ? forwarded.split(",")[0]?.trim()
        : undefined;
    const ip =
      (typeof cfIp === "string" && cfIp.trim()) ||
      firstForwarded ||
      req.ip ||
      req.socket.remoteAddress ||
      "unknown";

    let emailPart = "";
    if (options.includeEmail) {
      const email = req.body?.email;
      emailPart = typeof email === "string" ? `:${email.trim().toLowerCase().slice(0, 120)}` : "";
    }
    const key = `${options.keyPrefix}:${ip}${emailPart}`;

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    if (bucket.count > options.max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfter));
      next(
        new ApiError(
          429,
          `요청이 너무 많습니다. ${Math.ceil(options.windowMs / 60000)}분 후 다시 시도해 주세요.`,
          { retryAfter },
          "RATE_LIMITED",
        ),
      );
      return;
    }

    next();
  };
}

/** 로그인: IP+이메일 기준 10분 12회(무차별 대입/자격 증명 스터핑 완화) */
export const loginRateLimit = createRateLimit({
  windowMs: 10 * 60 * 1000,
  max: 12,
  keyPrefix: "login",
  includeEmail: true,
});

/** 전체 API: IP 기준 10분 600회(일반 사용에 충분한 넉넉한 한도) */
export const apiRateLimit = createRateLimit({
  windowMs: 10 * 60 * 1000,
  max: 600,
  keyPrefix: "api",
});
