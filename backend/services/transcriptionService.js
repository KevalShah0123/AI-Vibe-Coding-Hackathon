import { readFile } from "fs/promises";
import path from "path";
import OpenAI, { toFile } from "openai";
import { parseFile } from "music-metadata";

/**
 * Speech-to-text via OpenAI Whisper (requires OPENAI_API_KEY).
 */

const METADATA_TIMEOUT_MS =
  Number(process.env.AUDIO_METADATA_TIMEOUT_MS) || 8000;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error(`${label} timed out after ${ms}ms`)),
        ms,
      ),
    ),
  ]);
}

async function readDurationSeconds(filePath) {
  try {
    const meta = await withTimeout(
      parseFile(filePath),
      METADATA_TIMEOUT_MS,
      "Audio metadata",
    );
    if (meta.format.duration && Number.isFinite(meta.format.duration)) {
      return Math.round(meta.format.duration);
    }
  } catch (err) {
    console.warn("[transcribe] Could not read duration:", err.message);
  }
  return 0;
}

export async function transcribeAudioFile(
  filePath,
  pipelineStart = Date.now(),
) {
  const duration = await readDurationSeconds(filePath);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is required for transcription. Set it in backend/.env.",
    );
  }

  const whisperTimeoutMs =
    Number(process.env.OPENAI_WHISPER_TIMEOUT_MS) || 600000;
  const model = process.env.OPENAI_WHISPER_MODEL || "whisper-1";

  try {
    const buf = await readFile(filePath);
    const mb = (buf.length / (1024 * 1024)).toFixed(2);
    const durHint =
      duration > 0
        ? ` | source ~${Math.floor(duration / 60)}m ${duration % 60}s`
        : "";
    console.log(`[transcribe] ${model} | ${mb} MB${durHint}`);

    const client = new OpenAI({
      apiKey,
      timeout: whisperTimeoutMs,
      maxRetries: 0,
    });

    const upload = await toFile(buf, path.basename(filePath));
    const apiStart = Date.now();
    const result = await client.audio.transcriptions.create({
      file: upload,
      model,
    });
    const apiSec = ((Date.now() - apiStart) / 1000).toFixed(1);
    const totalSec = ((Date.now() - pipelineStart) / 1000).toFixed(1);
    console.log(
      `[transcribe] Completed in ${apiSec}s (step total ${totalSec}s)`,
    );

    const text = result.text || "";
    const effectiveDuration =
      duration || Math.max(60, Math.round(text.split(/\s+/).length / 2.2));
    return {
      text,
      durationSeconds: effectiveDuration,
      provider: "openai-whisper",
    };
  } catch (err) {
    console.error("[transcribe]", err.message);
    throw err;
  }
}
