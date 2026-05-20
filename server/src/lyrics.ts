import { ncmFetch } from "./ncm.js";

export type LyricLine = {
  timeMs: number;
  text: string;
  speaker?: string;
};

export type LyricPayload = {
  lines: LyricLine[];
  showTitle?: string;
  translation?: string;
};

function parseLrc(lrc: string, speaker = "Codio"): LyricLine[] {
  const lines: LyricLine[] = [];
  const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?]/g;
  let match: RegExpExecArray | null;

  while ((match = re.exec(lrc)) !== null) {
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const frac = match[3] ? Number(match[3].padEnd(3, "0")) : 0;
    const timeMs = (min * 60 + sec) * 1000 + frac;
    const after = lrc.indexOf("\n", match.index);
    const text = lrc
      .slice(match.index + match[0].length, after === -1 ? undefined : after)
      .trim();
    if (text) lines.push({ timeMs, text, speaker });
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

function parseYrc(yrc: string, speaker = "Codio"): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const row of yrc.split(/\n+/)) {
    const m = row.match(/^\((\d+),(\d+)\)/);
    if (!m) continue;
    const timeMs = Number(m[1]);
    const text = row
      .replace(/^\(\d+,\d+\)/, "")
      .replace(/\(\d+,\d+,\d+\)/g, "")
      .trim();
    if (text) lines.push({ timeMs, text, speaker });
  }
  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

export async function fetchLyrics(songId: number): Promise<LyricPayload> {
  const empty: LyricPayload = { lines: [] };

  const res = await ncmFetch("/lyric", { id: String(songId) });
  if (!res) return empty;

  const lrc = (res.lrc as { lyric?: string })?.lyric;
  const yrc = (res.yrc as { lyric?: string })?.lyric;
  const tlyric = (res.tlyric as { lyric?: string })?.lyric;

  if (yrc) {
    const lines = parseYrc(yrc);
    if (lines.length) return { lines, translation: tlyric };
  }

  if (lrc) {
    const lines = parseLrc(lrc);
    if (lines.length) return { lines, translation: tlyric };
  }

  return empty;
}
