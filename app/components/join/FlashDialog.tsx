"use client";

import { useEffect, useRef, useState } from "react";
import { shortAddress } from "@/app/lib/format";
import { LATEST_NODE_FIRMWARE } from "@/app/lib/node-serial";

type Registered = { name: string; owner: string } | null;

/**
 * Confirms before anything on a board is erased. A board running other firmware is erased to
 * install ROInt; a board that already is a ROInt Node is offered an update that keeps its
 * identity, or a deliberate fresh start that destroys its key.
 */
export function FlashDialog({
  board,
  wallet,
  onKeep,
  onErase,
  onClose,
}: {
  /** null: the board isn't running ROInt firmware (or didn't answer). */
  board: { nodeId: string; firmware: string } | null;
  wallet: string | null;
  onKeep: () => void;
  onErase: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [choice, setChoice] = useState<"keep" | "erase">(board ? "keep" : "erase");
  const [understood, setUnderstood] = useState(false);
  const [typed, setTyped] = useState("");
  const [registered, setRegistered] = useState<Registered | undefined>(board ? undefined : null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (!board) return;
    let active = true;
    fetch(`/api/nodes/${board.nodeId}`, { cache: "no-store" })
      .then(async (response) => (response.ok ? ((await response.json()) as { name: string; owner: string }) : null))
      .then((node) => active && setRegistered(node ? { name: node.name, owner: node.owner } : null))
      .catch(() => active && setRegistered(null));
    return () => {
      active = false;
    };
  }, [board]);

  const yours = Boolean(registered && wallet && registered.owner.toLowerCase() === wallet.toLowerCase());
  const owner = !registered ? null : yours ? "your wallet" : shortAddress(registered.owner);
  const canErase = board ? typed.trim().toUpperCase() === "ERASE" : understood;
  const close = () => dialog.current?.close();

  return (
    <dialog ref={dialog} className="modal" onClose={onClose} aria-labelledby="flash-title">
      <div className="modal__body">
        <div className="modal__head">
          <h2 id="flash-title">{board ? "This board is already a ROInt Node" : "Erase this board and install ROInt?"}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={close}>✕</button>
        </div>

        {board ? (
          <>
            <div className="flash-node">
              <b>{registered === undefined ? "Checking the network…" : registered ? registered.name : "Not claimed yet"}</b>
              <code>{board.nodeId}</code>
              <span>
                Firmware {board.firmware}
                {owner && <> · owned by {owner}</>}
              </span>
            </div>
            <div className="flash-options" role="radiogroup" aria-label="What to do with this board">
              <label className="flash-option" data-selected={choice === "keep"}>
                <input type="radio" name="flash" checked={choice === "keep"} onChange={() => setChoice("keep")} />
                <span>
                  <b>Keep this node <em className="badge badge--live">Recommended</em></b>
                  Installs firmware {LATEST_NODE_FIRMWARE}. Keeps its node ID and key, name, history, rewards, sensors, and Wi-Fi.
                </span>
              </label>
              <label className="flash-option flash-option--danger" data-selected={choice === "erase"}>
                <input type="radio" name="flash" checked={choice === "erase"} onChange={() => setChoice("erase")} />
                <span>
                  <b>Erase and start as a new node</b>
                  Wipes everything on the board, including its private key. It gets a new node ID that you claim again.
                  {registered && (
                    <> The old node <strong>{registered.name}</strong> can never upload again; its history and earned rewards stay with {owner}.</>
                  )}
                </span>
              </label>
            </div>
            {choice === "erase" && (
              <label className="flash-confirm">
                <span>This can&apos;t be undone. Type <b>ERASE</b> to confirm.</span>
                <input value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" spellCheck={false} aria-label="Type ERASE to confirm" />
              </label>
            )}
            {choice === "erase" && registered && !yours && (
              <p className="notice notice--warn m-0">
                This node belongs to another wallet. If it&apos;s being handed to you, ask the owner to transfer it instead: you keep its history and nothing is erased.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="m-0">Your board is running other firmware. Installing ROInt erases the whole board:</p>
            <ul className="flash-list">
              <li>the program on it now</li>
              <li>everything saved on it: Wi-Fi, settings, and files</li>
            </ul>
            <p className="m-0">It then becomes a new ROInt Node, with its own key created on the chip.</p>
            <p className="notice m-0">
              <strong>Was this board already a ROInt Node?</strong> Don&apos;t erase it. Close this and click <b>Reconnect board</b>: a node that is starting up can take up to 30 seconds to answer.
            </p>
            <label className="flash-check">
              <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
              I understand everything on this board will be erased.
            </label>
          </>
        )}

        <div className="modal__foot">
          <button type="button" className="button button--secondary" onClick={close}>Cancel</button>
          {choice === "keep" ? (
            <button type="button" className="button button--primary" onClick={() => { close(); onKeep(); }}>Install and keep this node</button>
          ) : (
            <button type="button" className="button button--danger" disabled={!canErase} onClick={() => { close(); onErase(); }}>
              {board ? "Erase and start fresh" : "Erase and install"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
