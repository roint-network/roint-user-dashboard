"use client";

// Browser side of the roint-node USB protocol (JSON lines at 115200 baud) and firmware flashing.

export type BoardChoice = "esp32" | "esp32-s3";

export type NodeMessage = {
  type?: string;
  status?: string;
  detail?: string;
  firmware?: string;
  node_id?: string;
  public_key?: string;
  chip?: string;
  challenge?: string;
  signature?: string;
  sensor?: string;
  gpio?: number;
  adc_raw?: number;
  adc_pin_mv?: number;
  ip?: string;
  http_code?: number;
};

type Waiter = { match: (message: NodeMessage) => boolean; resolve: (message: NodeMessage) => void };

/** One open serial connection to a ROInt node. */
export class NodeSerial {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private readTask: Promise<void> | null = null;
  private waiters: Waiter[] = [];

  constructor(
    readonly port: SerialPort,
    private readonly onMessage: (message: NodeMessage) => void,
    private readonly onText: (line: string) => void,
  ) {}

  async open(): Promise<void> {
    // Chrome's default 255-byte buffer overflows when the board sends a burst, which shows up as
    // broken half-lines; a larger buffer keeps every message whole.
    await this.port.open({ baudRate: 115200, bufferSize: 16384 });
    if (!this.port.readable) throw new Error("The board's serial port is not readable.");
    const reader = this.port.readable.getReader();
    this.reader = reader;
    const decoder = new TextDecoder();
    let pending = "";
    this.readTask = (async () => {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          pending += decoder.decode(value, { stream: true });
          const lines = pending.split(/\r?\n/);
          pending = lines.pop() ?? "";
          for (const raw of lines) this.dispatch(raw.trim());
        }
      } catch {
        // Port closed or unplugged; close() handles cleanup.
      } finally {
        reader.releaseLock();
      }
    })();
  }

  private dispatch(line: string) {
    if (!line) return;
    let message: NodeMessage;
    try {
      message = JSON.parse(line) as NodeMessage;
    } catch {
      // A cut-off JSON message (e.g. after unplugging mid-line) is noise, not a log line.
      if (!/[{}"]/.test(line)) this.onText(line);
      return;
    }
    this.onMessage(message);
    this.waiters = this.waiters.filter((waiter) => {
      if (!waiter.match(message)) return true;
      waiter.resolve(message);
      return false;
    });
  }

  async send(command: Record<string, unknown>): Promise<void> {
    if (!this.port.writable) throw new Error("The board's serial port is not writable.");
    const writer = this.port.writable.getWriter();
    try {
      await writer.write(new TextEncoder().encode(`${JSON.stringify(command)}\n`));
    } finally {
      writer.releaseLock();
    }
  }

  /** Waits for the first message that matches, or rejects after the timeout. */
  waitFor(match: (message: NodeMessage) => boolean, timeoutMs: number, what: string): Promise<NodeMessage> {
    return new Promise((resolve, reject) => {
      const waiter: Waiter = { match, resolve };
      this.waiters.push(waiter);
      window.setTimeout(() => {
        if (!this.waiters.includes(waiter)) return;
        this.waiters = this.waiters.filter((item) => item !== waiter);
        reject(new Error(`Timed out waiting for ${what}.`));
      }, timeoutMs);
    });
  }

  /** Sends a command and waits for its reply. */
  async request(command: Record<string, unknown>, match: (message: NodeMessage) => boolean, what: string, timeoutMs = 4000) {
    const reply = this.waitFor(match, timeoutMs, what);
    await this.send(command);
    return reply;
  }

  async close(): Promise<void> {
    try {
      await this.reader?.cancel();
      await this.readTask;
    } catch {
      // Already closed.
    }
    if (this.port.readable || this.port.writable) await this.port.close().catch(() => undefined);
  }
}

const IMAGES = [
  { path: "bootloader.bin", address: 0x1000 },
  { path: "partitions.bin", address: 0x8000 },
  { path: "boot_app0.bin", address: 0xe000 },
  { path: "firmware.bin", address: 0x10000 },
] as const;

type Region = { at: number; size: number };

// `nvs` holds the node key, ID, sensors and Wi-Fi; `buffer` is the offline queue (LittleFS).
const PROFILES: Record<BoardChoice, { dir: string; flashSize: "4MB" | "8MB"; flashFreq: "40m" | "80m"; bootloaderAt: number; nvs: Region; buffer: Region }> = {
  esp32: { dir: "node/esp32", flashSize: "4MB", flashFreq: "40m", bootloaderAt: 0x1000, nvs: { at: 0x9000, size: 0x5000 }, buffer: { at: 0x310000, size: 0xe0000 } },
  "esp32-s3": { dir: "node/esp32-s3", flashSize: "8MB", flashFreq: "80m", bootloaderAt: 0x0, nvs: { at: 0x9000, size: 0x5000 }, buffer: { at: 0x670000, size: 0x180000 } },
};

/** The node firmware version this site ships. Boards reporting anything else are offered an update. */
export const LATEST_NODE_FIRMWARE = "0.4.1-node";

/**
 * Flashes the roint-node firmware onto the board behind `port`. The port is left closed.
 * `erase: false` (updates) rewrites only the app images and keeps the NVS partition, so the
 * node keeps its private key, node ID, sensors, and Wi-Fi settings. `erase: true` wipes the
 * chip; the key storage and offline buffer are also overwritten explicitly, so the board
 * always starts as a brand-new node even if the chip erase is skipped or reports early.
 */
export async function flashNodeFirmware(
  port: SerialPort,
  board: BoardChoice,
  onProgress: (percent: number) => void,
  onLog: (line: string) => void,
  { erase = true }: { erase?: boolean } = {},
): Promise<string> {
  const { ESPLoader, Transport } = await import("esptool-js");
  const transport = new Transport(port);
  try {
    const loader = new ESPLoader({
      transport,
      baudrate: 115200,
      terminal: {
        clean() {},
        writeLine(line) { onLog(line); },
        write(text) { if (text.trim()) onLog(text.trim()); },
      },
    });
    const chip = await loader.main();
    const isS3 = chip.toUpperCase().includes("ESP32-S3");
    const detected: BoardChoice | null = isS3 ? "esp32-s3" : chip.toUpperCase().includes("ESP32-D0WD") ? "esp32" : null;
    if (!detected) throw new Error(`Unsupported chip ${chip}. Use a classic ESP32 or an ESP32-S3.`);
    if (detected !== board) {
      throw new Error(`You chose ${board === "esp32" ? "Classic ESP32" : "ESP32-S3"}, but the connected chip is ${chip}. Go back and pick the matching board.`);
    }
    const profile = PROFILES[board];
    const files = await Promise.all(
      IMAGES.map(async ({ path, address }) => {
        const response = await fetch(`/firmware/${profile.dir}/${path}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Firmware file ${path} is missing (HTTP ${response.status}).`);
        const at = path === "bootloader.bin" ? profile.bootloaderAt : address;
        return { address: at, data: new Uint8Array(await response.arrayBuffer()) };
      }),
    );
    if (erase) {
      for (const region of [profile.nvs, profile.buffer]) files.push({ address: region.at, data: new Uint8Array(region.size).fill(0xff) });
    }
    const total = files.reduce((sum, file) => sum + file.data.length, 0);
    await loader.writeFlash({
      fileArray: files,
      flashMode: "dio",
      flashFreq: profile.flashFreq,
      flashSize: profile.flashSize,
      eraseAll: erase,
      compress: true,
      reportProgress(index, written, size) {
        const before = files.slice(0, index).reduce((sum, file) => sum + file.data.length, 0);
        const current = files[index]?.data.length ?? 0;
        onProgress(Math.min(100, Math.round(((before + (size ? (current * Math.min(written, size)) / size : 0)) / total) * 100)));
      },
    });
    await loader.after("hard_reset");
    return chip;
  } finally {
    await transport.disconnect().catch(() => undefined);
  }
}
