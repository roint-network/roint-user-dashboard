"use client";

import Link from "@/app/i18n/Link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { short } from "@/app/components/explorer/Explorer";
import { SimulatedChip } from "@/app/components/node/NodeAvatar";
import { Identicon } from "@/app/components/wallet/ProfileView";
import { format } from "@/app/i18n/config";
import en from "@/app/i18n/messages/en.json";
import { formatReward } from "@/app/lib/rewards";
import { useWallet } from "@/app/providers/Web3Providers";

type Row = { rank: number; address: string; rewardUnits: number; validUploads: number; tier: string; nodes: number; countries: string[]; simulated: boolean };
type Origin = "all" | "real" | "simulated";
type BoardText = typeof en.leaderboardPage.board;

/** The live board: network totals and the podium (inside the page's dark hero), then the ranking. */
export function Leaderboard({ intro, t = en.leaderboardPage.board }: { intro: ReactNode; t?: BoardText }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState<Origin>("all");
  const [hasSimulated, setHasSimulated] = useState(false);
  const [query, setQuery] = useState("");
  const { address } = useWallet();
  const me = address?.toLowerCase() ?? null;
  useEffect(() => {
    let active = true;
    const load = () =>
      fetch(`/api/leaderboard?origin=${origin}`, { cache: "no-store" })
        .then((response) => response.json() as Promise<{ wallets?: Row[]; error?: string }>)
        .then((data) => {
          if (!active) return;
          if (data.wallets) {
            setRows(data.wallets);
            setError(null);
            if (data.wallets.some((row) => row.simulated)) setHasSimulated(true);
          } else setError(data.error ?? t.unavailable);
        })
        .catch(() => active && setError(t.unavailable));
    void load();
    const timer = window.setInterval(() => void load(), 15_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [origin, t.unavailable]);

  const totals = useMemo(() => {
    const list = rows ?? [];
    return {
      wallets: list.length,
      rewards: list.reduce((sum, row) => sum + row.rewardUnits, 0),
      uploads: list.reduce((sum, row) => sum + row.validUploads, 0),
      nodes: list.reduce((sum, row) => sum + row.nodes, 0),
      countries: new Set(list.flatMap((row) => row.countries)).size,
    };
  }, [rows]);
  const leader = Math.max(1, ...(rows ?? []).map((row) => row.rewardUnits));
  const needle = query.trim().toLowerCase();
  const shown = (rows ?? []).filter((row) => !needle || row.address.includes(needle));

  return (
    <>
      <section className="lb-hero night night-hero">
        <div className="container lb-hero__grid">
          <div className="lb-hero__copy">
            {intro}
            <dl className="lb-totals" aria-busy={!rows}>
              <div><dt>{t.contributors}</dt><dd>{rows ? totals.wallets.toLocaleString() : "–"}</dd></div>
              <div><dt>{t.earned}</dt><dd>{rows ? formatReward(totals.rewards) : "–"}</dd></div>
              <div><dt>{t.uploads}</dt><dd>{rows ? totals.uploads.toLocaleString() : "–"}</dd></div>
              <div><dt>{t.countries}</dt><dd>{rows ? totals.countries.toLocaleString() : "–"}</dd></div>
            </dl>
          </div>
          <Podium rows={rows} me={me} t={t} />
        </div>
      </section>

      <section className="section lb-board" aria-labelledby="ranking">
        <div className="container">
          <div className="section-title section-title--row">
            <div>
              <p className="eyebrow lb-live">{t.live}</p>
              <h2 id="ranking">{t.ranking}</h2>
            </div>
            <div className="lb-tools">
              {(hasSimulated || origin !== "all") && (
                <div className="segmented" role="tablist" aria-label={t.wallets}>
                  {(["all", "real", "simulated"] as const).map((key) => (
                    <button key={key} type="button" role="tab" aria-selected={origin === key} onClick={() => setOrigin(key)}>
                      {t[key]}
                    </button>
                  ))}
                </div>
              )}
              <label className="lb-search">
                <span className="sr-only">{t.find}</span>
                <input type="search" placeholder={t.findPlaceholder} value={query} onChange={(event) => setQuery(event.target.value)} spellCheck={false} autoComplete="off" />
              </label>
            </div>
          </div>
          {origin === "simulated" && <p className="text-sm text-muted">{t.simulatedNote}</p>}
          {error && <p className="explorer-panel__error">{error}</p>}
          {!rows && !error && <div className="lb-table lb-table--loading" aria-hidden="true" />}
          {rows && rows.length === 0 && (
            <div className="lb-empty">
              <h3>{t.emptyTitle}</h3>
              <p>{t.emptyText}</p>
              <Link href="/app/add" className="button button--primary">Add your node →</Link>
            </div>
          )}
          {rows && rows.length > 0 && (
            <div className="lb-table table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>{t.rank}</th><th>{t.wallet}</th><th>{t.tier}</th><th>tROINT</th><th>{t.uploads}</th><th>{t.nodes}</th><th>{t.countries}</th></tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr key={row.address} className={row.address === me ? "is-me" : undefined}>
                      <td><span className="lb-rank" data-rank={row.rank <= 3 ? row.rank : undefined}>{row.rank}</span></td>
                      <td>
                        <Link href={`/profile/${row.address}`} className="lb-wallet">
                          <Identicon address={row.address} size={28} />
                          <span className="mono">{short(row.address)}</span>
                        </Link>
                        {row.simulated && <SimulatedChip />}
                        {row.address === me && <span className="badge badge--live ml-2">{t.you}</span>}
                      </td>
                      <td><span className="tier">{row.tier}</span></td>
                      <td>
                        <div className="lb-share">
                          <strong>{formatReward(row.rewardUnits)}</strong>
                          <i aria-hidden="true"><b style={{ width: `${(row.rewardUnits / leader) * 100}%` }} /></i>
                        </div>
                      </td>
                      <td>{row.validUploads.toLocaleString()}</td>
                      <td>{row.nodes}</td>
                      <td>{row.countries.join(", ") || "—"}</td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr><td colSpan={7} className="lb-nomatch">{format(t.noMatch, { query })}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

const PLACES = [2, 1, 3] as const;

/** The top three, 2nd · 1st · 3rd. Empty places say so: an open spot is an invitation. */
function Podium({ rows, me, t }: { rows: Row[] | null; me: string | null; t: BoardText }) {
  return (
    <ol className="lb-podium" aria-label={t.top3}>
      {PLACES.map((place) => {
        const row = rows?.[place - 1];
        return (
          <li key={place} className="lb-podium__place" data-place={place} data-empty={!row || undefined}>
            {row ? (
              <Link href={`/profile/${row.address}`} className="lb-podium__card">
                <span className="lb-podium__medal">#{place}</span>
                <Identicon address={row.address} size={place === 1 ? 64 : 52} />
                <span className="mono lb-podium__wallet">{short(row.address)}{row.address === me && <span className="badge badge--live">{t.you}</span>}</span>
                <span className="tier">{row.tier}</span>
                <strong>{formatReward(row.rewardUnits)} <small>tROINT</small></strong>
                <span className="lb-podium__meta">{format(t.podiumMeta, { uploads: row.validUploads.toLocaleString(), nodes: row.nodes })}</span>
              </Link>
            ) : (
              <Link href="/app/add" className="lb-podium__card">
                <span className="lb-podium__medal">#{place}</span>
                <span className="lb-podium__open" aria-hidden="true">+</span>
                <span className="lb-podium__wallet">{rows ? t.openSpot : t.loading}</span>
                {rows && <span className="lb-podium__meta">{t.claimSpot}</span>}
              </Link>
            )}
            <span className="lb-podium__step" aria-hidden="true" />
          </li>
        );
      })}
    </ol>
  );
}

/** Where a wallet stands: the top three and the wallets around it. The full table is the public leaderboard. */
export function RankCard({ address }: { address: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const me = address.toLowerCase();
  useEffect(() => {
    let active = true;
    void fetch("/api/leaderboard?origin=real", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ wallets?: Row[] }>)
      .then((data) => active && setRows(data.wallets ?? []))
      .catch(() => active && setRows([]));
    return () => {
      active = false;
    };
  }, []);
  if (!rows) return null;
  const index = rows.findIndex((row) => row.address === me);
  const keep = new Set([0, 1, 2, index - 1, index, index + 1].filter((i) => i >= 0 && i < rows.length));
  const visible = [...keep].sort((a, b) => a - b);
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Your rank</h3>
        <Link href="/leaderboard" className="text-link text-sm">Full leaderboard →</Link>
      </div>
      {index < 0 && <p className="mt-2 text-sm">Not ranked yet. Your first valid upload puts this wallet on the board.</p>}
      <ol className="rank-list">
        {visible.map((i, position) => {
          const row = rows[i]!;
          const gap = position > 0 && i - visible[position - 1]! > 1;
          return (
            <li key={row.address} className={row.address === me ? "is-me" : undefined} data-gap={gap || undefined}>
              <b>#{row.rank}</b>
              <Link href={`/profile/${row.address}`} className="mono">{short(row.address)}</Link>
              {row.address === me && <span className="badge badge--live">You</span>}
              <span className="tier">{row.tier}</span>
              <span className="rank-list__value">{formatReward(row.rewardUnits)} tROINT</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
