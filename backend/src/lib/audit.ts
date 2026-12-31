import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface AuditInput {
  tenantId: string;
  userId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  detail?: Prisma.InputJsonValue | null;
}

/**
 * 감사 로그 기록.
 * 감사 로그 실패가 본 작업(트랜잭션 응답)을 깨지 않도록 예외를 삼킨다.
 */
export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId ?? null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        detail: (input.detail ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (e) {
    console.error("[audit] 감사 로그 기록 실패:", e);
  }
}
