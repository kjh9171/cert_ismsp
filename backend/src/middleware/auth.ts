import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { config } from "../config";
import { verifyAccessToken, type TokenClaims } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { ApiError } from "../lib/http";

export interface AuthUser extends TokenClaims {
  /** DB에서 다시 조회한 최신 사용자명 */
  name: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[config.cookieName];
  if (typeof cookieToken === "string" && cookieToken.length > 0) return cookieToken;

  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    const t = header.slice("Bearer ".length).trim();
    if (t) return t;
  }
  return null;
}

/** JWT 검증 + DB 사용자/테넌트 재조회(폐기된 사용자 차단) */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new ApiError(401, "인증이 필요합니다. 다시 로그인해 주세요.");
    }

    let claims: TokenClaims;
    try {
      claims = verifyAccessToken(token);
    } catch {
      throw new ApiError(401, "로그인 세션이 만료되었거나 유효하지 않습니다.");
    }

    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      select: { id: true, tenantId: true, email: true, name: true, role: true },
    });

    if (!user || user.tenantId !== claims.tenantId) {
      throw new ApiError(401, "사용자 정보를 확인할 수 없습니다.");
    }

    req.user = {
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role,
      email: user.email,
      name: user.name,
    };
    next();
  } catch (e) {
    next(e);
  }
}

/** 읽기 전용 역할(AUDITOR)의 변경 요청 차단 */
export function requireWrite(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new ApiError(401, "인증이 필요합니다."));
    return;
  }
  if (req.user.role === "AUDITOR") {
    next(new ApiError(403, "읽기 전용 심사원 계정은 변경 작업을 수행할 수 없습니다."));
    return;
  }
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, "인증이 필요합니다."));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, "이 작업을 수행할 권한이 없습니다."));
      return;
    }
    next();
  };
}

/** 핸들러에서 인증 사용자를 안전하게 꺼내기 */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new ApiError(401, "인증 정보가 없습니다.");
  return req.user;
}
