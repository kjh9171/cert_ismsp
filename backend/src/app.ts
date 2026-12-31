import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "./config";
import { errorHandler, notFoundHandler } from "./lib/http";
import { apiRateLimit } from "./middleware/rateLimit";
import { authRouter } from "./routes/auth.routes";
import { dashboardRouter } from "./routes/dashboard.routes";
import { wbsRouter } from "./routes/wbs.routes";
import { applicationRouter } from "./routes/application.routes";
import { checklistRouter } from "./routes/checklist.routes";
import { soaRouter } from "./routes/soa.routes";
import { documentRouter } from "./routes/document.routes";

export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");
  // nginx 프록시 뒤에서도 실제 프로토콜/IP 인식
  app.set("trust proxy", 1);

  app.use(
    cors({
      origin(origin, callback) {
        // 동일 출처(curl/서버 간) 요청은 origin이 없을 수 있음
        if (!origin) return callback(null, true);
        if (config.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`CORS 차단된 Origin: ${origin}`));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(cookieParser());

  // 기본 보안 헤더(Helmet 대신 최소 구성)
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
    next();
  });

  // API 전역 레이트 리미트(로그인은 라우터에서 더 엄격하게 적용)
  app.use("/api/v1", apiRateLimit);

  // 헬스체크(인증 불필요)
  app.get("/api/v1/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "certlab-ismsp-backend",
      time: new Date().toISOString(),
    });
  });

  // API 라우트
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/dashboard", dashboardRouter);
  app.use("/api/v1/wbs", wbsRouter);
  app.use("/api/v1/application", applicationRouter);
  app.use("/api/v1/checklist", checklistRouter);
  app.use("/api/v1/soa", soaRouter);
  app.use("/api/v1/documents", documentRouter);

  // API 외 경로는 404 JSON
  app.use("/api", notFoundHandler);
  app.use(notFoundHandler);

  app.use(errorHandler);

  return app;
}
