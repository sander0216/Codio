import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { state } from "./state.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function readOptional(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8").trim() : "";
}

function formatPlaylists(): string {
  const path = join(root, "user/playlists.json");
  if (!existsSync(path)) return "(no playlists.json)";
  try {
    const data = JSON.parse(readFileSync(path, "utf8")) as {
      playlists?: {
        name: string;
        mood?: string;
        when?: string;
        tracks: string[];
      }[];
    };
    return (data.playlists ?? [])
      .map(
        (p) =>
          `- **${p.name}**${p.when ? ` (${p.when})` : ""}: ${p.tracks.join("; ")}`,
      )
      .join("\n");
  } catch {
    return "(invalid playlists.json)";
  }
}

export function buildSystemPrompt(): string {
  const persona = readOptional(join(root, "prompts/dj-persona.md"));
  const taste = readOptional(join(root, "user/taste.md"));
  const routines = readOptional(join(root, "user/routines.md"));
  const mood = readOptional(join(root, "user/mood-rules.md"));
  const playlists = formatPlaylists();

  const now = new Date();
  const env = [
    `Current time: ${now.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}`,
    `Weekday: ${now.toLocaleDateString("en-US", { weekday: "long" })}`,
  ].join("\n");

  const recent = state.messages
    .slice(-6)
    .map((m) => `[${m.role}] ${m.text}`)
    .join("\n");

  return [
    persona || "You are Codio, a personal AI radio DJ.",
    "",
    "## User taste",
    taste || "(no taste.md yet)",
    "",
    "## Routines",
    routines || "(no routines.md yet)",
    "",
    "## Mood rules",
    mood || "(no mood-rules.md yet)",
    "",
    "## Curated playlists",
    playlists,
    "",
    "## Environment",
    env,
    "",
    "## Recent conversation",
    recent || "(none)",
    "",
    `Respond ONLY with valid JSON: {"say":"...","play":[{"query":"artist - title","intro":"DJ口播-放歌前必填"}],"reason":"...","segue":"..."}`,
    `User loves 张悬/安溥/张雨生/吴青峰 and related Taiwan artists — prioritize them.`,
    `say: chat back to user + station vibe. Each play item MUST have intro (why this song, now, in human DJ Chinese).`,
  ].join("\n");
}

export function loadTasteFiles() {
  const userDir = join(root, "user");
  return {
    taste: readOptional(join(userDir, "taste.md")),
    routines: readOptional(join(userDir, "routines.md")),
    moodRules: readOptional(join(userDir, "mood-rules.md")),
    playlists: existsSync(join(userDir, "playlists.json"))
      ? JSON.parse(readFileSync(join(userDir, "playlists.json"), "utf8"))
      : { playlists: [] },
  };
}
