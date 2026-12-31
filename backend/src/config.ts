import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

function csvList(value: string | undefined, fallback: string[]): string[] {
  if (!value) return fallback;
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: (process.env.NODE_ENV ?? "development") === "production",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgresql://certlab:certlab@localhost:5432/certlab_ismsp?schema=public",
  jwtSecret:
    process.env.JWT_SECRET ??
    "dev-only-insecure-jwt-secret-change-me-in-production-0123456789",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "12h",
  cookieName: "certlab_token",
  cookieSecure: process.env.COOKIE_SECURE === "true",
  corsOrigins: csvList(process.env.CORS_ORIGIN, [
    "http://localhost:3000",
    "http://localhost:5173",
  ]),
  uploadDir: process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(process.cwd(), "uploads"),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB ?? 20),
};

export const ALLOWED_UPLOAD_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".xlsx",
  ".hwp",
  ".png",
  ".jpg",
  ".jpeg",
] as const;
