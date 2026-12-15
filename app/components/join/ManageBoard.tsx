"use client";

import Link from "@/app/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { flashNodeFirmware, LATEST_NODE_FIRMWARE, NodeSerial, type NodeMessage } from "@/app/lib/node-serial";
import { ownershipMessage } from "@/app/lib/ownership";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";

type Identity = { nodeId: string; publicKey: string; chip: string; firmware: string };
type NetworkNode = { id: string; name: string; avatar: string; verified: boolean; owner: string; board: "esp32" | "esp32-s3"; sensors: { sensor: string; pin: number }[]; city: string | null; country: string | null; online: boolean };
type Lookup = { state: "mine"; node: NetworkNode } | { state: "other"; node: NetworkNode } | { state: "new" };

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

/**
 * For a board that is already a ROInt node: plug it in and change its Wi-Fi, update its
 * firmware, or refresh its location, without repeating the join. The node keeps its ID,
 * name, rewards, and history, because its identity is the key stored on the chip.
 */
export function ManageBoard({ onNewBoard }: { onNewBoard: () => void }) {
  const wallet = useWallet();
  const serialRef = useRef<NodeSerial | null>(null);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [notRoint, setNotRoint] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [wifi, setWifi] = useState<{ ip?: string; upload?: number; online?: boolean }>({});
  const watching = useRef(false);

  useEffect(() => {
    void fetch("/api/server-info")
      .then((response) => response.json() as Promise<{ serverUrl: string | null }>)
      .then((info) => info.serverUrl && setServerUrl(info.serverUrl))
      .catch(() => undefined);
    return () => void serialRef.current?.close();
  }, []);

  function onMessage(message: NodeMessage) {
    if (message.type !== "status") return;
    if (message.status === "wifi_connected") setWifi((current) => ({ ...current, ip: message.ip }));
    if (message.status === "upload_ok" || message.status === "upload_error") setWifi((current) => ({ ...current, upload: message.http_code }));
  }

  async function readIdentity(serial: NodeSerial, attempts: number): Promise<Identity | null> {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      try {
        const reply = await serial.request({ command: "identity" }, (message) => message.type === "identity", "the node identity", 2500);
        if (reply.node_id && reply.public_key && reply.firmware?.endsWith("-node")) return { nodeId: reply.node_id, publicKey: reply.public_key, chip: reply.chip ?? "", firmware: reply.firmware };
        return null;
      } catch {
        // The board may still be booting; ask again.
      }
    }
    return null;
  }

  /** After an update the first start can format the offline buffer (~10–20 s), so wait longer. */
  async function identify(port: SerialPort, attempts = 4): Promise<Identity | null> {
    const serial = new NodeSerial(port, onMessage, () => undefined);
    await serial.open();
    serialRef.current = serial;
    const found = await readIdentity(serial, attempts);
    setIdentity(found);
    setNotRoint(!found);
    if (!found) return null;
    const response = await fetch(`/api/nodes/${found.nodeId}`, { cache: "no-store" });
    if (response.status === 404) {
      setLookup({ state: "new" });
      return found;
    }
    const node = (await response.json()) as NetworkNode;
    setLookup({ state: wallet.address && node.owner.toLowerCase() === wallet.address.toLowerCase() ? "mine" : "other", node });
    return found;
  }

  async function connect() {
    setError(null);
    setDone(null);
    if (!window.isSecureContext || !navigator.serial) return setError("USB access needs Chrome or Edge on a desktop, on https:// or localhost.");
    setBusy("Choose your board in the browser prompt…");
    try {
      await serialRef.current?.close();
      const port = await navigator.serial.requestPort();
      setBusy("Reading the board's identity…");
      await identify(port);
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setBusy(null);
    }
  }

  async function changeWifi() {
    const serial = serialRef.current;
    if (!serial || !lookup || lookup.state !== "mine") return;
    setError(null);
    setDone(null);
    setWifi({});
    try {
      setBusy("Sending the new Wi-Fi to your node…");
      const reply = await serial.request(
        { command: "configure_network", ssid, password, server: serverUrl, interval_s: 10 },
        (message) => message.status === "network_configured" || message.status === "network_config_error",
        "the node to save Wi-Fi settings",
      );
      if (reply.status === "network_config_error") throw new Error(reply.detail ?? "The node rejected the Wi-Fi settings.");
      setBusy("Waiting for the node to join the new Wi-Fi and upload…");
      // Done once the network itself reports the node online again.
      watching.current = true;
      const started = Date.now();
      while (watching.current && Date.now() - started < 90_000) {
        await new Promise((resolve) => setTimeout(resolve, 4000));
        const node = (await (await fetch(`/api/nodes/${lookup.node.id}`, { cache: "no-store" })).json()) as { online?: boolean; lastSeenAt?: string | null };
        if (node.online && node.lastSeenAt && Date.parse(node.lastSeenAt) > started) {
          setWifi((current) => ({ ...current, online: true }));
          setDone(`${lookup.node.name} is back online on “${ssid}”. Same node, same rewards and history.`);
          return;
        }
      }
      throw new Error("The node saved the Wi-Fi but hasn't uploaded yet. Check the password, that the network is 2.4 GHz, and that the server address is reachable from it.");
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      watching.current = false;
      setBusy(null);
    }
  }

  async function updateFirmware() {
    const serial = serialRef.current;
    if (!serial || !identity) return;
    setError(null);
    setDone(null);
    setProgress(0);
    setBusy("Updating firmware… keep the cable connected. The node ID, sensors, and Wi-Fi are kept.");
    try {
      const port = serial.port;
      await serial.close();
      serialRef.current = null;
      await flashNodeFirmware(port, /s3/i.test(identity.chip) ? "esp32-s3" : "esp32", setProgress, () => undefined, { erase: false });
      setBusy("Restarting… the first start after an update can take up to 30 seconds.");
      const after = await identify(port, 16);
      if (!after) throw new Error("The firmware was installed, but the board hasn't answered yet. Wait a few seconds and click Connect again.");
      setDone(`Firmware updated to ${after.firmware}. ${after.nodeId === identity.nodeId ? "Same node ID." : "The node ID changed: contact support."}`);
    } catch (problem) {
      setError(`${errorText(problem)} If it keeps failing, hold the BOOT button while it connects.`);
    } finally {
      setBusy(null);
    }
  }

  /** Re-runs the hardware + wallet check so the network records the node's new city (from this connection's IP). */
  async function refreshLocation() {
    const serial = serialRef.current;
    if (!serial || !identity || !lookup || lookup.state !== "mine" || !wallet.address || !getProvider()) return;
    setError(null);
    setDone(null);
    try {
      setBusy("Getting a one-time challenge…");
      const { challenge } = (await (await fetch("/api/nodes/challenge", { method: "POST" })).json()) as { challenge?: string };
      if (!challenge) throw new Error("Could not get a challenge.");
      setBusy("Your board is signing the challenge…");
      const signed = await serial.request({ command: "sign", challenge }, (message) => message.type === "signature" && message.challenge === challenge, "the board's signature", 6000);
      setBusy("Confirm in your wallet…");
      const ownerSignature = await getProvider()!.request({ method: "personal_sign", params: [utf8Hex(ownershipMessage(identity.nodeId, challenge)), wallet.address] });
      setBusy("Updating the node…");
      const response = await fetch("/api/nodes/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId: identity.nodeId, publicKey: identity.publicKey, board: lookup.node.board, chip: identity.chip, firmware: identity.firmware, sensors: lookup.node.sensors, challenge, deviceSignature: signed.signature, owner: wallet.address, ownerSignature }),
      });
      const result = (await response.json()) as { city?: string | null; country?: string | null; error?: string };
      if (!response.ok) throw new Error(result.error ?? `Update failed (HTTP ${response.status}).`);
      setDone(`Location updated to ${[result.city, result.country].filter(Boolean).join(", ") || "unknown"}.`);
      setLookup({ state: "mine", node: { ...lookup.node, city: result.city ?? null, country: result.country ?? null } });
    } catch (problem) {
      setError(/reject|denied/i.test(errorText(problem)) ? "You cancelled the signature in your wallet." : errorText(problem));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card manage-board">
      <h2 className="m-0">Manage a node you already have</h2>
      <p className="mt-2">
        Moved house, new router, or new Wi-Fi password? Plug the node in by USB. It keeps its node ID, name, rewards, and
        history; only the setting you change is updated. Nothing is set up from scratch.
      </p>

      {!identity && (
        <div className="button-row mt-4">
          <button type="button" className="button button--primary" onClick={() => void connect()} disabled={busy !== null}>Plug in &amp; connect</button>
          <button type="button" className="button button--secondary" onClick={onNewBoard}>It&apos;s a new board</button>
        </div>
      )}

      {notRoint && (
        <p className="notice mt-4">This board isn&apos;t running ROInt node firmware, so it isn&apos;t a node yet. <button type="button" className="text-link" onClick={onNewBoard}>Add it as a new node →</button></p>
      )}

      {identity && lookup?.state === "new" && (
        <p className="notice mt-4">This board has ROInt firmware (ID <code>{identity.nodeId}</code>) but was never claimed. <button type="button" className="text-link" onClick={onNewBoard}>Finish adding it →</button></p>
      )}

      {identity && lookup?.state === "other" && (
        <p className="notice notice--warn mt-4">
          This is <b>{lookup.node.name}</b>, owned by another wallet{wallet.address ? "" : " (or connect your wallet first)"}. Only its owner can change it.
          Transfers between wallets aren&apos;t supported yet.
        </p>
      )}

      {identity && lookup?.state === "mine" && (
        <div className="manage-board__body">
          <div className="identity-preview">
            <NodeBadge id={lookup.node.id} name={lookup.node.name} avatar={lookup.node.avatar} verified={lookup.node.verified} online={lookup.node.online} size={44} />
            <span className="ml-auto text-sm text-muted">{lookup.node.sensors.map((item) => item.sensor).join(" + ")} · fw {identity.firmware} · {[lookup.node.city, lookup.node.country].filter(Boolean).join(", ") || "location unknown"}</span>
          </div>

          <div className="manage-board__grid">
            <div className="card card--inset">
              <h3 className="m-0">Change Wi-Fi</h3>
              <p className="text-sm">Sent straight to the board over USB; ROInt never sees it. 2.4 GHz networks only.</p>
              <div className="form-grid mt-3">
                <label>Wi-Fi name<input value={ssid} onChange={(event) => setSsid(event.target.value)} autoComplete="off" /></label>
                <label>Wi-Fi password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" /></label>
                <label className="form-grid__wide">ROInt server<input value={serverUrl} onChange={(event) => setServerUrl(event.target.value)} /></label>
              </div>
              <button type="button" className="button button--primary mt-3" onClick={() => void changeWifi()} disabled={busy !== null || !ssid || !serverUrl}>Save Wi-Fi to the node</button>
              {(wifi.ip || wifi.upload !== undefined || wifi.online) && (
                <ul className="status-list mt-3">
                  <li>{wifi.ip ? `✓ On Wi-Fi as ${wifi.ip}` : "Wi-Fi: waiting…"}</li>
                  <li>{wifi.online ? "✓ The network is receiving data again." : wifi.upload === undefined ? "Upload: waiting…" : wifi.upload === 200 ? "✓ Upload accepted" : `Upload failed (${wifi.upload}); retrying…`}</li>
                </ul>
              )}
            </div>
            <div className="card card--inset">
              <h3 className="m-0">Firmware</h3>
              <p className="text-sm">{identity.firmware === LATEST_NODE_FIRMWARE ? `Up to date (${identity.firmware}).` : `${identity.firmware} → ${LATEST_NODE_FIRMWARE} available. Keeps the node ID, sensors, and Wi-Fi.`}</p>
              <button type="button" className="button button--secondary mt-2" onClick={() => void updateFirmware()} disabled={busy !== null}>{identity.firmware === LATEST_NODE_FIRMWARE ? "Reinstall firmware" : "Update firmware"}</button>
              <h3 className="mb-0 mt-6">Moved to a new place?</h3>
              <p className="text-sm">Re-checks the hardware and your wallet, and records the node&apos;s new city from this connection.</p>
              <button type="button" className="button button--secondary mt-2" onClick={() => void refreshLocation()} disabled={busy !== null || !wallet.address}>Update location</button>
              <p className="mt-4 text-sm">
                Changing sensors or wiring? Use the <button type="button" className="text-link" onClick={onNewBoard}>full setup</button>; the node ID stays the same.
              </p>
            </div>
          </div>
          <p className="text-sm"><Link href={`/nodes/${lookup.node.id}`} className="text-link">Open {lookup.node.name} →</Link></p>
        </div>
      )}

      {busy && (
        <div className="join__busy mt-4" role="status">
          <span>{busy}</span>
          {busy.startsWith("Updating firmware") && (
            <div className="mq-setup__progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div>
          )}
        </div>
      )}
      {done && <p className="notice mt-4" role="status">✓ {done}</p>}
      {error && <p className="notice notice--warn mt-4" role="alert">{error}</p>}
    </section>
  );
}
