import { askBrain } from "./brain/index.js";
import { resolvePlayQueries } from "./ncm.js";
import { state } from "./state.js";
import type { DjResponse, FeedMessage, Track } from "./types.js";
import { broadcast } from "./stream.js";
import { isTtsConfigured, synthesizeSay } from "./tts.js";

const SIMPLE_PLAY = /^(play|播放|pause|暂停|next|下一首|skip)/i;

export function isSimpleCommand(text: string) {
  return SIMPLE_PLAY.test(text.trim());
}

async function emitDjLine(text: string): Promise<FeedMessage> {
  const msg: FeedMessage = {
    id: `d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: "dj",
    text,
    at: new Date().toISOString(),
  };
  state.addMessage(msg);
  broadcast({ type: "message", data: msg });
  void attachTts(msg);
  return msg;
}

async function attachTts(djMsg: FeedMessage) {
  if (!isTtsConfigured()) return;

  const ttsUrl = await synthesizeSay(djMsg.text);
  if (!ttsUrl) return;

  const updated = state.updateMessage(djMsg.id, { ttsUrl });
  if (updated) {
    broadcast({ type: "message", data: updated });
  }
}

async function startPlayback(tracks: Track[], response: DjResponse) {
  if (!tracks.length) return;

  const [current, ...rest] = tracks;

  if (current.djIntro) {
    await emitDjLine(current.djIntro);
  }

  state.setTrack(current, true);
  state.setQueue(rest);
  broadcast({ type: "now", data: state.now });

  const systemMsg: FeedMessage = {
    id: `s-${Date.now()}`,
    role: "system",
    text: `Now playing: ${current.title} — ${current.artist}`,
    at: new Date().toISOString(),
  };
  state.addMessage(systemMsg);
  broadcast({ type: "message", data: systemMsg });

  if (response.segue && rest.length > 0) {
    await emitDjLine(response.segue);
  }
}

/** Called when user skips to next track — play intro for queued song */
export async function playNextInQueue(): Promise<boolean> {
  const [next, ...rest] = state.now.queue;
  if (!next) return false;

  const prev = state.now.track;
  if (prev?.djOutro) {
    await emitDjLine(prev.djOutro);
  }

  if (next.djIntro) {
    await emitDjLine(next.djIntro);
  }

  state.setTrack(next, true);
  state.setQueue(rest);
  broadcast({ type: "now", data: state.now });

  const systemMsg: FeedMessage = {
    id: `s-${Date.now()}`,
    role: "system",
    text: `Now playing: ${next.title} — ${next.artist}`,
    at: new Date().toISOString(),
  };
  state.addMessage(systemMsg);
  broadcast({ type: "message", data: systemMsg });

  return true;
}

export async function handleChat(
  userMessage: string,
  userName = "YOU",
): Promise<{ dj: FeedMessage; user: FeedMessage; response: DjResponse }> {
  const userMsg: FeedMessage = {
    id: `u-${Date.now()}`,
    role: "user",
    text: userMessage,
    at: new Date().toISOString(),
  };
  state.addMessage(userMsg);
  broadcast({ type: "message", data: userMsg });

  const response = await askBrain(userMessage);

  const djMsg: FeedMessage = {
    id: `d-${Date.now()}`,
    role: "dj",
    text: response.say,
    at: new Date().toISOString(),
  };
  state.addMessage(djMsg);
  broadcast({ type: "message", data: djMsg });
  void attachTts(djMsg);

  const tracks = await resolvePlayQueries(response.play ?? []);
  await startPlayback(tracks, response);

  return { dj: djMsg, user: userMsg, response };
}
