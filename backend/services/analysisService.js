import OpenAI from "openai";
import {
  normalizeQuestionnaireResults,
  questionnaireDefinitionsForPrompt,
  questionnaireResultsJsonShape,
} from "../../shared/salesQuestionnaire.js";

/**
 * LLM analysis: extracts summary, sentiment, talk split, scores, topics, questionnaire coverage.
 */

const ANALYSIS_JSON_INSTRUCTION = `You are an expert sales QA coach and analyst. Read the call transcript and output STRICT JSON only (no markdown) with this shape:
{
  "summary": "2-4 sentences",
  "sentiment": "positive" | "neutral" | "negative",
  "score": number 0-10 (overall call quality),
  "talkTimeAgent": number 0-100 (estimated % of talk time for sales agent),
  "talkTimeCustomer": number 0-100 (must sum with talkTimeAgent to ~100),
  "keywords": string[] (5-12 short topic labels),
  "actionItems": string[] (concrete follow-ups: e.g. send quote, schedule meeting, share catalog, competitor notes),
  "positiveObservations": string[] (3-6 bullets: what the agent did well),
  "negativeObservations": string[] (3-6 bullets: what to improve; be constructive),
  "aiNotes": "2-5 sentences: coaching summary + specific suggestions for next calls",
  "questionnaireResults": {
${questionnaireResultsJsonShape()}
  },
  "agentScores": {
    "communicationClarity": number 1-10,
    "politeness": number 1-10,
    "businessKnowledge": number 1-10,
    "problemHandling": number 1-10,
    "listeningAbility": number 1-10
  }
}
Rules for questionnaireResults: each key q1–q15 is true if the rep asked that sales question OR the customer clearly addressed that topic in the transcript; if absent or unclear, false. These map to the client question library:
${questionnaireDefinitionsForPrompt()}
talkTimeAgent + talkTimeCustomer should be 100 (±2). Observations must be grounded in the transcript.`;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function normalizePayload(raw, durationSeconds) {
  const out = typeof raw === "object" && raw ? raw : {};
  const questionnaireResults = normalizeQuestionnaireResults(
    out.questionnaireResults,
  );
  const agentScores = {
    communicationClarity: clamp(
      Number(out.agentScores?.communicationClarity) || 7,
      1,
      10,
    ),
    politeness: clamp(Number(out.agentScores?.politeness) || 7, 1, 10),
    businessKnowledge: clamp(
      Number(out.agentScores?.businessKnowledge) || 7,
      1,
      10,
    ),
    problemHandling: clamp(
      Number(out.agentScores?.problemHandling) || 7,
      1,
      10,
    ),
    listeningAbility: clamp(
      Number(out.agentScores?.listeningAbility) || 7,
      1,
      10,
    ),
  };
  let talkTimeAgent = clamp(Number(out.talkTimeAgent) || 55, 0, 100);
  let talkTimeCustomer = clamp(Number(out.talkTimeCustomer) || 45, 0, 100);
  const sum = talkTimeAgent + talkTimeCustomer;
  if (sum < 90 || sum > 110) {
    talkTimeAgent = 55;
    talkTimeCustomer = 45;
  }
  const sentiment = ["positive", "neutral", "negative"].includes(out.sentiment)
    ? out.sentiment
    : "neutral";

  return {
    summary:
      String(out.summary || "").slice(0, 4000) || "No summary generated.",
    sentiment,
    score: clamp(Number(out.score) || 7, 0, 10),
    talkTimeAgent,
    talkTimeCustomer,
    keywords: Array.isArray(out.keywords)
      ? out.keywords.map(String).slice(0, 20)
      : [],
    actionItems: Array.isArray(out.actionItems)
      ? out.actionItems.map(String).slice(0, 30)
      : [],
    positiveObservations: Array.isArray(out.positiveObservations)
      ? out.positiveObservations.map(String).slice(0, 20)
      : [],
    negativeObservations: Array.isArray(out.negativeObservations)
      ? out.negativeObservations.map(String).slice(0, 20)
      : [],
    aiNotes: String(out.aiNotes || "").slice(0, 8000),
    questionnaireResults,
    agentScores,
    provider: typeof out.provider === "string" ? out.provider : "openai-chat",
    durationFallback:
      durationSeconds ||
      (Array.isArray(out.keywords) ? 120 + out.keywords.length * 10 : 120),
  };
}

export async function analyzeTranscript(
  transcript,
  durationSeconds = 0,
  startTime = Date.now(),
) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is required for analysis. Set it in backend/.env.",
    );
  }

  const chatTimeoutMs = Number(process.env.OPENAI_CHAT_TIMEOUT_MS) || 120000;
  const model = process.env.OPENAI_ANALYSIS_MODEL || "gpt-4o-mini";
  console.log(`[analyze] ${model} | ${transcript.length} chars`);

  const client = new OpenAI({
    apiKey,
    timeout: chatTimeoutMs,
    maxRetries: 0,
  });

  try {
    const apiStart = Date.now();

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: ANALYSIS_JSON_INSTRUCTION },
        {
          role: "user",
          content: `Transcript:\n"""\n${transcript.slice(0, 48000)}\n"""\nKnown duration seconds (may be 0): ${durationSeconds}`,
        },
      ],
    });

    const apiElapsed = Date.now() - apiStart;
    const totalElapsed = Date.now() - startTime;
    console.log(
      `[analyze] GPT completed in ${(apiElapsed / 1000).toFixed(1)}s (step total ${(totalElapsed / 1000).toFixed(1)}s)`,
    );

    const text = completion.choices[0]?.message?.content || "{}";
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (parseErr) {
      throw new Error(
        `Analysis model returned invalid JSON: ${parseErr.message}`,
      );
    }
    return normalizePayload(
      { ...parsed, provider: "openai-chat" },
      durationSeconds,
    );
  } catch (err) {
    console.error("[analyze]", err.message);
    throw err;
  }
}
