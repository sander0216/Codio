import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EdgeTTS } from "node-edge-tts";
import "./env.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const cacheDir = join(root, "cache/tts");

export type TtsProvider = "edge" | "fish" | "browser";

function fishApiKey(): string | undefined {
  return process.env.FISH_AUDIO_API_KEY?.trim();
}

export function getTtsProvider(): TtsProvider {
  const raw = (process.env.TTS_PROVIDER ?? "edge").toLowerCase();
  if (raw === "fish" && fishApiKey()) return "fish";
  if (raw === "browser") return "browser";
  if (raw === "fish" && !fishApiKey()) {
    console.warn("[tts] TTS_PROVIDER=fish but no FISH_AUDIO_API_KEY, using edge");
  }
  return "edge";
}

export function isTtsConfigured(): boolean {
  return getTtsProvider() !== "browser";
}

function hashText(text: string): string {
  const provider = getTtsProvider();
  const voice =
    provider === "fish"
      ? `${process.env.FISH_AUDIO_MODEL}|${process.env.FISH_AUDIO_REFERENCE_ID ?? ""}`
      : process.env.EDGE_TTS_VOICE ?? "zh-CN-YunxiNeural";
  return createHash("sha256")
    .update(`${provider}|${voice}|${text}`)
    .digest("hex")
    .slice(0, 20);
}

export function ttsPublicUrl(hash: string): string {
  return `/api/tts/${hash}.mp3`;
}

export function ttsCachePath(hash: string): string {
  return join(cacheDir, `${hash}.mp3`);
}

export function readTtsCache(hash: string): Buffer | null {
  const path = ttsCachePath(hash);
  if (!existsSync(path)) return null;
  return readFileSync(path);
}

async function synthesizeFish(text: string, hash: string, publicUrl: string): Promise<string | null> {
  const apiKey = fishApiKey();
  if (!apiKey) return null;

  const body: Record<string, unknown> = {
    text,
    format: "mp3",
    mp3_bitrate: 128,
    latency: "balanced",
    normalize: true,
  };
  const ref = process.env.FISH_AUDIO_REFERENCE_ID?.trim();
  if (ref) body.reference_id = ref;

  const res = await fetch("https://api.fish.audio/v1/tts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      model: process.env.FISH_AUDIO_MODEL?.trim() || "s2-pro",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    console.warn(`[tts] Fish ${res.status}:`, (await res.text()).slice(0, 200));
    return null;
  }

  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 100) return null;
  writeFileSync(ttsCachePath(hash), buf);
  return publicUrl;
}

async function synthesizeEdge(text: string, hash: string, publicUrl: string): Promise<string | null> {
  const path = ttsCachePath(hash);
  const voice = process.env.EDGE_TTS_VOICE?.trim() || "zh-CN-YunxiNeural";
  const lang = process.env.EDGE_TTS_LANG?.trim() || "zh-CN";

  const tts = new EdgeTTS({
    voice,
    lang,
    outputFormat: "audio-24khz-48kbitrate-mono-mp3",
    timeout: 30_000,
  });

  await tts.ttsPromise(text, path);
  if (!existsSync(path) || readFileSync(path).length < 100) {
    return null;
  }
  return publicUrl;
}

/** Synthesize DJ speech; returns public URL or null. */
export async function synthesizeSay(text: string): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed || !isTtsConfigured()) return null;

  const provider = getTtsProvider();
  const hash = hashText(trimmed);
  const publicUrl = ttsPublicUrl(hash);

  if (existsSync(ttsCachePath(hash))) {
    return publicUrl;
  }

  mkdirSync(cacheDir, { recursive: true });

  try {
    if (provider === "fish") {
      return (await synthesizeFish(trimmed, hash, publicUrl)) ?? synthesizeEdge(trimmed, hash, publicUrl);
    }
    return await synthesizeEdge(trimmed, hash, publicUrl);
  } catch (err) {
    console.warn(`[tts] ${provider} failed:`, err);
    if (provider === "fish") {
      try {
        return await synthesizeEdge(trimmed, hash, publicUrl);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function checkTtsHealth(): Promise<boolean> {
  return isTtsConfigured() && getTtsProvider() !== "browser";
}
