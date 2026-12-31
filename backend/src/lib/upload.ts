import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { ALLOWED_UPLOAD_EXTENSIONS, config } from "../config";
import { ApiError } from "./http";

fs.mkdirSync(config.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => {
    // 경로 탐색 방지: 원본 파일명은 저장하지 않고 UUID + 검증된 확장자만 사용
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
): void {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
    cb(new ApiError(400, `허용되지 않은 파일 형식입니다. 허용 확장자: ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}`));
    return;
  }
  cb(null, true);
}

export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxUploadMb * 1024 * 1024,
    files: 1,
  },
}).single("file");

/** 업로드 디렉터리 내부의 안전한 절대 경로만 반환(경로 탐색 방지) */
export function resolveStoredPath(filePath: string): string {
  const base = path.resolve(config.uploadDir);
  // filePath는 UUID 파일명만 저장되지만 방어적으로 basename 처리
  const safeName = path.basename(filePath);
  const target = path.resolve(base, safeName);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new ApiError(400, "잘못된 파일 경로입니다.");
  }
  return target;
}
