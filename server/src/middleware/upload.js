import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import config from "../config.js";
import { HttpError } from "../utils.js";

fs.mkdirSync(config.uploadDir, { recursive: true });

export const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_req, _file, cb) => cb(null, `${crypto.randomUUID()}.pdf`), // random name, original name never used on disk
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    file.mimetype === "application/pdf" ? cb(null, true) : cb(new HttpError(400, "Only PDF files are allowed.")),
});

export const removeFile = (name) => name && fs.unlink(path.join(config.uploadDir, name), () => {});

// The mimetype comes from the client, so also check the file really starts with %PDF-
export function looksLikePdf(name) {
  try {
    const fd = fs.openSync(path.join(config.uploadDir, name), "r");
    const buf = Buffer.alloc(5);
    fs.readSync(fd, buf, 0, 5, 0);
    fs.closeSync(fd);
    return buf.toString() === "%PDF-";
  } catch {
    return false;
  }
}
