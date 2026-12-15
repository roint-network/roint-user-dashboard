"use client";

import { useCallback, useEffect, useState } from "react";

type NetworkActivity = {
  network: string;
  chainId: number;
  blockNumber: number;
  blockTimestamp: number;
  transactionCount: number;
  transactionHashes: string[];
  explorerUrl: string;
  explorerBase: string;
  contractAddress: string | null;
  contractStatus: "not_configured" | "available" | "unavailable";
  contractError: string | null;
  rointEvents: Array<{
    type: "device_registered" | "contribution_rewarded";
    deviceId: string;
    actor: string;
    detail: string;
    transactionHash: string;
    blockNumber: number;
  }>;
  checkedAt: string;
};

const REFRESH_MS = 15_000;

/** Live Peaq Agung status read from /api/network. `compact` hides transaction and contract lists. */
export function ExplorerPanel({ compact = false }: { compact?: boolean }) {
  const [activity, setActivity] = useState<NetworkActivity | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/network?network=agung", { cache: "no-store" });
      const result = (await response.json()) as NetworkActivity | { error?: string };
      if (!response.ok || !("blockNumber" in result)) {
        throw new Error(
          "error" in result && result.error ? result.error : "Unable to read the latest testnet block.",
        );
      }
      setActivity(result);
      setError(null);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Unable to read the latest testnet block.",
      );
    }
  }, []);

  useEffect(() => {
    const initialRequest = window.setTimeout(() => void refresh(), 0);
    const interval = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(interval);
    };
  }, [refresh]);

  if (!activity) {
    return (
      <div className="explorer-panel" role="status" aria-live="polite">
        <div>
          <p className="explorer-panel__label">Peaq Agung testnet</p>
          {error ? (
            <>
              <p className="explorer-panel__error">{error}</p>
              <button type="button" onClick={() => void refresh()} className="button button--secondary mt-3">
                Try again
              </button>
            </>
          ) : (
            <p className="explorer-panel__muted">Reading the latest block…</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="explorer-panel" aria-label="Live Peaq Agung testnet activity">
      <div className="explorer-panel__heading">
        <div>
          <p className="explorer-panel__label">Latest block · {activity.network}</p>
          <p className="explorer-panel__block">#{activity.blockNumber.toLocaleString()}</p>
        </div>
        <span className={error ? "badge badge--beta" : "badge badge--live"}>
          {error ? "Reconnecting" : "Live"}
        </span>
      </div>

      <div className="explorer-panel__stats">
        <div>
          <span>Block time</span>
          <strong>{new Date(activity.blockTimestamp * 1000).toLocaleString()}</strong>
        </div>
        <div>
          <span>Transactions in block</span>
          <strong>{activity.transactionCount}</strong>
        </div>
        <div>
          <span>Chain ID</span>
          <strong>{activity.chainId}</strong>
        </div>
      </div>

      {!compact && (
        <div>
          <p className="explorer-panel__label">Transactions in this block</p>
          {activity.transactionHashes.length === 0 ? (
            <p className="explorer-panel__muted">This block has no transactions.</p>
          ) : (
            <ul className="explorer-panel__list">
              {activity.transactionHashes.map((hash) => (
                <li key={hash}>
                  <code>{hash}</code>
                  <a href={`${activity.explorerBase}/tx/${hash}`} target="_blank" rel="noopener noreferrer">
                    Subscan ↗
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!compact && (
        <div>
          <div className="explorer-panel__heading">
            <p className="explorer-panel__label">ROInt contract events (last 1,000 blocks)</p>
            <span
              className={
                activity.contractStatus === "available"
                  ? "badge badge--live"
                  : activity.contractStatus === "unavailable"
                    ? "badge badge--beta"
                    : "badge badge--planned"
              }
            >
              {activity.contractStatus === "available"
                ? "Contract deployed"
                : activity.contractStatus === "unavailable"
                  ? "Feed unavailable"
                  : "Not deployed yet"}
            </span>
          </div>
          {activity.contractAddress && <code className="explorer-panel__muted block">{activity.contractAddress}</code>}
          {activity.contractStatus === "not_configured" ? (
            <p className="explorer-panel__muted">
              The ROInt device-registry contract isn&apos;t deployed on Agung yet. Device
              registrations and rewards will appear here once it is.
            </p>
          ) : activity.contractStatus === "unavailable" ? (
            <p className="explorer-panel__error">
              {activity.contractError ?? "Unable to read ROInt contract events."}
            </p>
          ) : activity.rointEvents.length === 0 ? (
            <p className="explorer-panel__muted">No device registrations or rewards in the last 1,000 blocks.</p>
          ) : (
            <ul className="explorer-panel__list">
              {activity.rointEvents.map((event) => (
                <li key={`${event.transactionHash}-${event.type}`}>
                  <span>
                    <strong>{event.type === "device_registered" ? "Device registered" : "Reward paid"}</strong>
                    {" · "}block {event.blockNumber.toLocaleString()}
                    <br />
                    <code>{event.detail}</code>
                  </span>
                  <a
                    href={`${activity.explorerBase}/tx/${event.transactionHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Subscan ↗
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="explorer-panel__footer">
        <span>Updated {new Date(activity.checkedAt).toLocaleTimeString()} · refreshes every 15 s</span>
        <a href={activity.explorerUrl} target="_blank" rel="noopener noreferrer">
          Verify this block on Subscan ↗
        </a>
      </div>
    </section>
  );
}
