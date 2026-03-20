import mongoose from "mongoose";
import { QUESTIONNAIRE_KEYS } from "../../shared/salesQuestionnaire.js";

/** Pipeline stages persisted on each uploaded recording */
export const CALL_STATUSES = [
  "pending",
  "transcribing",
  "transcribed",
  "analyzing",
  "completed",
  "failed",
];

export const SENTIMENTS = ["positive", "neutral", "negative"];

const questionnaireFields = Object.fromEntries(
  QUESTIONNAIRE_KEYS.map((k) => [k, { type: Boolean, default: false }]),
);
const questionnaireSchema = new mongoose.Schema(questionnaireFields, {
  _id: false,
});

const agentScoresSchema = new mongoose.Schema(
  {
    communicationClarity: { type: Number, min: 1, max: 10 },
    politeness: { type: Number, min: 1, max: 10 },
    businessKnowledge: { type: Number, min: 1, max: 10 },
    problemHandling: { type: Number, min: 1, max: 10 },
    listeningAbility: { type: Number, min: 1, max: 10 },
  },
  { _id: false },
);

const callSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    /** Client-facing relative URL to stream audio (requires JWT via blob fetch) */
    audioUrl: { type: String, default: "" },
    /** Filename on disk under UPLOAD_DIR (no directory traversal) */
    storedFilename: { type: String, required: true },
    originalFilename: { type: String, default: "" },
    mimeType: { type: String, default: "audio/mpeg" },
    transcript: { type: String, default: "" },
    summary: { type: String, default: "" },
    sentiment: {
      type: String,
      enum: SENTIMENTS,
      default: "neutral",
    },
    /** Overall call quality score 0–10 */
    score: { type: Number, min: 0, max: 10, default: 0 },
    /** Duration in seconds (from metadata or analysis) */
    duration: { type: Number, min: 0, default: 0 },
    talkTimeAgent: { type: Number, min: 0, max: 100, default: 0 },
    talkTimeCustomer: { type: Number, min: 0, max: 100, default: 0 },
    keywords: [{ type: String }],
    actionItems: [{ type: String }],
    positiveObservations: [{ type: String }],
    negativeObservations: [{ type: String }],
    /** Coaching narrative: summary + suggestions */
    aiNotes: { type: String, default: "" },
    questionnaireResults: { type: questionnaireSchema, default: () => ({}) },
    agentScores: { type: agentScoresSchema, default: () => ({}) },
    status: {
      type: String,
      enum: CALL_STATUSES,
      default: "pending",
      index: true,
    },
    errorMessage: { type: String, default: "" },
  },
  { timestamps: true },
);

export const Call = mongoose.model("Call", callSchema);
