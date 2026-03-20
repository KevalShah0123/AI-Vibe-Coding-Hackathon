import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { uploadAudio } from "../middleware/upload.js";
import {
  uploadCall,
  listCalls,
  getCall,
  streamCallAudio,
  deleteCall,
  transcribeCall,
  analyzeCall,
  getDashboard,
} from "../controllers/callController.js";

const router = Router();

router.use(protect);

/** Upload recording — multipart field: audio */
router.post("/upload", uploadAudio.single("audio"), uploadCall);

/** Dashboard aggregates */
router.get("/dashboard", getDashboard);

/** List and detail — register /calls/:id/audio before /calls/:id */
router.get("/calls", listCalls);
router.get("/calls/:id/audio", streamCallAudio);
router.delete("/calls/:id", deleteCall);
router.get("/calls/:id", getCall);

/** Transcription (OpenAI Whisper) */
router.post("/transcribe", transcribeCall);

/** LLM analysis on existing transcript */
router.post("/analyze", analyzeCall);

export default router;
