import { Router } from "express";
import { readTtsCache, ttsCachePath } from "../tts.js";
import { existsSync } from "node:fs";

export const ttsRouter = Router();

ttsRouter.get("/:file", (req, res) => {
  const file = req.params.file;
  if (!/^[a-f0-9]{20}\.mp3$/.test(file)) {
    res.status(400).send("invalid file");
    return;
  }
  const hash = file.replace(/\.mp3$/, "");
  const path = ttsCachePath(hash);
  if (!existsSync(path)) {
    res.status(404).send("not found");
    return;
  }
  const buf = readTtsCache(hash);
  if (!buf) {
    res.status(404).send("not found");
    return;
  }
  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.send(buf);
});
