import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/http";
import { requireAuth, currentUser } from "../middleware/auth";
import { toDateOnly } from "../lib/csv";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const tenantId = user.tenantId;

    const [tenant, tasks, controls, checklist, documents, logs] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId } }),
      prisma.wbsTask.findMany({
        where: { tenantId },
        orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      }),
      prisma.soaControl.findMany({
        where: { tenantId },
        select: {
          id: true,
          domain: true,
          certScope: true,
          operatingStatus: true,
        },
      }),
      prisma.submissionChecklist.findMany({ where: { tenantId } }),
      prisma.document.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.auditLog.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    // ---- WBS ----
    const wbsCounts = {
      total: tasks.length,
      completed: 0,
      inProgress: 0,
      notStarted: 0,
      onHold: 0,
      progressSum: 0,
    };
    const phaseMap = new Map<
      string,
      {
        phase: string;
        order: number;
        total: number;
        completed: number;
        inProgress: number;
        notStarted: number;
        onHold: number;
        progressSum: number;
      }
    >();

    tasks.forEach((t, idx) => {
      wbsCounts.progressSum += t.progress;
      if (t.status === "COMPLETED") wbsCounts.completed += 1;
      else if (t.status === "IN_PROGRESS") wbsCounts.inProgress += 1;
      else if (t.status === "ON_HOLD") wbsCounts.onHold += 1;
      else wbsCounts.notStarted += 1;

      const key = t.phase;
      if (!phaseMap.has(key)) {
        phaseMap.set(key, {
          phase: key,
          order: idx,
          total: 0,
          completed: 0,
          inProgress: 0,
          notStarted: 0,
          onHold: 0,
          progressSum: 0,
        });
      }
      const p = phaseMap.get(key)!;
      p.total += 1;
      p.progressSum += t.progress;
      if (t.status === "COMPLETED") p.completed += 1;
      else if (t.status === "IN_PROGRESS") p.inProgress += 1;
      else if (t.status === "ON_HOLD") p.onHold += 1;
      else p.notStarted += 1;
    });

    const phases = [...phaseMap.values()]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        phase: p.phase,
        total: p.total,
        completed: p.completed,
        inProgress: p.inProgress,
        notStarted: p.notStarted,
        onHold: p.onHold,
        avgProgress: p.total ? Math.round(p.progressSum / p.total) : 0,
      }));

    const wbs = {
      total: wbsCounts.total,
      completed: wbsCounts.completed,
      inProgress: wbsCounts.inProgress,
      notStarted: wbsCounts.notStarted,
      onHold: wbsCounts.onHold,
      avgProgress: wbsCounts.total ? Math.round(wbsCounts.progressSum / wbsCounts.total) : 0,
      phases,
    };

    // ---- SoA ----
    const soa = {
      total: controls.length,
      y: 0,
      n: 0,
      na: 0,
      implementationRate: 0,
      byScope: {
        COMMON: { total: 0, y: 0, n: 0, na: 0 },
        ISMS: { total: 0, y: 0, n: 0, na: 0 },
        ISMS_P: { total: 0, y: 0, n: 0, na: 0 },
      } as Record<string, { total: number; y: number; n: number; na: number }>,
      domains: [] as Array<{ domain: string; total: number; y: number; n: number; na: number }>,
    };
    const domainMap = new Map<string, { domain: string; total: number; y: number; n: number; na: number }>();

    controls.forEach((c) => {
      if (c.operatingStatus === "Y") soa.y += 1;
      else if (c.operatingStatus === "N") soa.n += 1;
      else soa.na += 1;

      const scopeBucket = soa.byScope[c.certScope] ?? soa.byScope.COMMON;
      scopeBucket.total += 1;
      scopeBucket[c.operatingStatus === "Y" ? "y" : c.operatingStatus === "N" ? "n" : "na"] += 1;

      if (!domainMap.has(c.domain)) {
        domainMap.set(c.domain, { domain: c.domain, total: 0, y: 0, n: 0, na: 0 });
      }
      const d = domainMap.get(c.domain)!;
      d.total += 1;
      if (c.operatingStatus === "Y") d.y += 1;
      else if (c.operatingStatus === "N") d.n += 1;
      else d.na += 1;
    });
    soa.implementationRate = soa.total ? Math.round((soa.y / soa.total) * 100) : 0;
    soa.domains = [...domainMap.values()].sort((a, b) => a.domain.localeCompare(b.domain, "ko"));

    // ---- Checklist ----
    const required = checklist.filter((c) => c.category === "REQUIRED");
    const optional = checklist.filter((c) => c.category === "OPTIONAL");
    const ready = checklist.filter((c) => c.isReady).length;
    const requiredReady = required.filter((c) => c.isReady).length;
    const optionalReady = optional.filter((c) => c.isReady).length;
    const checklistSummary = {
      total: checklist.length,
      ready,
      rate: checklist.length ? Math.round((ready / checklist.length) * 100) : 0,
      requiredTotal: required.length,
      requiredReady,
      requiredRate: required.length ? Math.round((requiredReady / required.length) * 100) : 0,
      optionalTotal: optional.length,
      optionalReady,
    };

    // ---- Documents ----
    const now = new Date();
    const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    let expiringCount = 0;
    let overdueCount = 0;
    const documentsSummary = {
      total: documents.length,
      active: documents.filter((d) => d.status === "ACTIVE").length,
      draft: documents.filter((d) => d.status === "DRAFT").length,
      archived: documents.filter((d) => d.status === "ARCHIVED").length,
      expiringCount: 0,
      overdueCount: 0,
      recent: documents.slice(0, 6).map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        version: d.version,
        status: d.status,
        nextReviewDate: d.nextReviewDate ? toDateOnly(d.nextReviewDate) : null,
        createdAt: d.createdAt,
      })),
    };
    documents.forEach((d) => {
      if (!d.nextReviewDate) return;
      const review = new Date(d.nextReviewDate);
      if (review.getTime() < todayUtc.getTime()) {
        overdueCount += 1;
        expiringCount += 1;
      } else if (review.getTime() <= in30.getTime()) {
        expiringCount += 1;
      }
    });
    documentsSummary.expiringCount = expiringCount;
    documentsSummary.overdueCount = overdueCount;

    // ---- Audit logs ----
    const recentLogs = logs.map((l) => ({
      id: l.id,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      detail: l.detail,
      createdAt: l.createdAt,
      userName: l.user?.name ?? "시스템",
      userEmail: l.user?.email ?? null,
    }));

    res.json({
      tenant: tenant
        ? {
            id: tenant.id,
            name: tenant.name,
            certMode: tenant.certMode,
            isSpecialExemption: tenant.isSpecialExemption,
            projectStartDate: toDateOnly(tenant.projectStartDate),
            targetWeeks: tenant.targetWeeks,
            retainerMonths: tenant.retainerMonths,
          }
        : null,
      wbs,
      soa,
      checklist: checklistSummary,
      documents: documentsSummary,
      recentLogs,
    });
  }),
);
