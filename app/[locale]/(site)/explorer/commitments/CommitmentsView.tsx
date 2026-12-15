"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ago } from "@/app/components/explorer/Explorer";
import { CommitmentsTable } from "@/app/components/explorer/OnChain";
import { PAGE_SIZES, Pager } from "@/app/components/Pager";
import type { LiveAnchor } from "@/app/lib/live";
import { useNow } from "@/app/lib/use-live";
import { useWallet } from "@/app/providers/Web3Providers";

type Page = {
  anchors: LiveAnchor[];
  total: number;
  matching: number;
  page: number;
  pageSize: number;
  pages: number;
  counts: { confirmed: number; sent: number; queued: number };
  intervalMinutes: number;
  nextDueAt: string | null;
  anchoringEnabled: boolean;
};

const KINDS = [["", "All"], ["uploads", "Upload batches"], ["dataset", "Daily datasets"]] as const;
const STATUSES = [["", "Any status"], ["confirmed", "On-chain"], ["sent", "Confirming"], ["queued", "Queued"]] as const;

/** Every commitment, a page at a time, with filters kept in the URL so a view can be shared. */
export function CommitmentsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { chain } = useWallet();
  const now = useNow(5000);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const size = PAGE_SIZES.includes(Number(params.get("size")) as (typeof PAGE_SIZES)[number]) ? Number(params.get("size")) : 25;
  const kind = params.get("kind") ?? "";
  const status = params.get("status") ?? "";
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = useCallback(
    (next: Partial<{ page: number; size: number; kind: string; status: string }>) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value === "" || value === undefined || (key === "page" && value === 1) || (key === "size" && value === 25)) query.delete(key);
        else query.set(key, String(value));
      }
      router.replace(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ page: String(page), limit: String(size), ...(kind ? { kind } : {}), ...(status ? { status } : {}) });
    const load = () =>
      fetch(`/api/network/anchors?${query}`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("The network database is unavailable.");
          const body = (await response.json()) as Page;
          if (active) {
            setData(body);
            setError(null);
          }
        })
        .catch((problem: unknown) => active && setError(problem instanceof Error ? problem.message : "Couldn't load commitments."));
    void load();
    // The first page is live; older pages don't change.
    const timer = page === 1 ? window.setInterval(() => void load(), 30_000) : null;
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
    };
  }, [page, size, kind, status]);

  return (
    <div className="grid grid-cols-1 gap-4 pb-12">
      <header className="page-head">
        <p className="eyebrow m-0">{chain.name} · chain {chain.chainId}</p>
        <h1>Commitments</h1>
        <p className="lead">
          Every 10 minutes all new uploads are sealed into one Merkle root, and every finished day is published as an open dataset. Each one is a transaction on Peaq that can&apos;t be changed afterwards.
        </p>
      </header>

      <dl className="metrics metrics--4">
        <div><dt>Total</dt><dd>{data ? data.total.toLocaleString() : "—"}</dd><small>batches and datasets</small></div>
        <div><dt>On-chain</dt><dd>{data ? data.counts.confirmed.toLocaleString() : "—"}</dd><small>confirmed in a block</small></div>
        <div><dt>Confirming / queued</dt><dd>{data ? `${data.counts.sent} / ${data.counts.queued}` : "—"}</dd><small>sent automatically, oldest first</small></div>
        <div>
          <dt>Next batch</dt>
          <dd>{data?.nextDueAt ? (Date.parse(data.nextDueAt) > now ? `${Math.ceil((Date.parse(data.nextDueAt) - now) / 60000)} min` : "due") : data && !data.anchoringEnabled ? "Paused" : "—"}</dd>
          <small>sealed every {data?.intervalMinutes ?? 10} min</small>
        </div>
      </dl>

      <section className="card">
        <div className="table-toolbar">
          <div className="segmented" role="tablist" aria-label="Kind">
            {KINDS.map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={kind === value} onClick={() => go({ kind: value, page: 1 })}>{label}</button>
            ))}
          </div>
          <label className="table-toolbar__select">
            Status
            <select value={status} onChange={(event) => go({ status: event.target.value, page: 1 })}>
              {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {data && <Pager page={data.page} pages={data.pages} pageSize={data.pageSize} total={data.matching} label="commitments" onPage={(next) => go({ page: next })} />}
        {error && <p className="notice notice--warn mt-3" role="alert">{error}</p>}
        {data ? <CommitmentsTable anchors={data.anchors} now={now} ago={ago} /> : <p className="mt-3 text-sm text-muted">Loading…</p>}
        {data && data.matching > 0 && (
          <Pager page={data.page} pages={data.pages} pageSize={data.pageSize} total={data.matching} label="commitments" onPage={(next) => { go({ page: next }); window.scrollTo({ top: 0, behavior: "smooth" }); }} onPageSize={(next) => go({ size: next, page: 1 })} />
        )}
      </section>
    </div>
  );
}
