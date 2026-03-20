import fs from "fs";
import path from "path";
import { Call } from "../models/Call.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { resolveStoredPath } from "../config/paths.js";
import { transcribeAudioFile } from "../services/transcriptionService.js";
import { analyzeTranscript } from "../services/analysisService.js";

function isStale(updatedAt, staleMs) {
  const updated = updatedAt ? new Date(updatedAt).getTime() : 0;
  return updated > 0 && Date.now() - updated > staleMs;
}

/** POST /api/upload — multipart field name: audio */
export const uploadCall = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ message: 'No audio file uploaded. Use field name "audio".' });
  }

  let call = await Call.create({
    user: req.user.id,
    storedFilename: req.file.filename,
    originalFilename: req.file.originalname,
    mimeType: req.file.mimetype || "audio/mpeg",
    status: "pending",
  });

  call.audioUrl = `/api/calls/${call._id}/audio`;
  await call.save();

  res.status(201).json({ call });
});

/** GET /api/calls — query: page (default 1), limit (default 10, max 100) */
export const listCalls = asyncHandler(async (req, res) => {
  const rawPage = parseInt(String(req.query.page), 10);
  const rawLimit = parseInt(String(req.query.limit), 10);
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = Math.min(
    100,
    Math.max(
      1,
      Number.isFinite(rawLimit) && rawLimit >= 1 ? rawLimit : 10,
    ),
  );
  const filter = { user: req.user.id };
  const total = await Call.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const calls = await Call.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  res.json({
    calls,
    total,
    page,
    limit,
    totalPages,
  });
});

/** GET /api/calls/:id */
export const getCall = asyncHandler(async (req, res) => {
  const call = await Call.findOne({
    _id: req.params.id,
    user: req.user.id,
  }).lean();
  if (!call) {
    return res.status(404).json({ message: "Call not found" });
  }
  res.json(call);
});

/**
 * GET /api/calls/:id/audio — stream file (use Axios blob on the client; <audio> cannot set Bearer)
 */
export const streamCallAudio = asyncHandler(async (req, res) => {
  const call = await Call.findOne({ _id: req.params.id, user: req.user.id });
  if (!call) {
    return res.status(404).json({ message: "Call not found" });
  }
  const absPath = resolveStoredPath(call.user.toString(), call.storedFilename);
  if (!fs.existsSync(absPath)) {
    return res.status(404).json({ message: "Audio file not found on server" });
  }
  res.setHeader("Content-Type", call.mimeType || "audio/mpeg");
  res.setHeader("Accept-Ranges", "bytes");
  res.sendFile(absPath);
});

/**
 * DELETE /api/calls/:id — remove DB row and audio file on disk (if present)
 */
export const deleteCall = asyncHandler(async (req, res) => {
  const call = await Call.findOne({
    _id: req.params.id,
    user: req.user.id,
  });
  if (!call) {
    return res.status(404).json({ message: "Call not found" });
  }

  const absPath = resolveStoredPath(call.user.toString(), call.storedFilename);
  try {
    if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  } catch (err) {
    console.error("[deleteCall] Could not remove file:", err.message);
  }

  await Call.deleteOne({ _id: call._id });
  res.json({ message: "Call deleted", id: String(call._id) });
});

/**
 * POST /api/transcribe — body: { callId, force?: boolean }
 * Whisper transcription only; status → transcribed
 */
export const transcribeCall = asyncHandler(async (req, res) => {
  const { callId, force } = req.body;
  if (!callId) {
    return res.status(400).json({ message: "callId is required" });
  }

  const call = await Call.findOne({ _id: callId, user: req.user.id });
  if (!call) {
    return res.status(404).json({ message: "Call not found" });
  }

  const staleMs = Number(process.env.STALE_ANALYSIS_MS) || 5 * 60 * 1000;
  const stale = isStale(call.updatedAt, staleMs);

  if (call.status === "transcribing" && !force && !stale) {
    return res.status(409).json({
      message:
        "Transcription already in progress. Wait or pass force: true if stuck.",
      call,
    });
  }

  if (call.status === "analyzing" && !force && !stale) {
    return res.status(409).json({
      message:
        "Analysis in progress. Wait for it to finish or pass force: true.",
      call,
    });
  }

  if (
    call.status === "transcribed" &&
    call.transcript?.trim() &&
    !force
  ) {
    return res.status(400).json({
      message: "Already transcribed. Pass force: true to re-run Whisper.",
      call,
    });
  }

  if (call.status === "completed" && !force) {
    return res.status(400).json({
      message:
        "Call already analyzed. Pass force: true to re-transcribe (clears prior analysis fields).",
      call,
    });
  }

  const absPath = resolveStoredPath(call.user.toString(), call.storedFilename);
  if (!fs.existsSync(absPath)) {
    call.status = "failed";
    call.errorMessage = "Audio file missing on disk";
    await call.save();
    return res.status(400).json({ message: call.errorMessage, call });
  }

  const startTime = Date.now();
  const formatElapsed = (ms) => `${(ms / 1000).toFixed(1)}s`;

  try {
    call.status = "transcribing";
    call.errorMessage = "";
    if (force) {
      call.transcript = "";
      call.summary = "";
      call.aiNotes = "";
      call.positiveObservations = [];
      call.negativeObservations = [];
      call.keywords = [];
      call.actionItems = [];
    }
    await call.save();

    console.log(`[transcribe] Call ${callId} | ${path.basename(absPath)}`);

    const transcribeStart = Date.now();
    const { text, durationSeconds } = await transcribeAudioFile(
      absPath,
      transcribeStart,
    );
    const transcribeElapsed = Date.now() - transcribeStart;

    call.transcript = text;
    if (durationSeconds) call.duration = durationSeconds;
    call.status = "transcribed";
    await call.save();

    console.log(
      `[transcribe] Done in ${formatElapsed(transcribeElapsed)} | ${text.length} chars | total ${formatElapsed(Date.now() - startTime)}`,
    );

    res.json({ call, provider: "transcribe" });
  } catch (err) {
    console.error(`[transcribe] Failed: ${err.message}`);
    call.status = "failed";
    call.errorMessage = err.message || "Transcription failed";
    await call.save();
    res.status(500).json({ message: call.errorMessage, call });
  }
});

/**
 * POST /api/analyze — body: { callId, force?: boolean }
 * LLM analysis on existing transcript; status → completed
 */
export const analyzeCall = asyncHandler(async (req, res) => {
  const { callId, force } = req.body;
  if (!callId) {
    return res.status(400).json({ message: "callId is required" });
  }

  const call = await Call.findOne({ _id: callId, user: req.user.id });
  if (!call) {
    return res.status(404).json({ message: "Call not found" });
  }

  const staleMs = Number(process.env.STALE_ANALYSIS_MS) || 5 * 60 * 1000;
  const stale = isStale(call.updatedAt, staleMs);

  if (!call.transcript?.trim()) {
    return res.status(400).json({
      message: "No transcript. POST /api/transcribe with this callId first.",
      call,
    });
  }

  if (["transcribing"].includes(call.status) && !force && !stale) {
    return res.status(409).json({
      message:
        "Transcription still running. Wait or pass force: true if stuck.",
      call,
    });
  }

  if (call.status === "analyzing" && !force && !stale) {
    return res.status(409).json({
      message:
        "Analysis already in progress. Wait or pass force: true if stuck.",
      call,
    });
  }

  if (call.status === "completed" && !force) {
    return res.status(400).json({
      message:
        "Call already analyzed. Pass force: true to re-run the LLM step.",
      call,
    });
  }

  const startTime = Date.now();
  const formatElapsed = (ms) => `${(ms / 1000).toFixed(1)}s`;

  try {
    call.status = "analyzing";
    call.errorMessage = "";
    await call.save();

    console.log("\n" + "=".repeat(60));
    console.log(`[analyze] Call ${callId} | LLM | ${call.transcript.length} chars`);
    console.log(`[analyze] Started ${new Date().toLocaleTimeString()}`);
    console.log("=".repeat(60));

    const analyzeStart = Date.now();
    const analysis = await analyzeTranscript(
      call.transcript,
      call.duration,
      analyzeStart,
    );
    const analyzeElapsed = Date.now() - analyzeStart;

    call.summary = analysis.summary;
    call.sentiment = analysis.sentiment;
    call.score = analysis.score;
    call.talkTimeAgent = analysis.talkTimeAgent;
    call.talkTimeCustomer = analysis.talkTimeCustomer;
    call.keywords = analysis.keywords;
    call.actionItems = analysis.actionItems;
    call.positiveObservations = analysis.positiveObservations || [];
    call.negativeObservations = analysis.negativeObservations || [];
    call.aiNotes = analysis.aiNotes || "";
    call.questionnaireResults = analysis.questionnaireResults;
    call.agentScores = analysis.agentScores;
    if (!call.duration && analysis.durationFallback) {
      call.duration = analysis.durationFallback;
    }
    call.status = "completed";
    await call.save();

    console.log(
      `[analyze] Done in ${formatElapsed(analyzeElapsed)} | ${analysis.provider} | score ${analysis.score}/10`,
    );
    console.log(
      `[analyze] Total step ${formatElapsed(Date.now() - startTime)}`,
    );
    console.log("=".repeat(60) + "\n");

    res.json({ call, aiProvider: analysis.provider });
  } catch (err) {
    console.error(`[analyze] Failed: ${err.message}`);
    call.status = "failed";
    call.errorMessage = err.message || "Analysis failed";
    await call.save();
    res.status(500).json({ message: call.errorMessage, call });
  }
});

/** GET /api/dashboard — aggregates for completed calls */
export const getDashboard = asyncHandler(async (req, res) => {
  const completed = await Call.find({
    user: req.user.id,
    status: "completed",
  }).lean();

  const totalCallsProcessed = completed.length;
  let sentimentSplit = { positive: 0, neutral: 0, negative: 0 };
  let scoreSum = 0;
  let durationSum = 0;
  const keywordCounts = new Map();
  let totalActionItems = 0;

  for (const c of completed) {
    if (c.sentiment && sentimentSplit[c.sentiment] !== undefined) {
      sentimentSplit[c.sentiment] += 1;
    }
    scoreSum += Number(c.score) || 0;
    durationSum += Number(c.duration) || 0;
    totalActionItems += (c.actionItems || []).length;
    for (const kw of c.keywords || []) {
      const key = String(kw).toLowerCase().trim();
      if (!key) continue;
      keywordCounts.set(key, (keywordCounts.get(key) || 0) + 1);
    }
  }

  const avgScore = totalCallsProcessed ? scoreSum / totalCallsProcessed : 0;
  const avgDurationSeconds = totalCallsProcessed
    ? durationSum / totalCallsProcessed
    : 0;

  const topKeywords = [...keywordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([keyword, count]) => ({ keyword, count }));

  const allCalls = await Call.countDocuments({ user: req.user.id });

  res.json({
    totalCallsProcessed,
    totalCallsUploaded: allCalls,
    sentimentSplit,
    averageCallScore: Math.round(avgScore * 10) / 10,
    averageCallDurationSeconds: Math.round(avgDurationSeconds),
    topKeywords,
    totalActionItems,
  });
});
