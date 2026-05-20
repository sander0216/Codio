import { Router } from "express";
import { ncmFetch } from "../ncm.js";
import { isNcmConfigured } from "../ncm.js";

/** Proxy stream for browsers (Netease URLs may block direct <audio> on localhost). */
export const songRouter = Router();

songRouter.get("/stream", async (req, res) => {
  const id = String(req.query.id ?? "");
  if (!id || !isNcmConfigured()) {
    res.status(400).json({ error: "id required and NCM must be configured" });
    return;
  }

  const urlRes = await ncmFetch("/song/url", { id, br: "320000" });
  const entry = (urlRes?.data as { url?: string | null }[])?.[0];
  const url = entry?.url;
  if (!url) {
    res.status(404).json({ error: "no playable url" });
    return;
  }

  try {
    const upstream = await fetch(url, {
      headers: {
        Referer: "https://music.163.com/",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      },
    });
    if (!upstream.ok) {
      res.status(502).send("upstream error");
      return;
    }
    res.setHeader("Content-Type", upstream.headers.get("content-type") ?? "audio/mpeg");
    res.setHeader("Accept-Ranges", "bytes");
    const buf = await upstream.arrayBuffer();
    res.send(Buffer.from(buf));
  } catch {
    res.status(502).json({ error: "proxy failed" });
  }
});
