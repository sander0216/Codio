import "./env.js";
import type { PlayQuery, Track } from "./types.js";

function ncmBase(): string | undefined {
  return process.env.NCM_BASE_URL?.replace(/\/$/, "");
}

const DEMO_TRACK: Track = {
  id: 0,
  title: "If",
  artist: "Bread",
  durationSec: 156,
  url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
};

type NcmSong = {
  id: number;
  name: string;
  ar?: { name: string }[];
  artists?: { name: string }[];
  dt?: number;
  duration?: number;
  al?: { picUrl?: string };
  album?: { picUrl?: string };
};

export async function ncmFetch(path: string, params: Record<string, string> = {}) {
  const base = ncmBase();
  if (!base) return null;
  const url = new URL(path.startsWith("/") ? path : `/${path}`, `${base}/`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      console.warn(`[ncm] HTTP ${res.status} ${path}`);
      return null;
    }
    const data = (await res.json()) as { code?: number };
    if (data.code !== undefined && data.code !== 200) {
      console.warn(`[ncm] API code ${data.code} ${path}`);
      return null;
    }
    return data as Record<string, unknown>;
  } catch (err) {
    console.warn(`[ncm] fetch failed ${path}:`, err);
    return null;
  }
}

export async function resolvePlayQueries(queries: PlayQuery[]): Promise<Track[]> {
  const tracks: Track[] = [];

  for (const q of queries) {
    const track = await resolveOne(q);
    if (track) {
      tracks.push({
        ...track,
        djIntro: q.intro,
        djOutro: q.outro,
      });
    }
  }

  return tracks.length ? tracks : [DEMO_TRACK];
}

async function resolveOne(q: PlayQuery): Promise<Track | null> {
  if ("id" in q && ncmBase()) {
    return songById(q.id);
  }

  const query = "query" in q ? q.query.trim() : "";
  if (!query) return null;

  if (!ncmBase()) {
    return demoFromQuery(query);
  }

  const variants = searchVariants(query);
  for (const keywords of variants) {
    const search = await ncmFetch("/search", {
      keywords,
      type: "1",
      limit: "5",
    });
    const songs = (search?.result as { songs?: NcmSong[] })?.songs;
    if (!songs?.length) continue;

    const pick = pickBestMatch(songs, query) ?? songs[0];
    const track = await songById(pick.id, pick);
    if (track?.url) return track;
  }

  console.warn(`[ncm] no match for: ${query}`);
  return demoFromQuery(query);
}

function searchVariants(query: string): string[] {
  const variants = [query];
  if (query.includes(" - ")) {
    const parts = query.split(" - ").map((s) => s.trim());
    if (parts.length === 2) {
      variants.push(`${parts[1]} ${parts[0]}`, `${parts[1]} - ${parts[0]}`);
    }
  }
  return [...new Set(variants)];
}

function songArtists(s: NcmSong): string {
  const list = s.ar ?? s.artists ?? [];
  return list.map((a) => a.name).join(", ");
}

function songDurationMs(s: NcmSong): number {
  return s.dt ?? s.duration ?? 180000;
}

function pickBestMatch(songs: NcmSong[], query: string): NcmSong | undefined {
  const q = query.toLowerCase();
  return songs.find((s) => {
    const title = (s.name ?? "").toLowerCase();
    const artists = songArtists(s).toLowerCase();
    return q.includes(title) || q.includes(artists) || `${artists} ${title}`.includes(q);
  });
}

async function songById(id: number, meta?: NcmSong): Promise<Track | null> {
  const urlRes = await ncmFetch("/song/url", { id: String(id), br: "320000" });
  const entry = (urlRes?.data as { id?: number; url?: string | null }[])?.find(
    (d) => d.id === id || !meta,
  ) ?? (urlRes?.data as { url?: string | null }[])?.[0];
  const url = entry?.url;
  if (!url) return null;

  return {
    id,
    title: meta?.name ?? `Track ${id}`,
    artist: meta ? songArtists(meta) || "Unknown" : "Unknown",
    durationSec: Math.round(songDurationMs(meta ?? { id, name: "" }) / 1000),
    url: `/api/song/stream?id=${id}`,
    cover: meta?.al?.picUrl ?? meta?.album?.picUrl,
  };
}

function demoFromQuery(query: string): Track {
  const [a, b] = query.includes(" - ")
    ? query.split(" - ").map((s) => s.trim())
    : [query, "Unknown"];
  return {
    id: Date.now(),
    title: a,
    artist: b,
    durationSec: 180,
    url: DEMO_TRACK.url,
  };
}

export function isNcmConfigured() {
  return Boolean(ncmBase());
}

export async function checkNcmHealth(): Promise<boolean> {
  if (!ncmBase()) return false;
  const res = await ncmFetch("/search", { keywords: "test", type: "1", limit: "1" });
  return Boolean(res);
}
