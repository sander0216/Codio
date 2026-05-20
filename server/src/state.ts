import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FeedMessage, NowPlaying, Track } from "./types.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = join(root, "data");
const statePath = join(dataDir, "state.json");

type Persisted = {
  now: NowPlaying;
  plans: Record<string, unknown[]>;
};

/** Messages live in memory only — each page visit starts a fresh session. */
let messages: FeedMessage[] = [];

const defaultNow = (): NowPlaying => ({
  track: null,
  playing: false,
  positionSec: 0,
  queue: [],
});

function welcomeMessage(): FeedMessage {
  return {
    id: `welcome-${Date.now()}`,
    role: "dj",
    text: `You're on Codio FM. Tell me a mood, a memory, or an artist — I'll spin the room for you.`,
    at: new Date().toISOString(),
  };
}

function loadPersisted(): Persisted {
  if (!existsSync(statePath)) {
    return { now: defaultNow(), plans: {} };
  }
  try {
    const raw = JSON.parse(readFileSync(statePath, "utf8"));
    return {
      now: { ...defaultNow(), ...raw.now },
      plans: raw.plans ?? {},
    };
  } catch {
    return { now: defaultNow(), plans: {} };
  }
}

function savePersisted(now: NowPlaying, plans: Record<string, unknown[]>) {
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(statePath, JSON.stringify({ now, plans }, null, 2));
}

const persisted = loadPersisted();
let nowPlaying = persisted.now;
const plans = persisted.plans;

export const state = {
  get messages() {
    return messages;
  },
  get now() {
    return nowPlaying;
  },

  addMessage(msg: FeedMessage) {
    messages.push(msg);
    if (messages.length > 200) messages = messages.slice(-200);
    return msg;
  },

  updateMessage(id: string, patch: Partial<FeedMessage>) {
    const idx = messages.findIndex((m) => m.id === id);
    if (idx < 0) return null;
    messages[idx] = { ...messages[idx], ...patch };
    return messages[idx];
  },

  setNow(now: NowPlaying) {
    nowPlaying = now;
    savePersisted(nowPlaying, plans);
  },

  setTrack(track: NowPlaying["track"], playing = true) {
    nowPlaying = { ...nowPlaying, track, playing, positionSec: 0 };
    savePersisted(nowPlaying, plans);
  },

  setQueue(queue: Track[]) {
    nowPlaying = { ...nowPlaying, queue };
    savePersisted(nowPlaying, plans);
  },

  getPlanToday(): unknown[] {
    const key = new Date().toISOString().slice(0, 10);
    return plans[key] ?? [];
  },

  setPlanToday(items: unknown[]) {
    const key = new Date().toISOString().slice(0, 10);
    plans[key] = items;
    savePersisted(nowPlaying, plans);
  },

  /** New browser session: clear chat, stop playback. */
  resetSession() {
    messages = [welcomeMessage()];
    nowPlaying = defaultNow();
    savePersisted(nowPlaying, plans);
    return { messages, now: nowPlaying };
  },
};
