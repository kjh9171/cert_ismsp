import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ApiError } from "../lib/http";
import {
  cookieOptionsFor,
  signAccessToken,
  verifyPassword,
} from "../lib/auth";
import { config } from "../config";
import { requireAuth, currentUser } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { loginRateLimit } from "../middleware/rateLimit";
import { writeAudit } from "../lib/audit";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email("올바른 이메일 형식이 아닙니다.").max(200),
  password: z.string().min(1, "비밀번호를 입력해 주세요.").max(200),
});

function publicUser(u: {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    tenantId: u.tenantId,
  };
}

authRouter.post(
  "/login",
  loginRateLimit,
  validate(loginSchema, "body"),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { tenant: true },
    });

    // 사용자 존재 여부와 비밀번호 오류를 동일 메시지로 처리(계정 열거 방지)
    if (!user) {
      throw new ApiError(401, "이메일 또는 비밀번호가 올바르지 않습니다.");
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      await writeAudit({
        tenantId: user.tenantId,
        userId: user.id,
        action: "LOGIN_FAILED",
        targetType: "AUTH",
        detail: { email: normalizedEmail },
      });
      throw new ApiError(401, "이메일 또는 비밀번호가 올바르지 않습니다.");
    }

    const token = signAccessToken({
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role,
      email: user.email,
      name: user.name,
    });

    res.cookie(config.cookieName, token, cookieOptionsFor(req));

    await writeAudit({
      tenantId: user.tenantId,
      userId: user.id,
      action: "LOGIN_SUCCESS",
      targetType: "AUTH",
    });

    res.json({
      user: { ...publicUser(user), tenantName: user.tenant.name },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        bizNo: user.tenant.bizNo,
        certMode: user.tenant.certMode,
        isSpecialExemption: user.tenant.isSpecialExemption,
        projectStartDate: user.tenant.projectStartDate,
        targetWeeks: user.tenant.targetWeeks,
        retainerMonths: user.tenant.retainerMonths,
      },
    });
  }),
);

authRouter.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    await writeAudit({
      tenantId: user.tenantId,
      userId: user.sub,
      action: "LOGOUT",
      targetType: "AUTH",
    });
    res.clearCookie(config.cookieName, cookieOptionsFor(req));
    res.json({ ok: true });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = currentUser(req);
    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      include: { tenant: true },
    });
    if (!user) throw new ApiError(401, "사용자 정보를 찾을 수 없습니다.");

    res.json({
      user: { ...publicUser(user), tenantName: user.tenant.name },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        bizNo: user.tenant.bizNo,
        certMode: user.tenant.certMode,
        isSpecialExemption: user.tenant.isSpecialExemption,
        projectStartDate: user.tenant.projectStartDate,
        targetWeeks: user.tenant.targetWeeks,
        retainerMonths: user.tenant.retainerMonths,
      },
    });
  }),
);
