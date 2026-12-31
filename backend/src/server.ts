import { createApp } from "./app";
import { config } from "./config";
import { prisma } from "./lib/prisma";

const app = createApp();

const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`[certlab] API server listening on 0.0.0.0:${config.port} (${config.nodeEnv})`);
  console.log(`[certlab] CORS origins: ${config.corsOrigins.join(", ")}`);
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[certlab] ${signal} 수신, 종료 절차 시작...`);

  server.close(async () => {
    try {
      await prisma.$disconnect();
      console.log("[certlab] DB 연결 종료, 정상 종료.");
      process.exit(0);
    } catch (e) {
      console.error("[certlab] 종료 중 오류:", e);
      process.exit(1);
    }
  });

  // 10초 내 종료되지 않으면 강제 종료
  setTimeout(() => {
    console.error("[certlab] 강제 종료 타임아웃");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  console.error("[certlab] unhandledRejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[certlab] uncaughtException:", err);
  void shutdown("uncaughtException");
});
