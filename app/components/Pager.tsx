"use client";

import { useState } from "react";

export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** Block-explorer style paging: range summary, First / ‹ / Page n of m / › / Last, rows per page. */
export function Pager({
  page,
  pages,
  pageSize,
  total,
  onPage,
  onPageSize,
  label = "items",
}: {
  page: number;
  pages: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  label?: string;
}) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);
  return (
    <nav className="pager" aria-label="Pagination">
      <p className="pager__summary">
        {total === 0 ? `No ${label}` : <>Showing <b>{first.toLocaleString()}–{last.toLocaleString()}</b> of <b>{total.toLocaleString()}</b> {label}</>}
      </p>
      <div className="pager__controls">
        {onPageSize && (
          <label className="pager__size">
            Rows
            <select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))}>
              {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        )}
        <button type="button" onClick={() => onPage(1)} disabled={page <= 1}>First</button>
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">‹</button>
        <span className="pager__page">Page {page.toLocaleString()} of {pages.toLocaleString()}</span>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page">›</button>
        <button type="button" onClick={() => onPage(pages)} disabled={page >= pages}>Last</button>
      </div>
    </nav>
  );
}

/** Client-side paging for lists that are already loaded (a few hundred rows at most). */
export function usePaged<T>(rows: T[], initialSize = 25) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(initialSize);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  // Filters can shrink the list below the current page.
  const current = Math.min(page, pages);
  return {
    rows: rows.slice((current - 1) * size, current * size),
    pager: { page: current, pages, pageSize: size, total: rows.length, onPage: setPage, onPageSize: (next: number) => { setSize(next); setPage(1); } },
  };
}
