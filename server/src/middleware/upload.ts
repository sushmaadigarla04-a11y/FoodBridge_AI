import multer, { FileFilterCallback } from "multer";
import path from "path";
import fs from "fs";
import { Request } from "express";
import sharp from "sharp";

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp"];

// Magic byte signatures
const MAGIC_BYTES: Record<string, number[]> = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/webp": [0x52, 0x49, 0x46, 0x46], // RIFF header
};

/**
 * Validates that a buffer starts with the expected magic bytes for the given
 * MIME type.
 */
export function validateMagicBytes(
  buffer: Buffer,
  mime: string
): boolean {
  const expected = MAGIC_BYTES[mime];
  if (!expected) return false;

  if (buffer.length < expected.length) return false;

  return expected.every((byte, i) => buffer[i] === byte);
}

/**
 * Strips EXIF metadata from an image buffer using sharp.
 * Returns the processed buffer.
 */
export async function stripExif(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer).rotate().toBuffer();
}

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename(_req, file, cb) {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void {
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    cb(new Error("UPLOAD_INVALID_FILE_TYPE"));
    return;
  }

  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
  if (!allowedExts.includes(ext)) {
    cb(new Error("UPLOAD_INVALID_FILE_TYPE"));
    return;
  }

  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
});

export { UPLOADS_DIR };
