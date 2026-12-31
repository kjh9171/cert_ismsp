import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Request } from "express";
import type { Role } from "@prisma/client";
import { config } from "../config";

export interface TokenClaims {
  sub: string;
  tenantId: string;
  role: Role;
  email: string;
  name: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signAccessToken(claims: TokenClaims): string {
  return jwt.sign(
    {
      tenantId: claims.tenantId,
      role: claims.role,
      email: claims.email,
      name: claims.name,
    },
    config.jwtSecret,
    { subject: claims.sub, expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"] },
  );
}

export function verifyAccessToken(token: string): TokenClaims {
  const decoded = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
  if (!decoded.sub || !decoded.tenantId || !decoded.role) {
    throw new jwt.JsonWebTokenError("invalid token claims");
  }
  return {
    sub: decoded.sub,
    tenantId: decoded.tenantId,
    role: decoded.role as Role,
    email: String(decoded.email ?? ""),
    name: String(decoded.name ?? ""),
  };
}

export const authCookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: config.cookieSecure,
  path: "/",
  maxAge: 12 * 60 * 60 * 1000,
};

/**
 * 요청별 쿠키 옵션.
 * - COOKIE_SECURE=true 강제 또는
 * - 신뢰 프록시(nginx/Cloudflare Tunnel)가 전달한 X-Forwarded-Proto가 https(req.secure)인 경우
 *   Secure 쿠키를 발급한다. 로컬 HTTP 접속에서는 Secure 없이 발급되어 localhost 개발도 유지된다.
 */
export function cookieOptionsFor(req: Request) {
  return {
    ...authCookieOptions,
    secure: config.cookieSecure || req.secure === true,
  };
}
