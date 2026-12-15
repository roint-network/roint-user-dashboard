"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { UploadsTable } from "@/app/components/explorer/Explorer";
import { PAGE_SIZES, Pager } from "@/app/components/Pager";
import type { LiveUpload } from "@/app/lib/live";
import { useNow } from "@/app/lib/use-live";

type Page = { uploads: LiveUpload[]; page: number; pageSize: number; total: number; pages: number };
type Stats = { nodes: number; online: number; nodeList: { id: string; name: string }[] };

const QUALITY = [["", "All"], ["valid", "Valid"], ["flagged", "Flagged"]] as const;

/** Every upload, a page at a time; filters live in the URL. Page 1 refreshes itself. */
export function UploadsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const now = useNow(5000);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const size = PAGE_SIZES.includes(Number(params.get("size")) as (typeof PAGE_SIZES)[number]) ? Number(params.get("size")) : 25;
  const quality = params.get("quality") ?? "";
  const node = params.get("node") ?? "";
  const origin = params.get("origin") ?? "";
  const [data, setData] = useState<Page | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [day, setDay] = useState<{ uploads: number; valid: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);

  const go = useCallback(
    (next: Partial<{ page: number; size: number; quality: string; node: string; origin: string }>) => {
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
    void fetch("/api/network/stats", { cache: "no-store" }).then((response) => response.json() as Promise<Stats>).then(setStats).catch(() => undefined);
    // Counted from the same uploads as the list, so the numbers always agree.
    const count = (quality?: string) =>
      fetch(`/api/network/uploads?page=1&limit=1&minutes=1440${quality ? `&quality=${quality}` : ""}`, { cache: "no-store" })
        .then((response) => response.json() as Promise<{ total: number }>)
        .then((body) => body.total);
    void Promise.all([count(), count("valid")]).then(([uploads, valid]) => setDay({ uploads, valid })).catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    seen.current = null;
    const query = new URLSearchParams({ page: String(page), limit: String(size), ...(quality ? { quality } : {}), ...(node ? { node } : {}), ...(origin ? { origin } : {}) });
    const load = () =>
      fetch(`/api/network/uploads?${query}`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("The network database is unavailable.");
          const body = (await response.json()) as Page;
          if (!active) return;
          // Highlight rows that arrived since the last refresh.
          if (seen.current) {
            const added = body.uploads.filter((upload) => !seen.current!.has(upload.hash)).map((upload) => upload.hash);
            if (added.length) {
              setFresh(new Set(added));
              window.setTimeout(() => setFresh(new Set()), 2500);
            }
          }
          seen.current = new Set(body.uploads.map((upload) => upload.hash));
          setData(body);
          setError(null);
        })
        .catch((problem: unknown) => active && setError(problem instanceof Error ? problem.message : "Couldn't load uploads."));
    void load();
    const timer = page === 1 ? window.setInterval(() => void load(), 10_000) : null;
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
    };
  }, [page, size, quality, node, origin]);

  return (
    <div className="grid grid-cols-1 gap-4 pb-12">
      <header className="page-head">
        <p className="eyebrow m-0">Live network</p>
        <h1>Uploads</h1>
        <p className="lead">Every reading a ROInt Node sends is signed with its chip key, checked on arrival, and sealed into an on-chain Merkle root within about 10 minutes.</p>
      </header>

      <dl className="metrics metrics--4">
        <div><dt>{quality || node || origin ? "Matching" : "All uploads"}</dt><dd>{data ? data.total.toLocaleString() : "—"}</dd><small>{quality || node || origin ? "with these filters" : "since the network started"}</small></div>
        <div><dt>Last 24 hours</dt><dd>{day ? day.uploads.toLocaleString() : "—"}</dd><small>uploads from every node</small></div>
        <div><dt>Valid (24 h)</dt><dd>{day && day.uploads ? `${Math.round((day.valid / day.uploads) * 100)}%` : "—"}</dd><small>passed every quality check</small></div>
        <div><dt>Nodes online</dt><dd>{stats ? `${stats.online} / ${stats.nodes}` : "—"}</dd><small>uploaded in the last 2 minutes</small></div>
      </dl>

      <section className="card">
        <div className="table-toolbar">
          <div className="segmented" role="tablist" aria-label="Quality">
            {QUALITY.map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={quality === value} onClick={() => go({ quality: value, page: 1 })}>{label}</button>
            ))}
          </div>
          <label className="table-toolbar__select">
            Source
            <select value={origin} onChange={(event) => go({ origin: event.target.value, page: 1 })}>
              <option value="">Real and simulated</option>
              <option value="real">Real nodes</option>
              <option value="simulated">Simulated nodes</option>
            </select>
          </label>
          <label className="table-toolbar__select">
            Node
            <select value={node} onChange={(event) => go({ node: event.target.value, page: 1 })}>
              <option value="">All nodes</option>
              {stats?.nodeList.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
        {data && <Pager page={data.page} pages={data.pages} pageSize={data.pageSize} total={data.total} label="uploads" onPage={(next) => go({ page: next })} />}
        {page === 1 && data && <p className="mt-2 mb-0 text-xs text-muted"><span className="live-pill" data-state="live"><i />Live</span> New uploads appear at the top every 10 seconds.</p>}
        {error && <p className="notice notice--warn mt-3" role="alert">{error}</p>}
        {data ? <UploadsTable uploads={data.uploads} now={now} fresh={fresh} /> : <p className="mt-3 text-sm text-muted">Loading…</p>}
        {data && data.total > 0 && (
          <Pager page={data.page} pages={data.pages} pageSize={data.pageSize} total={data.total} label="uploads" onPage={(next) => { go({ page: next }); window.scrollTo({ top: 0, behavior: "smooth" }); }} onPageSize={(next) => go({ size: next, page: 1 })} />
        )}
      </section>
    </div>
  );
}
