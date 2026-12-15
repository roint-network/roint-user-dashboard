"use client";

import { track } from "@/app/lib/track";
import Image from "next/image";
import Link from "@/app/i18n/Link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { LineChart, SENSOR_COLORS } from "@/app/components/LineChart";
import { BoardArt, HardwareOption, SensorArt } from "@/app/components/join/HardwareChoice";
import { WiringDiagram, type WiredSensor } from "@/app/components/join/WiringDiagram";
import { flashNodeFirmware, LATEST_NODE_FIRMWARE, NodeSerial, type BoardChoice, type NodeMessage } from "@/app/lib/node-serial";
import { ownershipMessage } from "@/app/lib/ownership";
import { NodeAvatar } from "@/app/components/node/NodeAvatar";
import { LiveSuccess } from "@/app/components/join/LiveSuccess";
import { FlashDialog } from "@/app/components/join/FlashDialog";
import { AvatarPicker, NameField, useNameCheck } from "@/app/components/node/NodeIdentityEditor";
import { defaultNodeAvatar, defaultNodeName } from "@/app/lib/node-identity";
import { NODE_PURPOSES, type NodePurpose } from "@/app/lib/sessions";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";
import { absoluteUrl } from "@/app/lib/hosts";

type SensorName = WiredSensor["sensor"];

const STEPS = ["Hardware", "Sensors", "Wiring", "Connect & test", "Name & claim", "Go live"] as const;
const CLAIM_STEPS = ["Your board signs with its chip key", "Your wallet signs ownership", "The network registers your node"] as const;

const BOARDS: { id: BoardChoice; name: string; detail: string; pins: number[] }[] = [
  { id: "esp32", name: "Classic ESP32", detail: "ESP32-WROOM · DevKit V1. The most common board.", pins: [34, 35, 32, 33, 36, 39] },
  { id: "esp32-s3", name: "ESP32-S3", detail: "DevKitC-1 and similar. \"S3\" on the metal shield.", pins: [4, 5, 1, 2, 3, 6, 7, 8, 9, 10] },
];

const SENSORS: { id: SensorName; detail: string }[] = [
  { id: "MQ-135", detail: "General air: smoke, ammonia, alcohol." },
  { id: "MQ-3", detail: "Alcohol and ethanol vapour." },
];

type Identity = { nodeId: string; publicKey: string; chip: string; firmware: string };
type Registered = { nodeId: string; country: string | null; city: string | null; rejoined: boolean; name: string; avatar: string; nameStatus: "set" | "taken" | "unchanged" };

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function uploadHint(code: number): string {
  if (code === 200) return "Uploading.";
  if (code === 404) return "The server doesn't know this node yet. Finish step 5 first.";
  if (code === 401) return "The server rejected the node's signature.";
  if (code < 0) return "The board can't reach the server URL. Check the address and that this computer's firewall allows it.";
  return `Server replied with HTTP ${code}.`;
}

export function JoinWizard() {
  const wallet = useWallet();
  const [step, setStep] = useState(0);
  const [board, setBoard] = useState<BoardChoice | null>(null);
  const [selected, setSelected] = useState<SensorName[]>(["MQ-135"]);
  const [pins, setPins] = useState<Record<SensorName, number>>({ "MQ-135": 34, "MQ-3": 35 });
  const [checks, setChecks] = useState([false, false, false]);

  const serialRef = useRef<NodeSerial | null>(null);
  const [connected, setConnected] = useState(false);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [needsFirmware, setNeedsFirmware] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<{ at: string; text: string; count: number }[]>([]);
  const [readings, setReadings] = useState<Record<number, { t: string; v: number }[]>>({});

  const [registered, setRegistered] = useState<Registered | null>(null);
  const [nodeName, setNodeName] = useState("");
  const [nodeAvatar, setNodeAvatar] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<NodePurpose>("environment");
  const nameCheck = useNameCheck(nodeName, identity?.nodeId ?? null);
  const [qr, setQr] = useState<string | null>(null);
  // Only read once the user reaches the wallet step, long after hydration.
  const [hasWallet, setHasWallet] = useState<boolean | null>(() =>
    typeof window === "undefined" ? null : Boolean(getProvider()),
  );

  const [serverUrl, setServerUrl] = useState("");
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [deviceStatus, setDeviceStatus] = useState<{ wifiIp?: string; uploadCode?: number }>({});
  const [live, setLive] = useState(false);
  // 0 = not started, 1–3 = the step in CLAIM_STEPS being done, 4 = claimed.
  const [claimPhase, setClaimPhase] = useState(0);
  const [flashDialog, setFlashDialog] = useState<"foreign" | "existing" | null>(null);

  const boardInfo = BOARDS.find((item) => item.id === board) ?? null;
  const wired: WiredSensor[] = selected.map((sensor) => ({ sensor, pin: pins[sensor] }));

  useEffect(() => {
    void fetch("/api/server-info")
      .then((response) => response.json() as Promise<{ serverUrl: string | null }>)
      .then((info) => { if (info.serverUrl) setServerUrl(info.serverUrl); })
      .catch(() => undefined);
    return () => { void serialRef.current?.close(); };
  }, []);

  // Once registered and configured, confirm on the server that uploads are arriving.
  useEffect(() => {
    if (!registered || live) return;
    const timer = window.setInterval(async () => {
      const response = await fetch(`/api/nodes/${registered.nodeId}`, { cache: "no-store" }).catch(() => null);
      const node = (await response?.json().catch(() => null)) as { online?: boolean } | null;
      if (node?.online) {
        track("node_live");
        setLive(true);
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [registered, live]);

  function addLog(line: string) {
    // Repeats collapse into one line with a count, so a chatty board can't flood the log.
    setLog((current) => {
      const last = current.at(-1);
      if (last?.text === line) return [...current.slice(0, -1), { ...last, count: last.count + 1 }];
      return [...current.slice(-80), { at: new Date().toLocaleTimeString(), text: line, count: 1 }];
    });
  }

  function onMessage(message: NodeMessage) {
    if (message.type === "reading" && typeof message.gpio === "number" && typeof message.adc_raw === "number") {
      const point = { t: new Date().toISOString(), v: message.adc_raw };
      setReadings((current) => ({ ...current, [message.gpio!]: [...(current[message.gpio!] ?? []).slice(-44), point] }));
      return;
    }
    if (message.type === "status") {
      addLog(`${message.status}${message.detail ? `: ${message.detail}` : ""}${message.ip ? ` (${message.ip})` : ""}${message.http_code !== undefined ? ` (HTTP ${message.http_code})` : ""}`);
      if (message.status === "wifi_connected") setDeviceStatus((current) => ({ ...current, wifiIp: message.ip }));
      if (message.status === "upload_ok" || message.status === "upload_error") {
        setDeviceStatus((current) => ({ ...current, uploadCode: message.http_code }));
      }
      // The firmware restores saved sensors itself, but resend after a reboot so the test matches the wiring.
      if (message.status === "ready" && serialRef.current) {
        void serialRef.current.send({ command: "configure_sensors", channels: wiredRef.current }).catch(() => undefined);
      }
    }
  }
  const wiredRef = useRef(wired);
  useEffect(() => { wiredRef.current = wired; });

  async function readIdentity(serial: NodeSerial, attempts: number): Promise<Identity | null> {
    // The board may be rebooting after the port opened; ask a few times.
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      try {
        const reply = await serial.request({ command: "identity" }, (message) => message.type === "identity", "the node identity", 2500);
        if (reply.node_id && reply.public_key && reply.firmware?.endsWith("-node")) {
          return { nodeId: reply.node_id, publicKey: reply.public_key, chip: reply.chip ?? "", firmware: reply.firmware };
        }
        return null;
      } catch {
        // Try again.
      }
    }
    return null;
  }

  /** `afterFlash`: the first start after a full erase formats the offline buffer (~10–20 s). */
  async function openSerial(port: SerialPort, { afterFlash = false }: { afterFlash?: boolean } = {}) {
    const serial = new NodeSerial(port, onMessage, (line) => addLog(line));
    await serial.open();
    serialRef.current = serial;
    setConnected(true);
    const found = await readIdentity(serial, afterFlash ? 16 : 4);
    if (found) {
      setIdentity(found);
      setNeedsFirmware(false);
      setReadings({});
      await serial.send({ command: "configure_sensors", channels: wiredRef.current });
      addLog(`ROInt node ${found.nodeId} found (${found.firmware}).`);
    } else {
      setIdentity(null);
      setNeedsFirmware(true);
      addLog(afterFlash ? "The board hasn't answered yet. Wait a few seconds, then click Reconnect board." : "This board isn't running ROInt node firmware yet.");
    }
  }

  async function connectBoard() {
    setError(null);
    if (!window.isSecureContext || !navigator.serial) {
      setError("USB access needs Chrome or Edge on a desktop, on https:// or localhost.");
      return;
    }
    setBusy("Choose your board in the browser prompt…");
    try {
      await serialRef.current?.close();
      const port = await navigator.serial.requestPort();
      setBusy("Talking to the board…");
      await openSerial(port);
    } catch (connectError) {
      setConnected(false);
      setError(errorText(connectError));
    } finally {
      setBusy(null);
    }
  }

  async function installFirmware({ update = false }: { update?: boolean } = {}) {
    const serial = serialRef.current;
    if (!serial || !board) return;
    setError(null);
    setProgress(0);
    setBusy(
      update
        ? "Installing ROInt node firmware (update; your node ID and Wi-Fi are kept)… keep the USB cable connected."
        : "Installing ROInt node firmware… keep the USB cable connected.",
    );
    try {
      const port = serial.port;
      await serial.close();
      serialRef.current = null;
      setConnected(false);
      const chip = await flashNodeFirmware(port, board, setProgress, addLog, { erase: !update });
      addLog(`Firmware installed on ${chip}. Restarting…`);
      if (!update) setIdentity(null);
      setBusy(update ? "Starting the node…" : "Starting the node… its first start prepares storage and can take up to 30 seconds.");
      await openSerial(port, { afterFlash: true });
    } catch (flashError) {
      setError(`${errorText(flashError)} If it keeps failing, hold the board's BOOT button while it connects.`);
    } finally {
      setBusy(null);
    }
  }

  async function applyPins(next: Record<SensorName, number>) {
    setPins(next);
    setReadings({});
    const channels = selected.map((sensor) => ({ sensor, pin: next[sensor] }));
    await serialRef.current?.send({ command: "configure_sensors", channels }).catch((sendError: unknown) => setError(errorText(sendError)));
  }

  const channelHealth = wired.map((item) => {
    const values = readings[item.pin] ?? [];
    const latest = values.at(-1)?.v;
    const state =
      values.length < 3 ? "waiting" : latest === undefined ? "waiting" : latest >= 4090 ? "saturated" : values.every((point) => point.v <= 5) ? "zero" : "ok";
    return { ...item, values, latest, state };
  });
  const hardwareOk = identity !== null && channelHealth.every((item) => item.state === "ok");

  async function verifyAndClaim() {
    const serial = serialRef.current;
    if (!serial || !identity || !board || !wallet.address) return;
    setError(null);
    try {
      setClaimPhase(1);
      setBusy("Getting a one-time challenge from the network…");
      const challengeResponse = await fetch("/api/nodes/challenge", { method: "POST" });
      const { challenge, error: challengeError } = (await challengeResponse.json()) as { challenge?: string; error?: string };
      if (!challenge) throw new Error(challengeError ?? "Could not get a challenge.");

      setBusy("Asking your board to sign the challenge (hardware verification)…");
      const signed = await serial.request(
        { command: "sign", challenge },
        (message) => message.type === "signature" && message.challenge === challenge,
        "the board's signature",
        6000,
      );

      setClaimPhase(2);
      setBusy("Confirm the ownership message in your wallet…");
      const message = ownershipMessage(identity.nodeId, challenge);
      const ownerSignature = (await getProvider()!.request({
        method: "personal_sign",
        params: [utf8Hex(message), wallet.address],
      })) as `0x${string}`;

      setClaimPhase(3);
      setBusy("Registering your node…");
      const response = await fetch("/api/nodes/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: identity.nodeId,
          publicKey: identity.publicKey,
          board,
          chip: identity.chip,
          firmware: identity.firmware,
          sensors: wired,
          challenge,
          deviceSignature: signed.signature,
          owner: wallet.address,
          ownerSignature,
          ...(nodeName && nameCheck.state === "ok" ? { name: nodeName } : {}),
          avatar: nodeAvatar ?? defaultNodeAvatar(identity.nodeId),
          purpose,
        }),
      });
      const result = (await response.json()) as Registered & { error?: string };
      if (!response.ok) throw new Error(result.error ?? `Registration failed (HTTP ${response.status}).`);
      setClaimPhase(4);
      track("node_claimed");
      setRegistered(result);
      setQr(await QRCode.toDataURL(absoluteUrl(`/nodes/${result.nodeId}`, window.location.origin), { margin: 1, width: 220, color: { dark: "#07090D", light: "#FFFFFF" } }));
    } catch (claimError) {
      setError(errorText(claimError));
    } finally {
      setBusy(null);
    }
  }

  async function goLive() {
    const serial = serialRef.current;
    if (!serial) return;
    setError(null);
    setDeviceStatus({});
    try {
      setBusy("Sending Wi-Fi settings to your node…");
      const reply = await serial.request(
        { command: "configure_network", ssid, password, server: serverUrl, interval_s: 10 },
        (message) => message.status === "network_configured" || message.status === "network_config_error",
        "the node to save Wi-Fi settings",
      );
      if (reply.status === "network_config_error") throw new Error(reply.detail ?? "The node rejected the Wi-Fi settings.");
      setBusy(null);
    } catch (liveError) {
      setBusy(null);
      setError(errorText(liveError));
    }
  }

  const canNext = [
    board !== null,
    selected.length > 0,
    checks.every(Boolean),
    hardwareOk,
    registered !== null,
    live,
  ][step];

  if (!wallet.config.joinOpen && !registered) {
    return (
      <div className="notice notice--warn" role="status">
        <strong>Joining is paused right now.</strong> The network operators have temporarily closed new registrations.
        Nodes that already joined keep working. Please check back soon.
      </div>
    );
  }

  return (
    <div className="join">
      <ol className="join__steps" aria-label="Join steps">
        {STEPS.map((label, index) => (
          <li key={label} data-state={index < step ? "done" : index === step ? "current" : "todo"}>
            <button type="button" onClick={() => index < step && setStep(index)} disabled={index > step}>
              <span>{index < step ? "✓" : index + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      <section className="card join__panel">
        {step === 0 && (
          <>
            <h2>Which board do you have?</h2>
            <p>Look at the chip on your board or the listing you bought it from.</p>
            <div className="hw-grid" role="radiogroup" aria-label="Board">
              {BOARDS.map((item) => (
                <HardwareOption
                  key={item.id}
                  kind="radio"
                  checked={board === item.id}
                  onSelect={() => {
                    setBoard(item.id);
                    setPins({ "MQ-135": item.pins[0]!, "MQ-3": item.pins[1]! });
                  }}
                  art={<BoardArt variant={item.id} />}
                  title={item.name}
                  detail={item.detail}
                  badge={item.id === "esp32" ? "Most common" : undefined}
                />
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2>Which sensors are you connecting?</h2>
            <p>Pick one or both. Each sensor gets its own analog pin.</p>
            <div className="hw-grid" role="group" aria-label="Sensors">
              {SENSORS.map((item) => {
                const on = selected.includes(item.id);
                return (
                  <HardwareOption
                    key={item.id}
                    kind="checkbox"
                    checked={on}
                    onSelect={() =>
                      setSelected((current) =>
                        SENSORS.map((sensor) => sensor.id).filter((id) => (id === item.id ? !on : current.includes(id))),
                      )
                    }
                    art={<SensorArt label={item.id} />}
                    title={item.id}
                    detail={item.detail}
                    badge={item.id === "MQ-135" ? "Start here" : undefined}
                  />
                );
              })}
            </div>
            <p className="hw-hint">{selected.length === 0 ? "Pick at least one sensor." : selected.length === 2 ? "Both sensors: each gets its own analog pin and divider." : `${selected[0]} selected. You can add the other one too.`}</p>
          </>
        )}

        {step === 2 && board && (
          <>
            <h2>Wire it up like this</h2>
            <p>This diagram is generated for your {boardInfo?.name} and {selected.join(" + ")}. Unplug USB while wiring.</p>
            <WiringDiagram board={board} sensors={wired} />
            <div className="checklist">
              {[
                "Sensor VCC goes to a separate 5 V supply, not to the ESP32.",
                "Sensor GND, ESP32 GND and the supply's − are all joined.",
                "Each AOUT goes through 12 kΩ to its GPIO, with 20 kΩ from that GPIO to GND.",
              ].map((text, index) => (
                <label key={text}>
                  <input
                    type="checkbox"
                    checked={checks[index]}
                    onChange={(event) => setChecks((current) => current.map((value, i) => (i === index ? event.target.checked : value)))}
                  />
                  <span>{text}</span>
                </label>
              ))}
            </div>
          </>
        )}

        {step === 3 && board && (
          <>
            <h2>Connect your board and test it</h2>
            <p>Plug the ESP32 into this computer by USB, close any other serial monitor, then connect.</p>
            <div className="button-row mt-5">
              <button type="button" className="button button--primary" onClick={() => void connectBoard()} disabled={busy !== null}>
                {connected ? "Reconnect board" : "Connect board"}
              </button>
              {needsFirmware && (
                <button type="button" className="button button--brand" onClick={() => setFlashDialog("foreign")} disabled={busy !== null}>
                  Install ROInt node firmware
                </button>
              )}
              {identity && (
                <button type="button" className="button button--secondary" onClick={() => setFlashDialog("existing")} disabled={busy !== null}>
                  Reinstall or start fresh…
                </button>
              )}
            </div>
            {flashDialog && (
              <FlashDialog
                board={flashDialog === "existing" && identity ? { nodeId: identity.nodeId, firmware: identity.firmware } : null}
                wallet={wallet.address}
                onKeep={() => void installFirmware({ update: true })}
                onErase={() => void installFirmware()}
                onClose={() => setFlashDialog(null)}
              />
            )}
            {needsFirmware && (
              <p className="notice notice--warn mt-4">
                Your board is running other firmware. Installing ROInt&apos;s node firmware <strong>erases</strong> what&apos;s on it now.
              </p>
            )}
            {busy && step === 3 && (
              <div className="join__busy" role="status">
                <span>{busy}</span>
                {busy.startsWith("Installing") && (
                  <div className="mq-setup__progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                    <span style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>
            )}
            {identity && identity.firmware !== LATEST_NODE_FIRMWARE && (
              <div className="notice mt-5">
                <strong>Firmware update available</strong> ({identity.firmware} → {LATEST_NODE_FIRMWARE}). It keeps your node ID,
                sensors, and Wi-Fi, and fixes restart problems.
                <div className="button-row mt-3">
                  <button type="button" className="button button--brand" onClick={() => void installFirmware({ update: true })} disabled={busy !== null}>
                    Update firmware
                  </button>
                </div>
              </div>
            )}
            {identity && (
              <>
                <p className="mt-5">
                  <span className="badge badge--live">Node found</span> <code>{identity.nodeId}</code> · {identity.chip} · {identity.firmware}
                </p>
                <div className="grid-2 mt-4">
                  {channelHealth.map((item) => (
                    <div key={item.pin} className="join__sensor">
                      <div className="flex items-center justify-between gap-2">
                        <strong>{item.sensor}</strong>
                        <label className="text-sm text-muted">
                          pin{" "}
                          <select
                            value={item.pin}
                            onChange={(event) => void applyPins({ ...pins, [item.sensor]: Number(event.target.value) })}
                          >
                            {boardInfo?.pins.map((pin) => <option key={pin} value={pin}>GPIO {pin}</option>)}
                          </select>
                        </label>
                      </div>
                      <p className="join__value">{item.latest ?? "…"}<small> / 4095</small></p>
                      <LineChart
                        label={`${item.sensor} live raw reading`}
                        series={[{ name: item.sensor, color: SENSOR_COLORS[item.sensor]!, points: item.values }]}
                      />
                      <p className={item.state === "ok" ? "text-accent-ink" : item.state === "waiting" ? "text-muted" : "text-danger"}>
                        {item.state === "ok" && "✓ Signal looks good."}
                        {item.state === "waiting" && "Waiting for readings…"}
                        {item.state === "zero" && `Reading 0: nothing on GPIO ${item.pin}. Check the AOUT wire or pick the pin you used.`}
                        {item.state === "saturated" && "Maxed out (4095): unplug now and check the 12 kΩ / 20 kΩ divider."}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {step === 4 && identity && (
          <>
            <h2>{registered ? "Your node is claimed" : "Name your node and claim it"}</h2>
            <p>
              {registered
                ? "It's registered to your wallet. Next, put it on Wi-Fi."
                : "Pick how it looks and what it's for, then claim it. Your board proves it's real with its own chip key, and your wallet signs that it's yours. Free: nothing to pay."}
            </p>

            {!registered && (
              <div className="claim mt-6">
                <div className="claim__form">
                  <section className="claim__section">
                    <h3><span>1</span>Name</h3>
                    <NameField nodeId={identity.nodeId} city={null} value={nodeName} onChange={setNodeName} check={nameCheck} />
                  </section>
                  <section className="claim__section">
                    <h3><span>2</span>Avatar</h3>
                    <AvatarPicker nodeId={identity.nodeId} value={nodeAvatar ?? defaultNodeAvatar(identity.nodeId)} onChange={setNodeAvatar} />
                  </section>
                  <section className="claim__section">
                    <h3><span>3</span>What will it do?</h3>
                    <div className="purpose-grid" role="radiogroup" aria-label="Node purpose">
                      {NODE_PURPOSES.map((item) => (
                        <button key={item.id} type="button" role="radio" aria-checked={purpose === item.id} onClick={() => setPurpose(item.id)}>
                          <b>{item.title}</b>
                          <span>{item.detail}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <p className="text-xs text-muted m-0">All three can be changed later from the node&apos;s page.</p>
                </div>

                <aside className="claim__aside">
                  <div className="claim__card">
                    <div className="claim__preview">
                      <NodeAvatar avatar={nodeAvatar ?? defaultNodeAvatar(identity.nodeId)} nodeId={identity.nodeId} size={52} />
                      <div className="min-w-0">
                        <b>{nodeName && nameCheck.state === "ok" ? nodeName : defaultNodeName(identity.nodeId)}</b>
                        <code>{identity.nodeId}</code>
                      </div>
                    </div>
                    <dl className="claim__facts">
                      <div><dt>Sensors</dt><dd>{selected.join(" + ")}</dd></div>
                      <div><dt>Purpose</dt><dd>{NODE_PURPOSES.find((item) => item.id === purpose)?.title}</dd></div>
                      <div><dt>Board</dt><dd>{identity.chip || boardInfo?.name} · {identity.firmware}</dd></div>
                      <div>
                        <dt>Owner</dt>
                        <dd>{wallet.address ? <span className="mono">{wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}</span> : "connect a wallet"}</dd>
                      </div>
                    </dl>

                    <ol className="claim__steps" aria-label="What happens when you claim">
                      {CLAIM_STEPS.map((label, index) => (
                        <li key={label} data-state={claimPhase > index + 1 ? "done" : claimPhase === index + 1 ? (error ? "failed" : "active") : "todo"}>
                          <i aria-hidden="true">{claimPhase > index + 1 ? "✓" : index + 1}</i>
                          {label}
                        </li>
                      ))}
                    </ol>

                    {hasWallet === false ? (
                      <div className="grid gap-2">
                        <p className="text-sm m-0"><strong>You need a wallet first.</strong> Install MetaMask (a free browser extension), create a wallet, then come back.</p>
                        <a className="button button--primary w-full" href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">Install MetaMask ↗</a>
                        <button type="button" className="button button--secondary w-full" onClick={() => setHasWallet(Boolean(getProvider()))}>I&apos;ve installed it</button>
                      </div>
                    ) : !wallet.address ? (
                      <button type="button" className="button button--primary w-full" onClick={() => void wallet.connect()} disabled={wallet.isConnecting}>
                        {wallet.isConnecting ? "Connecting…" : "Connect wallet to claim"}
                      </button>
                    ) : (
                      <button type="button" className="button button--brand w-full" onClick={() => void verifyAndClaim()} disabled={busy !== null || (nodeName !== "" && nameCheck.state !== "ok")}>
                        {busy ? "Claiming…" : error && claimPhase > 0 ? "Try again" : "Claim this node"}
                      </button>
                    )}
                    {busy && step === 4 && <p className="join__busy m-0" role="status">{busy}</p>}
                    {error && !busy && <p className="notice notice--warn m-0" role="alert">{error}</p>}
                    {!busy && nodeName !== "" && nameCheck.state === "bad" && <p className="text-sm text-warn m-0">Fix the name or clear it to use the automatic one.</p>}
                    {!busy && !(nodeName !== "" && nameCheck.state === "bad") && <p className="text-xs text-muted m-0">Free. Two signatures, no tokens or gas needed.</p>}
                    <p className="text-xs text-muted m-0">
                      By claiming, you agree to the <Link href="/terms" className="text-link" target="_blank">Terms of Use</Link>. The node&apos;s ID, your wallet address, its approximate location, and its readings become public, and ownership is recorded on the Peaq blockchain, where it can&apos;t be deleted. See the <Link href="/privacy" className="text-link" target="_blank">Privacy Policy</Link>.
                    </p>
                  </div>
                </aside>
              </div>
            )}

            {registered && (
              <div className="node-card mt-5">
                {qr && <Image src={qr} alt={`QR code linking to node ${registered.nodeId}`} width={160} height={160} unoptimized />}
                <div>
                  <span className="badge badge--live">Claimed</span>
                  <h3 className="inline-flex items-center gap-3"><NodeAvatar avatar={registered.avatar} nodeId={registered.nodeId} size={32} /> {registered.name}</h3>
                  <p className="mono text-xs text-muted">{registered.nodeId}</p>
                  {registered.nameStatus === "taken" && <p className="text-sm text-warn">That name was taken a moment ago, so the node kept its automatic name. Rename it any time from My nodes.</p>}
                  <p>{[registered.city, registered.country].filter(Boolean).join(", ") || "Location unavailable"} · {selected.join(" + ")}</p>
                  <p className="text-sm text-muted">Print this QR and stick it on your device. It links to the node&apos;s public page.</p>
                </div>
              </div>
            )}
          </>
        )}

        {step === 5 && registered && (
          <>
            <h2>Put your node online</h2>
            <p>Your node joins your Wi-Fi (2.4 GHz) and sends signed readings to ROInt every 10 seconds.</p>
            <div className="form-grid mt-5">
              <label>Wi-Fi name<input value={ssid} onChange={(event) => setSsid(event.target.value)} autoComplete="off" /></label>
              <label>Wi-Fi password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" /></label>
              <label className="form-grid__wide">
                ROInt server
                <input value={serverUrl} onChange={(event) => setServerUrl(event.target.value)} />
                <small>Where your node sends data. Filled in automatically; the board can&apos;t use “localhost”.</small>
              </label>
            </div>
            <p className="text-sm text-muted mt-2">Wi-Fi details go straight to your board over USB. ROInt never sees them.</p>
            <button type="button" className="button button--brand mt-4" onClick={() => void goLive()} disabled={busy !== null || !ssid || !serverUrl}>
              Connect node to Wi-Fi
            </button>
            {busy && step === 5 && <p className="join__busy" role="status">{busy}</p>}
            <ul className="status-list mt-5">
              <li>{deviceStatus.wifiIp ? `✓ On Wi-Fi as ${deviceStatus.wifiIp}` : "Wi-Fi: waiting…"}</li>
              {/* The network seeing uploads overrides an earlier failed attempt reported by the board. */}
              <li>{live ? "✓ Uploads are reaching the network." : deviceStatus.uploadCode === undefined ? "Upload: waiting…" : `${deviceStatus.uploadCode === 200 ? "✓ " : "✗ "}${uploadHint(deviceStatus.uploadCode)}`}</li>
              <li>{live ? "✓ The network is receiving your data." : "Network: waiting for the first upload…"}</li>
            </ul>
            {live && (
              <div className="cta-band mt-6">
                <h2>You&apos;re live on ROInt.network</h2>
                <p>Your node is contributing real data. You can unplug it from this computer and power it from any USB charger; it reconnects on its own.</p>
                <div className="button-row">
                  <Link href={`/nodes/${registered.nodeId}`} className="button button--primary">View {registered.name} →</Link>
                  <Link href="/app/nodes" className="button button--secondary">My nodes</Link>
                  {/* A full reload resets the wizard and the serial port for the next board. */}
                  <button type="button" className="button button--secondary" onClick={() => window.location.reload()}>Add another node</button>
                </div>
              </div>
            )}
          </>
        )}

        {live && registered && <LiveSuccess node={{ id: registered.nodeId, name: registered.name, avatar: registered.avatar }} wifiIp={deviceStatus.wifiIp ?? null} />}

        {error && !(step === 4 && identity && !registered) && <p className="notice notice--warn mt-5" role="alert">{error}</p>}

        <div className="join__nav">
          <button type="button" className="button button--secondary" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0 || busy !== null}>
            ← Back
          </button>
          {step < STEPS.length - 1 && !(step === 4 && !registered) && (
            <button type="button" className="button button--primary" onClick={() => setStep((current) => current + 1)} disabled={!canNext || busy !== null}>
              Next: {STEPS[step + 1]} →
            </button>
          )}
        </div>
      </section>

      {log.length > 0 && (
        <details className="join__log">
          <summary>Technical details · device log</summary>
          <pre>{log.map((entry) => `${entry.at}  ${entry.text}${entry.count > 1 ? `  (×${entry.count})` : ""}`).join("\n")}</pre>
        </details>
      )}
    </div>
  );
}
