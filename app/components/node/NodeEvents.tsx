"use client";

import { useCallback, useEffect, useState } from "react";
import { ago } from "@/app/components/explorer/Explorer";
import { SMELL_LABELS } from "@/app/lib/knn";
import { labelMessage } from "@/app/lib/ownership";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";

type NodeEvent = {
  id: string;
  sensor: string;
  startedAt: string;
  endedAt: string;
  durationS: number;
  peakRatio: number;
  prediction: { label: string; confidence: number; examples: number } | null;
  label: { name: string } | null;
};

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

/** Smell events for one node. The owner can name them; each name trains the open model. */
export function NodeEvents({ nodeId, owner }: { nodeId: string; owner: string }) {
  const wallet = useWallet();
  const [events, setEvents] = useState<NodeEvent[] | null>(null);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isOwner = wallet.address?.toLowerCase() === owner.toLowerCase();

  const load = useCallback(async () => {
    const response = await fetch(`/api/events?node=${nodeId}`, { cache: "no-store" }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as { events?: NodeEvent[] } | null;
    setEvents(data?.events ?? []);
  }, [nodeId]);

  useEffect(() => {
    let active = true;
    const run = () => void load().catch(() => active && setEvents([]));
    run();
    const timer = window.setInterval(run, 15_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [load]);

  async function label(event: NodeEvent) {
    const name = choice[event.id] ?? event.prediction?.label ?? SMELL_LABELS[0];
    if (!wallet.address || !getProvider()) return;
    setBusy(event.id);
    setMessage(null);
    try {
      const signature = await getProvider()!.request({ method: "personal_sign", params: [utf8Hex(labelMessage(event.id, name)), wallet.address] });
      const response = await fetch(`/api/events/${event.id}/label`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: name, signature }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save the label.");
      setMessage(`Saved “${name}”. Thanks, this trains the model.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the label.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="m-0">Smell events</h3>
        <span className="text-sm text-muted">A sensor rising well above this node&apos;s normal level</span>
      </div>
      {isOwner && <p className="mt-2 text-sm">You own this node. Name what you smelled to train the open AI model.</p>}
      {!isOwner && !wallet.address && <p className="mt-2 text-sm text-muted">Owner? Connect your wallet to name events.</p>}
      {message && <p className="notice mt-3" role="status">{message}</p>}
      {events && events.length === 0 && <p className="mt-3 text-sm text-muted">No smell events yet. Try holding hand sanitizer near the sensor.</p>}
      <ul className="events">
        {events?.map((event) => (
          <li key={event.id}>
            <div className="event-row">
              <div>
                <strong>{event.label?.name ?? event.prediction?.label ?? "Unnamed smell"}</strong>
                <span className="text-muted">
                  {" · "}
                  {event.label ? "named by owner" : event.prediction ? `AI ${Math.round(event.prediction.confidence * 100)}% (from ${event.prediction.examples} labels)` : "AI needs more labels"}
                </span>
                <div className="text-sm">
                  {event.sensor} peaked at ×{event.peakRatio.toFixed(2)} its baseline for {event.durationS}s · {ago(event.endedAt)} ago
                </div>
              </div>
              {isOwner && !event.label && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={choice[event.id] ?? event.prediction?.label ?? SMELL_LABELS[0]}
                    onChange={(change) => setChoice((current) => ({ ...current, [event.id]: change.target.value }))}
                    aria-label="What did you smell?"
                  >
                    {SMELL_LABELS.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                  <button type="button" className="button button--primary" onClick={() => void label(event)} disabled={busy !== null}>
                    {busy === event.id ? "Sign in wallet…" : "Save label"}
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
