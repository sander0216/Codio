import "./env.js";
import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { loadTasteFiles } from "./context.js";
import { getBrainProvider } from "./brain/index.js";
import { handleChat, playNextInQueue } from "./router.js";
import { checkNcmHealth, isNcmConfigured } from "./ncm.js";
import { state } from "./state.js";
import { attachStream, broadcast } from "./stream.js";
import { resolvePlayQueries } from "./ncm.js";
import { songRouter } from "./routes/song.js";
import { fetchLyrics } from "./lyrics.js";
import { ttsRouter } from "./routes/tts.js";
import { getTtsProvider, isTtsConfigured, checkTtsHealth } from "./tts.js";

const PORT = Number(process.env.PORT ?? 3000);
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/song", songRouter);
app.use("/api/tts", ttsRouter);

app.get("/api/health", async (_req, res) => {
  res.json({
    ok: true,
    brain: getBrainProvider(),
    ncm: isNcmConfigured(),
    ncmOk: isNcmConfigured() ? await checkNcmHealth() : false,
    tts: isTtsConfigured(),
    ttsProvider: getTtsProvider(),
    ttsOk: isTtsConfigured() ? await checkTtsHealth() : false,
  });
});

app.get("/api/now", (_req, res) => {
  res.json(state.now);
});

app.get("/api/taste", (_req, res) => {
  res.json(loadTasteFiles());
});

app.get("/api/plan/today", (_req, res) => {
  res.json({ date: new Date().toISOString().slice(0, 10), items: state.getPlanToday() });
});

app.get("/api/lyric/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) {
    res.status(400).json({ error: "invalid id" });
    return;
  }
  try {
    const lyrics = await fetchLyrics(id);
    res.json(lyrics);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "lyric fetch failed" });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body?.message ?? "").trim();
    if (!message) {
      res.status(400).json({ error: "message required" });
      return;
    }
    const result = await handleChat(message, req.body?.userName);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err instanceof Error ? err.message : "chat failed" });
  }
});

app.post("/api/session/reset", (_req, res) => {
  const session = state.resetSession();
  broadcast({ type: "sync", data: session });
  res.json(session);
});

app.post("/api/transport", async (req, res) => {
  const { action, positionSec } = req.body ?? {};
  const now = state.now;

  if (action === "play") {
    state.setNow({ ...now, playing: true, positionSec: positionSec ?? now.positionSec });
  } else if (action === "pause") {
    state.setNow({ ...now, playing: false, positionSec: positionSec ?? now.positionSec });
  } else if (action === "seek" && typeof positionSec === "number") {
    state.setNow({ ...now, positionSec });
  } else if (action === "next") {
    await playNextInQueue();
  }

  broadcast({ type: "now", data: state.now });
  res.json(state.now);
});

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: "/stream" });

wss.on("connection", (ws) => {
  attachStream(ws);
  ws.send(JSON.stringify({ type: "connected" }));
  ws.send(
    JSON.stringify({
      type: "sync",
      data: { messages: state.messages, now: state.now },
    }),
  );
});

async function bootstrap() {
  state.resetSession();

  httpServer.listen(PORT, () => {
    console.log(`Codio server http://localhost:${PORT}`);
    console.log(`  brain: ${getBrainProvider()}`);
    console.log(`  ncm:   ${isNcmConfigured() ? "connected" : "demo mode"}`);
    console.log(`  ws:    ws://localhost:${PORT}/stream`);
    const tp = getTtsProvider();
    console.log(`  tts:   ${tp === "edge" ? "Edge (free)" : tp === "fish" ? "Fish Audio" : "browser only"}`);
  });
}

bootstrap();
