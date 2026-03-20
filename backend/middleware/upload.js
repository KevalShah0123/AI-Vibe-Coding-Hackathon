import fs from "fs";
import path from "path";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { UPLOAD_ROOT } from "../config/paths.js";

/**
 * Multipart upload for call audio (.mp3 / .wav) into UPLOAD_ROOT/<userId>/
 */
const storage = multer.diskStorage({
  destination(req, _file, cb) {
    const dir = path.join(UPLOAD_ROOT, String(req.user.id));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext || ".mp3"}`);
  },
});

const allowedMime = new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp3",
]);

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const okExt = ext === ".mp3" || ext === ".wav";
  const okMime = allowedMime.has(file.mimetype);
  if (okExt || okMime) cb(null, true);
  else cb(new Error("Only .mp3 and .wav files are allowed"));
}

const maxMb = Number(process.env.MAX_FILE_MB) || 50;

export const uploadAudio = multer({
  storage,
  limits: { fileSize: maxMb * 1024 * 1024 },
  fileFilter,
});
