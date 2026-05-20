export type PlayQuery =
  | { query: string; intro?: string; outro?: string }
  | { id: number; intro?: string; outro?: string };

export type PlayItem = Extract<PlayQuery, { query: string }> | Extract<PlayQuery, { id: number }>;

export type DjResponse = {
  say: string;
  play: PlayQuery[];
  reason?: string;
  segue?: string;
};

export type Track = {
  id: number;
  title: string;
  artist: string;
  durationSec: number;
  url: string;
  cover?: string;
  djIntro?: string;
  djOutro?: string;
};

export type FeedMessage = {
  id: string;
  role: "dj" | "user" | "system";
  text: string;
  at: string;
  ttsUrl?: string;
};

export type NowPlaying = {
  track: Track | null;
  playing: boolean;
  positionSec: number;
  queue: Track[];
};

export type SessionSync = {
  messages: FeedMessage[];
  now: NowPlaying;
};

export type StreamEvent =
  | { type: "now"; data: NowPlaying }
  | { type: "message"; data: FeedMessage }
  | { type: "sync"; data: SessionSync }
  | { type: "connected" };
