"use client";

import { useEffect, useId, useRef, useState } from "react";
import { NodeAvatar } from "@/app/components/node/NodeAvatar";
import {
  NAME_MAX,
  NODE_AVATARS,
  defaultNodeName,
  nodeIdentityMessage,
  nodeNameProblem,
  typingNodeName,
  suggestNodeNames,
} from "@/app/lib/node-identity";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";

type Check = { state: "idle" | "checking" | "ok" | "bad"; reason?: string };

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

/** Checks a name against the standard right away and against the network after a short pause. */
export function useNameCheck(name: string, nodeId: string | null) {
  const [remote, setRemote] = useState<{ name: string; check: Check } | null>(null);
  const local = name ? nodeNameProblem(name) : null;
  useEffect(() => {
    if (!name || local) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const response = await fetch(`/api/nodes/name-check?name=${encodeURIComponent(name)}${nodeId ? `&node=${nodeId}` : ""}`).catch(() => null);
      const data = (await response?.json().catch(() => null)) as { available?: boolean; reason?: string | null } | null;
      if (active) setRemote({ name, check: data?.available ? { state: "ok" } : { state: "bad", reason: data?.reason ?? "Couldn't check this name." } });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [name, nodeId, local]);
  if (!name) return { state: "idle" } as Check;
  if (local) return { state: "bad", reason: local } as Check;
  return remote?.name === name ? remote.check : ({ state: "checking" } as Check);
}

/** Name field with live validation and one-tap suggestions. Shared by the editor and the join flow. */
export function NameField({ nodeId, city, value, onChange, check }: { nodeId: string; city: string | null; value: string; onChange: (value: string) => void; check: Check }) {
  const id = useId();
  return (
    <div className="name-field">
      <label htmlFor={id}>Node name</label>
      <div className="name-field__input" data-state={check.state}>
        <input
          id={id}
          value={value}
          maxLength={NAME_MAX + 4}
          placeholder={defaultNodeName(nodeId)}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onChange(typingNodeName(event.target.value))}
          aria-describedby={`${id}-hint`}
        />
        <span aria-hidden="true">{check.state === "ok" ? "✓" : check.state === "bad" ? "!" : check.state === "checking" ? "…" : ""}</span>
      </div>
      <p id={`${id}-hint`} className={check.state === "bad" ? "name-field__hint name-field__hint--bad" : "name-field__hint"} role="status">
        {check.state === "bad"
          ? check.reason
          : check.state === "ok"
            ? "Available."
            : `Leave empty to keep the automatic name, ${defaultNodeName(nodeId)}. 3–24 lowercase letters, numbers, and hyphens; unique on the network.`}
      </p>
      <div className="name-field__ideas">
        {suggestNodeNames(nodeId, city).map((idea) => (
          <button key={idea} type="button" onClick={() => onChange(idea)}>{idea}</button>
        ))}
      </div>
    </div>
  );
}

export function AvatarPicker({ nodeId, value, onChange }: { nodeId: string; value: string; onChange: (value: string) => void }) {
  return (
    <fieldset className="avatar-picker">
      <legend>Avatar</legend>
      <div>
        {NODE_AVATARS.map((avatar) => (
          <button key={avatar.id} type="button" aria-pressed={value === avatar.id} onClick={() => onChange(avatar.id)} title={avatar.label}>
            <NodeAvatar avatar={avatar.id} nodeId={nodeId} size={40} />
            <span>{avatar.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Dialog where the owner renames a node and picks its avatar; the change is signed by their wallet. */
export function NodeIdentityEditor({
  node,
  onClose,
  onSaved,
}: {
  node: { id: string; name: string; custom: boolean; avatar: string; city: string | null };
  onClose: () => void;
  onSaved: (identity: { name: string; custom: boolean; avatar: string }) => void;
}) {
  const wallet = useWallet();
  const [name, setName] = useState(node.custom ? node.name : "");
  const [avatar, setAvatar] = useState(node.avatar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const check = useNameCheck(name, node.id);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const unchanged = (name || null) === (node.custom ? node.name : null) && avatar === node.avatar;
  const canSave = !busy && !unchanged && (name === "" || check.state === "ok") && Boolean(wallet.address);

  async function save() {
    if (!wallet.address || !getProvider()) return;
    setBusy(true);
    setError(null);
    try {
      const issuedAt = new Date().toISOString();
      const chosen = name || null;
      const signature = (await getProvider()!.request({ method: "personal_sign", params: [utf8Hex(nodeIdentityMessage(node.id, chosen, avatar, issuedAt)), wallet.address] })) as string;
      const response = await fetch(`/api/nodes/${node.id}/identity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: chosen, avatar, issuedAt, signature }),
      });
      const result = (await response.json()) as { name?: string; custom?: boolean; avatar?: string; error?: string };
      if (!response.ok || !result.name) throw new Error(result.error ?? `Could not save (HTTP ${response.status}).`);
      onSaved({ name: result.name, custom: Boolean(result.custom), avatar: result.avatar ?? avatar });
      onClose();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Could not save.";
      setError(/reject|denied/i.test(message) ? "You cancelled the signature in your wallet." : message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="modal" onClose={onClose} aria-labelledby={`edit-${node.id}`}>
      <form method="dialog" className="modal__body" onSubmit={(event) => { event.preventDefault(); if (canSave) void save(); }}>
        <div className="modal__head">
          <h2 id={`edit-${node.id}`}>Name your node</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={() => dialog.current?.close()}>✕</button>
        </div>
        <div className="identity-preview">
          <NodeAvatar avatar={avatar} nodeId={node.id} size={56} />
          <div>
            <b>{name || defaultNodeName(node.id)}</b>
            <code>{node.id}</code>
          </div>
        </div>
        <NameField nodeId={node.id} city={node.city} value={name} onChange={setName} check={check} />
        <AvatarPicker nodeId={node.id} value={avatar} onChange={setAvatar} />
        {error && <p className="notice notice--warn" role="alert">{error}</p>}
        <div className="modal__foot">
          <p className="text-xs text-muted">Your wallet signs the change; nothing is sent on-chain and it costs nothing.</p>
          <button type="button" className="button button--secondary" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="button button--primary" disabled={!canSave}>{busy ? "Confirm in wallet…" : "Save"}</button>
        </div>
      </form>
    </dialog>
  );
}
