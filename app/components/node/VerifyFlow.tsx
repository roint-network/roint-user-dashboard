"use client";

import jsQR from "jsqr";
import Image from "next/image";
import Link from "@/app/i18n/Link";
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { NodeAvatar, VerifiedTick } from "@/app/components/node/NodeAvatar";
import { MAX_PHOTO_BYTES, qrMatchesNode, verificationMessage, type PhotoKind } from "@/app/lib/verification";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";

type NodeInfo = { id: string; name: string; avatar: string; owner: string; verified: boolean };
type Status = { status: "none" | "pending" | "approved" | "rejected"; submittedAt: string | null; reviewedAt: string | null; verifiedAt: string | null; note: string | null };
type Shot = { blob: Blob; url: string };

const STEPS = ["Sticker", "Scan", "Device photo", "Placement photo", "Sign & send"] as const;
const PHOTO_MAX_SIDE = 1280;

declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };
  }
}

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Opens the rear camera (or the only one) while mounted; stops it on unmount. */
function useCamera() {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      queueMicrotask(() => setError("This browser can't use a camera here. Use Chrome or Safari over HTTPS or localhost."));
      return;
    }
    void navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then(async (media) => {
        if (cancelled) return media.getTracks().forEach((track) => track.stop());
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          await video.current.play().catch(() => undefined);
          setReady(true);
        }
      })
      .catch((cameraError: unknown) => {
        const name = cameraError instanceof DOMException ? cameraError.name : "";
        setError(
          name === "NotAllowedError"
            ? "Camera access was blocked. Allow the camera for this site in the address bar, then try again."
            : name === "NotFoundError"
              ? "No camera found. Open this page on your phone instead (QR below)."
              : "The camera couldn't start. Close other apps using it and try again.",
        );
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  return { video, error, ready };
}

/** Reads QR codes from the live camera until it finds this node's sticker. */
function QrScanner({ nodeId, onFound }: { nodeId: string; onFound: (text: string, method: "barcode-detector" | "jsqr") => void }) {
  const { video, error, ready } = useCamera();
  const [hint, setHint] = useState("Point the camera at the QR sticker on your node.");
  const done = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const detector = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
    let busy = false;
    const timer = window.setInterval(async () => {
      const element = video.current;
      if (busy || done.current || !element || !context || element.videoWidth === 0) return;
      busy = true;
      try {
        const scale = Math.min(1, 720 / element.videoWidth);
        canvas.width = Math.round(element.videoWidth * scale);
        canvas.height = Math.round(element.videoHeight * scale);
        context.drawImage(element, 0, 0, canvas.width, canvas.height);
        let text: string | null = null;
        let method: "barcode-detector" | "jsqr" = "jsqr";
        if (detector) {
          const codes = await detector.detect(canvas).catch(() => []);
          if (codes[0]) {
            text = codes[0].rawValue;
            method = "barcode-detector";
          }
        }
        if (!text) text = jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data ?? null;
        if (text) {
          if (qrMatchesNode(text, nodeId)) {
            done.current = true;
            onFound(text, method);
          } else {
            setHint("That QR code isn't this node's sticker. Scan the sticker printed for this node.");
          }
        }
      } finally {
        busy = false;
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [ready, nodeId, onFound, video]);
  return (
    <div className="camera">
      <video ref={video} playsInline muted />
      <div className="camera__frame" aria-hidden="true" />
      <p className="camera__hint" role="status">{error ?? (ready ? hint : "Starting the camera…")}</p>
    </div>
  );
}

/** Live camera with a shutter. Photos come only from the camera, never from files. */
function PhotoCapture({ prompt, onShot }: { prompt: string; onShot: (shot: Shot) => void }) {
  const { video, error, ready } = useCamera();
  function capture() {
    const element = video.current;
    if (!element || element.videoWidth === 0) return;
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(element.videoWidth, element.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(element.videoWidth * scale);
    canvas.height = Math.round(element.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(element, 0, 0, canvas.width, canvas.height);
    const tryQuality = (quality: number) =>
      canvas.toBlob((blob) => {
        if (!blob) return;
        if (blob.size > MAX_PHOTO_BYTES && quality > 0.5) return tryQuality(quality - 0.15);
        onShot({ blob, url: URL.createObjectURL(blob) });
      }, "image/jpeg", quality);
    tryQuality(0.85);
  }
  return (
    <div className="camera">
      <video ref={video} playsInline muted />
      <p className="camera__hint" role="status">{error ?? (ready ? prompt : "Starting the camera…")}</p>
      {ready && !error && (
        <button type="button" className="camera__shutter" onClick={capture} aria-label="Take photo"><span /></button>
      )}
    </div>
  );
}

/** Camera verification for one node: sticker → scan → two photos → wallet signature → operator review. */
export function VerifyFlow({ nodeId }: { nodeId: string }) {
  const wallet = useWallet();
  const [node, setNode] = useState<NodeInfo | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [stuck, setStuck] = useState(false);
  const [qr, setQr] = useState<{ text: string; method: "barcode-detector" | "jsqr" } | null>(null);
  const [shots, setShots] = useState<Partial<Record<PhotoKind, Shot>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phoneQr, setPhoneQr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [nodeResponse, statusResponse] = await Promise.all([fetch(`/api/nodes/${nodeId}`, { cache: "no-store" }), fetch(`/api/nodes/${nodeId}/verification`, { cache: "no-store" })]);
      const nodeData = (await nodeResponse.json()) as NodeInfo & { error?: string };
      if (!nodeResponse.ok) throw new Error(nodeData.error ?? "Node not found.");
      setNode(nodeData);
      setStatus((await statusResponse.json()) as Status);
    } catch (problem) {
      setLoadError(problem instanceof Error ? problem.message : "Node not found.");
    }
  }, [nodeId]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    void QRCode.toDataURL(window.location.href, { margin: 1, width: 180 }).then(setPhoneQr);
    return () => window.clearTimeout(first);
  }, [load]);

  const onFound = useCallback((text: string, method: "barcode-detector" | "jsqr") => {
    setQr({ text, method });
    window.setTimeout(() => setStep(2), 700);
  }, []);

  if (loadError) return <div className="card"><p className="explorer-panel__error">{loadError}</p></div>;
  if (!node || !status) return <div className="app-skeleton"><div /><div /></div>;
  const isOwner = wallet.address?.toLowerCase() === node.owner.toLowerCase();

  const head = (
    <div className="identity-preview">
      <NodeAvatar avatar={node.avatar} nodeId={node.id} size={52} />
      <div>
        <b>{node.name}{status.status === "approved" && <VerifiedTick size={18} />}</b>
        <code>{node.id}</code>
      </div>
    </div>
  );

  if (status.status === "approved") {
    return (
      <section className="card verify-done">
        {head}
        <VerifiedTick size={56} />
        <h2>Verified</h2>
        <p>An operator checked this node&apos;s hardware{status.verifiedAt ? ` on ${new Date(status.verifiedAt).toLocaleDateString()}` : ""}. The blue tick shows everywhere the node appears.</p>
        <Link href={`/nodes/${node.id}`} className="button button--primary">Open node</Link>
      </section>
    );
  }
  if (status.status === "pending" && step < 5) {
    return (
      <section className="card verify-done">
        {head}
        <span className="verify-done__clock" aria-hidden="true">⏳</span>
        <h2>Waiting for review</h2>
        <p>Sent {status.submittedAt ? new Date(status.submittedAt).toLocaleString() : ""}. An operator checks the photos, usually within a day. The node keeps working and earning meanwhile.</p>
        <Link href={`/nodes/${node.id}`} className="button button--secondary">Open node</Link>
      </section>
    );
  }
  if (!wallet.address || !isOwner) {
    return (
      <section className="card">
        {head}
        <p className="mt-4">{wallet.address ? "Only this node's owner can verify it. Switch to the wallet that owns it." : "Connect the wallet that owns this node to verify it."}</p>
        {!wallet.address && <button type="button" className="button button--primary mt-3" onClick={() => void wallet.connect()}>Connect wallet</button>}
      </section>
    );
  }

  async function submit() {
    if (!qr || !shots.device || !shots.placement || !wallet.address || !getProvider()) return;
    setError(null);
    try {
      setBusy("Preparing photos…");
      const hashes = { device: await sha256Hex(shots.device.blob), placement: await sha256Hex(shots.placement.blob) };
      const issuedAt = new Date().toISOString();
      setBusy("Confirm in your wallet…");
      const signature = (await getProvider()!.request({ method: "personal_sign", params: [utf8Hex(verificationMessage(nodeId, hashes, issuedAt)), wallet.address] })) as string;
      setBusy("Sending for review…");
      const form = new FormData();
      form.set("issuedAt", issuedAt);
      form.set("signature", signature);
      form.set("qrText", qr.text);
      form.set("qrMethod", qr.method);
      form.set("device", shots.device.blob, "device.jpg");
      form.set("placement", shots.placement.blob, "placement.jpg");
      const response = await fetch(`/api/nodes/${nodeId}/verification`, { method: "POST", body: form });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? `Couldn't send (HTTP ${response.status}).`);
      setStep(5);
      await load();
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : "Couldn't send.";
      setError(/reject|denied/i.test(message) ? "You cancelled the signature in your wallet." : message);
    } finally {
      setBusy(null);
    }
  }

  const shotStep = (kind: PhotoKind, prompt: string, next: number) =>
    shots[kind] ? (
      <div className="verify-photo">
        <Image src={shots[kind]!.url} alt={`${kind} photo`} width={640} height={480} unoptimized />
        <div className="button-row mt-4">
          <button type="button" className="button button--secondary" onClick={() => setShots((current) => ({ ...current, [kind]: undefined }))}>Retake</button>
          <button type="button" className="button button--primary" onClick={() => setStep(next)}>Use this photo →</button>
        </div>
      </div>
    ) : (
      <PhotoCapture prompt={prompt} onShot={(shot) => setShots((current) => ({ ...current, [kind]: shot }))} />
    );

  return (
    <div className="verify">
      {head}
      {status.status === "rejected" && (
        <p className="notice notice--warn" role="status">
          <strong>The last verification wasn&apos;t approved.</strong> {status.note ?? "Please try again with clearer photos."}
        </p>
      )}
      {step < 5 && (
        <ol className="verify__steps">
          {STEPS.map((label, index) => (
            <li key={label} data-state={index < step ? "done" : index === step ? "now" : "next"}><i>{index < step ? "✓" : index + 1}</i>{label}</li>
          ))}
        </ol>
      )}

      <section className="card">
        {step === 0 && (
          <>
            <h2 className="m-0">Stick the node&apos;s QR code on it</h2>
            <p className="mt-2">Verification proves this node is real hardware in a real place. It&apos;s optional: unverified nodes work and earn the same. Verified nodes get a blue tick everywhere they appear.</p>
            <ol className="rules">
              <li>Print the node&apos;s sticker (or show the code on another screen and tape a printout later).</li>
              <li>Stick it on the board or its case, where the camera can see both the sticker and the sensor.</li>
              <li>Next you&apos;ll scan it, then take two photos: the device up close, and where it&apos;s installed. Photos are seen only by network operators (<Link href="/privacy#collect" className="text-link" target="_blank">Privacy Policy</Link>).</li>
            </ol>
            <div className="button-row mt-5">
              <a href={`/sticker/${node.id}`} target="_blank" rel="noopener" className="button button--secondary">Print sticker ↗</a>
              <button type="button" className="button button--primary" onClick={() => setStep(1)}>The sticker is on the node →</button>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <h2 className="m-0">Scan the sticker</h2>
            <p className="mt-2">Hold the camera 15–30 cm from the sticker. It reads the code automatically.</p>
            {qr ? <p className="verify__ok"><VerifiedTick size={20} title="Matched" /> Sticker matches {node.name}.</p> : <QrScanner nodeId={node.id} onFound={onFound} />}
            <button type="button" className="text-link text-sm mt-3" onClick={() => setStuck((value) => !value)}>Camera not working?</button>
            {stuck && phoneQr && (
              <div className="node-card mt-3">
                <Image src={phoneQr} alt="QR code to open this page on a phone" width={140} height={140} unoptimized />
                <p className="text-sm">Open this page on your phone (with a wallet app such as MetaMask Mobile), connect the same wallet, and verify from there.</p>
              </div>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <h2 className="m-0">Photo 1: the device</h2>
            <p className="mt-2">Close up: the ESP32, the gas sensor, and the QR sticker in one shot.</p>
            {shotStep("device", "Frame the board, sensor, and sticker, then press the shutter.", 3)}
          </>
        )}
        {step === 3 && (
          <>
            <h2 className="m-0">Photo 2: where it&apos;s installed</h2>
            <p className="mt-2">Step back: show the node in its place (kitchen shelf, balcony, window…). Avoid faces and personal documents.</p>
            {shotStep("placement", "Show the node where it measures the air, then press the shutter.", 4)}
          </>
        )}
        {step === 4 && shots.device && shots.placement && (
          <>
            <h2 className="m-0">Sign and send for review</h2>
            <div className="verify__review">
              <Image src={shots.device.url} alt="Device photo" width={320} height={240} unoptimized />
              <Image src={shots.placement.url} alt="Placement photo" width={320} height={240} unoptimized />
            </div>
            <p className="mt-3 text-sm">Your wallet signs the node ID, a fingerprint of both photos, and the time, so they can&apos;t be swapped. Free, nothing on-chain.</p>
            <div className="button-row mt-4">
              <button type="button" className="button button--secondary" onClick={() => setStep(2)} disabled={busy !== null}>Retake photos</button>
              <button type="button" className="button button--primary" onClick={() => void submit()} disabled={busy !== null}>{busy ?? "Sign & send"}</button>
            </div>
          </>
        )}
        {step === 5 && (
          <div className="verify-done">
            <span className="verify-done__clock" aria-hidden="true">⏳</span>
            <h2>Sent for review</h2>
            <p>An operator will check the photos. When approved, {node.name} gets the blue tick. Your node keeps working meanwhile.</p>
            <Link href={`/nodes/${node.id}`} className="button button--primary">Open node</Link>
          </div>
        )}
        {error && <p className="notice notice--warn mt-4" role="alert">{error}</p>}
      </section>
    </div>
  );
}
