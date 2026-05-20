import type { WebSocket } from "ws";
import type { StreamEvent } from "./types.js";

const clients = new Set<WebSocket>();

export function attachStream(ws: WebSocket) {
  clients.add(ws);
  ws.on("close", () => clients.delete(ws));
}

export function broadcast(event: StreamEvent) {
  const payload = JSON.stringify(event);
  for (const client of clients) {
    if (client.readyState === 1) client.send(payload);
  }
}
