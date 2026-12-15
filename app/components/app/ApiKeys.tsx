"use client";

import { useCallback, useEffect, useState } from "react";
import { getAddress } from "viem";
import { createSiweMessage } from "viem/siwe";
import { Sparkline } from "@/app/components/wallet/ProfileView";
import Link from "@/app/i18n/Link";
import { getProvider, useWallet } from "@/app/providers/Web3Providers";

type Limits = { minute: number; day: number };
type Key = { id: string; name: string; prefix: string; tier: "free" | "research"; limits: Limits; createdAt: string; lastUsedAt: string | null; revokedAt: string | null; usage: { day: string; requests: number }[] };
type KeysResponse = { wallet: string; keys: Key[]; anonymous: Limits; max: number };

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function friendly(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? (error as { code: unknown }).code : null;
  if (code === 4001) return "You cancelled the signature in your wallet.";
  return error instanceof Error ? error.message : "Something went wrong.";
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "never");

/** Free API keys for the ROInt Open API: sign in with the wallet, create, copy once, revoke, usage. */
export function ApiKeysPage() {
  const wallet = useWallet();
  const [session, setSession] = useState<string | null | undefined>(undefined);
  const [data, setData] = useState<KeysResponse | null>(null);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<{ key: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const who = (await (await fetch("/api/auth/session", { cache: "no-store" })).json()) as { address: string | null };
    setSession(who.address);
    if (!who.address) return setData(null);
    const response = await fetch("/api/keys", { cache: "no-store" });
    if (response.ok) setData((await response.json()) as KeysResponse);
  }, []);
  useEffect(() => {
    const first = window.setTimeout(() => void load().catch(() => setSession(null)), 0);
    return () => window.clearTimeout(first);
  }, [load]);

  const signedInAs = session && wallet.address?.toLowerCase() === session ? session : null;

  async function signIn() {
    const provider = getProvider();
    if (!provider || !wallet.address) return;
    setBusy("Confirm the sign-in message in your wallet…");
    setError(null);
    try {
      const { nonce } = (await (await fetch("/api/auth/nonce", { method: "POST" })).json()) as { nonce: string };
      const message = createSiweMessage({
        domain: window.location.host,
        address: getAddress(wallet.address),
        statement: "Sign in to ROInt.network to manage your API keys. This costs nothing and sends no transaction.",
        uri: window.location.origin,
        version: "1",
        chainId: wallet.chainId ?? wallet.chain.chainId,
        nonce,
        issuedAt: new Date(),
        expirationTime: new Date(Date.now() + 10 * 60_000),
      });
      const signature = (await provider.request({ method: "personal_sign", params: [utf8Hex(message), wallet.address] })) as string;
      const response = await fetch("/api/auth/siwe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, signature }) });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error ?? "Sign-in failed.");
      await load();
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(null);
    }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setFresh(null);
    await load();
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy("Creating…");
    setError(null);
    try {
      const response = await fetch("/api/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const body = (await response.json()) as { key?: string; error?: string };
      if (!response.ok || !body.key) throw new Error(body.error ?? "Couldn't create the key.");
      setFresh({ key: body.key, name });
      setCopied(false);
      setName("");
      await load();
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(null);
    }
  }

  async function revoke(key: Key) {
    if (!window.confirm(`Revoke "${key.name}"? Requests with it are refused immediately. This can't be undone.`)) return;
    setBusy("Revoking…");
    await fetch(`/api/keys/${key.id}`, { method: "DELETE" }).catch(() => undefined);
    setBusy(null);
    await load();
  }

  const active = data?.keys.filter((key) => !key.revokedAt) ?? [];
  const revoked = data?.keys.filter((key) => key.revokedAt) ?? [];
  const example = fresh?.key ?? `${active[0]?.prefix ?? "roint_"}…`;

  return (
    <div className="grid grid-cols-1 gap-4">
      {!wallet.address ? (
        <section className="card">
          <h3 className="m-0">Connect your wallet</h3>
          <p className="mt-2 text-sm">API keys belong to a wallet. You sign one message to sign in: no email, no password, no transaction.</p>
          <button type="button" className="button button--primary mt-3" onClick={() => void wallet.connect()} disabled={wallet.isConnecting}>{wallet.isConnecting ? "Connecting…" : "Connect wallet"}</button>
        </section>
      ) : !signedInAs ? (
        <section className="card">
          <h3 className="m-0">Sign in to manage keys</h3>
          <p className="mt-2 text-sm">
            Sign one message with {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)} (Sign-In with Ethereum). It costs nothing, sends no transaction, and keeps you signed in on this browser for 24 hours.
          </p>
          <button type="button" className="button button--brand mt-3" onClick={() => void signIn()} disabled={busy !== null || session === undefined}>{busy ?? "Sign in with wallet"}</button>
          <p className="mt-3 text-xs text-muted">By signing in you agree to the <Link href="/terms#api" className="text-link" target="_blank">Terms of Use</Link>, including fair use of the API. We keep only a hash of each key (<Link href="/privacy#collect" className="text-link" target="_blank">Privacy Policy</Link>).</p>
        </section>
      ) : (
        <>
          {fresh && (
            <section className="card key-reveal" role="status">
              <h3 className="m-0">Your new key: {fresh.name}</h3>
              <p className="mt-1 text-sm"><strong>Copy it now.</strong> For your safety we store only a fingerprint of it, so it can&apos;t be shown again.</p>
              <div className="key-reveal__row">
                <code>{fresh.key}</code>
                <button type="button" className="button button--primary button--small" onClick={() => void navigator.clipboard?.writeText(fresh.key).then(() => setCopied(true))}>{copied ? "Copied ✓" : "Copy"}</button>
              </div>
            </section>
          )}

          <section className="card">
            <div className="card-head">
              <h3 className="m-0">Your keys</h3>
              <span className="text-sm text-muted">
                Signed in as <span className="mono">{signedInAs.slice(0, 6)}…{signedInAs.slice(-4)}</span> · <button type="button" className="text-link" onClick={() => void signOut()}>Sign out</button>
              </span>
            </div>
            <form className="key-form" onSubmit={(event) => void create(event)}>
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder="Key name, e.g. my-air-dashboard" aria-label="Key name" />
              <button type="submit" className="button button--primary" disabled={busy !== null || !name.trim() || active.length >= (data?.max ?? 10)}>{busy === "Creating…" ? "Creating…" : "Create key"}</button>
            </form>
            {active.length === 0 ? (
              <p className="mt-3 mb-0 text-sm text-muted">No keys yet. The API works without one at the anonymous limit; a free key raises it.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Key</th><th>Tier</th><th>Requests today</th><th>Last 30 days</th><th>Last used</th><th /></tr></thead>
                  <tbody>
                    {active.map((key) => (
                      <tr key={key.id}>
                        <td><b className="text-ink">{key.name}</b><small className="block text-muted">created {when(key.createdAt)}</small></td>
                        <td className="mono">{key.prefix}…</td>
                        <td><span className="tier">{key.tier}</span><small className="block text-muted">{key.limits.minute.toLocaleString()}/min · {key.limits.day.toLocaleString()}/day</small></td>
                        <td className="mono">{(key.usage.at(-1)?.requests ?? 0).toLocaleString()}</td>
                        <td className="key-spark"><Sparkline values={key.usage.map((day) => day.requests)} /><small className="text-muted">{key.usage.reduce((sum, day) => sum + day.requests, 0).toLocaleString()} total</small></td>
                        <td>{when(key.lastUsedAt)}</td>
                        <td><button type="button" className="button button--secondary button--small" onClick={() => void revoke(key)} disabled={busy !== null}>Revoke</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {revoked.length > 0 && <p className="mt-3 mb-0 text-xs text-muted">{revoked.length} revoked key{revoked.length > 1 ? "s" : ""} no longer work.</p>}
          </section>
        </>
      )}

      {error && <p className="notice notice--warn m-0" role="alert">{error}</p>}

      <div className="explorer__grid">
        <section className="card min-w-0">
          <h3 className="m-0">Quickstart</h3>
          <p className="mt-1 text-sm">Send the key as <code>X-API-Key</code> (or <code>Authorization: Bearer</code>). Every response tells you how many requests you have left.</p>
          <pre className="code-block">{`curl -H "X-API-Key: ${example}" \\
  "${typeof window === "undefined" ? "" : window.location.origin}/v1/nodes?origin=real"

# X-RateLimit-Limit: 300
# X-RateLimit-Remaining: 299
# X-RateLimit-Reset: 41`}</pre>
          <p className="mt-2 mb-0 text-sm">The full contract: <a className="text-link" href="/v1/openapi.json" target="_blank" rel="noopener noreferrer">/v1/openapi.json</a> (OpenAPI 3.1). Everything it serves is open data (CC BY 4.0).</p>
        </section>
        <section className="card">
          <h3 className="m-0">Limits</h3>
          <div className="table-wrap">
          <table className="data-table data-table--compact" style={{ minWidth: 0 }}>
            <thead><tr><th>Tier</th><th>Per minute</th><th>Per day</th></tr></thead>
            <tbody>
              <tr><td>No key</td><td>{data?.anonymous.minute ?? 30}</td><td>{(data?.anonymous.day ?? 1000).toLocaleString()}</td></tr>
              <tr><td>Free key</td><td>300</td><td>50,000</td></tr>
              <tr><td>Research</td><td>1,200</td><td>500,000</td></tr>
            </tbody>
          </table>
          </div>
          <p className="mt-2 mb-0 text-xs text-muted">All free. Research limits are granted on request for universities and open projects. Over the limit you get 429 with Retry-After.</p>
        </section>
      </div>
    </div>
  );
}
