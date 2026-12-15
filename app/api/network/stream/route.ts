import { connection } from "next/server";
import { hiddenNodeIds } from "@/app/lib/demo-server";
import { networkDb } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { subscribeLive } from "@/app/lib/live-server";

const HEARTBEAT_MS = 15_000;

/**
 * Live network feed as Server-Sent Events: one long-lived HTTP connection the server pushes
 * into (uploads, activity, sealed batches). Browsers reconnect on their own. ?node=<id>
 * narrows uploads and activity to one node.
 */
export async function GET(request: Request) {
  await connection();
  const node = new URL(request.url).searchParams.get("node");
  if (node && !isHex(node, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      send(`retry: 3000\nevent: hello\ndata: ${JSON.stringify({ serverTime: new Date().toISOString() })}\n\n`);
      // Simulated nodes stay out of the stream unless the demo network is on (refreshed every 30 s).
      let hidden = new Set<string>();
      const refreshHidden = () => void networkDb().then(hiddenNodeIds).then((ids) => (hidden = new Set(ids))).catch(() => {});
      refreshHidden();
      const hiddenTimer = setInterval(refreshHidden, 30_000);
      const unsubscribe = subscribeLive((message) => {
        if (message.type !== "anchor" && (hidden.has(message.data.nodeId ?? "") || (node && message.data.nodeId !== node))) return;
        send(`event: ${message.type}\ndata: ${JSON.stringify(message.data)}\n\n`);
      });
      const heartbeat = setInterval(() => send(": keep-alive\n\n"), HEARTBEAT_MS);
      cleanup = () => {
        clearInterval(heartbeat);
        clearInterval(hiddenTimer);
        unsubscribe();
        cleanup = () => {};
      };
      request.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform keeps proxies and compression from buffering the stream.
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
