"use client";

import { useEffect, useMemo, useState } from "react";
import { requestUrl, samples, type Operation } from "@/app/lib/openapi-view";

// Kept for this tab only (sessionStorage), so a key typed here is not left on the device.
const KEY_STORAGE = "roint:api-key";

/** Where a real value for a path parameter can be found, for "Use real example". */
const HINTS: Record<string, { list: string; field: string }> = {
  "id@/nodes/{id}": { list: "/nodes?limit=1&origin=real", field: "id" },
  "id@/nodes/{id}/readings": { list: "/nodes?limit=1&origin=real", field: "id" },
  "id@/nodes/{id}/uptime": { list: "/nodes?limit=1&origin=real", field: "id" },
  "hash@/uploads/{hash}": { list: "/uploads?limit=1", field: "hash" },
  "id@/commitments/{id}": { list: "/commitments?limit=1&status=confirmed", field: "id" },
  "day@/datasets/{day}": { list: "/datasets", field: "day" },
  "id@/sessions/{id}": { list: "/sessions?limit=1&status=unverified", field: "id" },
  "number@/rewards/epochs/{number}": { list: "/rewards/epochs", field: "number" },
  "address@/rewards/{address}": { list: "/nodes?limit=1&origin=real", field: "owner" },
  "id@/models/{id}": { list: "/models", field: "id" },
  "id@/models/{id}/predict": { list: "/models", field: "id" },
};

type Result = { status: number; ms: number; headers: [string, string][]; body: string };

function readKey(): string {
  try {
    window.localStorage.removeItem(KEY_STORAGE); // where earlier versions kept it
    return window.sessionStorage.getItem(KEY_STORAGE) ?? "";
  } catch {
    return "";
  }
}

/** Parameters, code samples, and a live request against this server's /v1. */
export function TryIt({ op }: { op: Operation }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(op.params.map((param) => [param.name, param.in === "path" ? param.example ?? "" : ""])));
  const [body, setBody] = useState(op.bodyExample ?? "");
  const [apiKey, setApiKey] = useState("");
  const [useKey, setUseKey] = useState(false);
  const [lang, setLang] = useState<"curl" | "js" | "python">("curl");
  const [origin, setOrigin] = useState("https://roint.network");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ready = window.setTimeout(() => {
      setOrigin(window.location.origin);
      const stored = readKey();
      setApiKey(stored);
      setUseKey(Boolean(stored));
    }, 0);
    return () => window.clearTimeout(ready);
  }, []);

  const base = `${origin}/v1`;
  const url = requestUrl(base, op, values);
  const code = useMemo(() => samples(op, url, useKey && Boolean(apiKey)), [op, url, useKey, apiKey]);
  const missing = op.params.filter((param) => param.in === "path" && !values[param.name]);
  const hinted = op.params.filter((param) => param.in === "path" && HINTS[`${param.name}@${op.path}`]);

  async function fillReal() {
    for (const param of hinted) {
      const hint = HINTS[`${param.name}@${op.path}`]!;
      const response = await fetch(`/v1${hint.list}`).catch(() => null);
      const json = (await response?.json().catch(() => null)) as { data?: Record<string, unknown>[] } | null;
      const value = json?.data?.[0]?.[hint.field];
      if (value !== undefined) setValues((current) => ({ ...current, [param.name]: String(value) }));
    }
  }

  async function send() {
    setBusy(true);
    const started = performance.now();
    try {
      if (useKey && apiKey) {
        try {
          window.sessionStorage.setItem(KEY_STORAGE, apiKey);
        } catch {
          // Storage unavailable: the key still works for this request.
        }
      }
      const headers: Record<string, string> = {};
      if (useKey && apiKey) headers["X-API-Key"] = apiKey;
      if (op.method === "post") headers["Content-Type"] = "application/json";
      const response = await fetch(requestUrl("/v1", op, values), { method: op.method.toUpperCase(), headers, body: op.method === "post" ? body : undefined });
      const text = await response.text();
      let pretty = text;
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // CSV or plain text: shown as is.
      }
      const shown = [...response.headers.entries()].filter(([name]) => /^x-ratelimit|^x-roint|^retry-after|^content-type/i.test(name));
      setResult({ status: response.status, ms: Math.round(performance.now() - started), headers: shown, body: pretty.length > 20_000 ? `${pretty.slice(0, 20_000)}\n… (truncated)` : pretty });
    } catch {
      setResult({ status: 0, ms: 0, headers: [], body: "The request didn't reach the server." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tryit">
      {op.params.length > 0 && (
        <div className="tryit__params">
          {op.params.map((param) => (
            <label key={param.name}>
              <span><code>{param.name}</code>{param.required && <em>required</em>}<small>{param.in}</small></span>
              {param.values ? (
                <select value={values[param.name] ?? ""} onChange={(event) => setValues({ ...values, [param.name]: event.target.value })}>
                  <option value="">{param.defaultValue ? `default (${param.defaultValue})` : "—"}</option>
                  {param.values.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              ) : (
                <input value={values[param.name] ?? ""} onChange={(event) => setValues({ ...values, [param.name]: event.target.value })} placeholder={param.defaultValue ? `default ${param.defaultValue}` : param.type} spellCheck={false} />
              )}
            </label>
          ))}
          {hinted.length > 0 && <button type="button" className="text-link tryit__fill" onClick={() => void fillReal()}>Use real example →</button>}
        </div>
      )}
      {op.method === "post" && (
        <label className="tryit__body">
          <span>Request body (JSON)</span>
          <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={3} spellCheck={false} />
        </label>
      )}

      <div className="tryit__code">
        <div className="tryit__tabs" role="tablist" aria-label="Language">
          {(["curl", "js", "python"] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={lang === key} onClick={() => setLang(key)}>{key === "js" ? "JavaScript" : key === "python" ? "Python" : "curl"}</button>
          ))}
          <button type="button" className="tryit__copy" onClick={() => void navigator.clipboard?.writeText(code[lang])}>Copy</button>
        </div>
        <pre>{code[lang]}</pre>
      </div>

      <div className="tryit__send">
        <label className="tryit__key">
          <input type="checkbox" checked={useKey} onChange={(event) => setUseKey(event.target.checked)} />
          Send my API key
          {useKey && <input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="roint_…" autoComplete="off" spellCheck={false} />}
        </label>
        <button type="button" className="button button--primary button--small" onClick={() => void send()} disabled={busy || missing.length > 0}>
          {busy ? "Sending…" : missing.length ? `Fill ${missing.map((param) => param.name).join(", ")}` : "Send request"}
        </button>
      </div>

      {result && (
        <div className="tryit__result">
          <p>
            <b data-ok={result.status >= 200 && result.status < 300}>{result.status || "Error"}</b> · {result.ms} ms
            {result.headers.map(([name, value]) => <span key={name}> · <code>{name}: {value}</code></span>)}
          </p>
          <pre>{result.body}</pre>
        </div>
      )}
    </div>
  );
}
