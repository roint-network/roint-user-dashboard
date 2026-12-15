import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const dashboardRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const firmwareRoot = resolve(dashboardRoot, "../roint-firmware");
const platformioRoot = process.env.PLATFORMIO_CORE_DIR ?? join(homedir(), ".platformio");
const bootApp0Path = join(
  platformioRoot,
  "packages",
  "framework-arduinoespressif32",
  "tools",
  "partitions",
  "boot_app0.bin",
);
const profiles = [
  { env: "esp32-node", output: "node/esp32" },
  { env: "esp32-s3-node", output: "node/esp32-s3" },
];

for (const profile of profiles) {
  const buildRoot = join(firmwareRoot, ".pio", "build", profile.env);
  const outputRoot = join(dashboardRoot, "public", "firmware", profile.output);
  const pio = spawnSync("pio", ["run", "-d", firmwareRoot, "-e", profile.env], {
    stdio: "inherit",
  });

  if (pio.error) throw pio.error;
  if (pio.status !== 0) {
    throw new Error(
      `PlatformIO firmware build ${profile.env} failed with exit code ${pio.status}.`,
    );
  }

  const images = [
    ["bootloader.bin", join(buildRoot, "bootloader.bin")],
    ["partitions.bin", join(buildRoot, "partitions.bin")],
    ["boot_app0.bin", bootApp0Path],
    ["firmware.bin", join(buildRoot, "firmware.bin")],
  ];
  for (const [, source] of images) {
    if (!existsSync(source)) {
      throw new Error(`Required ESP32 firmware image was not found: ${source}`);
    }
  }

  mkdirSync(outputRoot, { recursive: true });
  for (const [filename, source] of images) {
    copyFileSync(source, join(outputRoot, filename));
  }
  console.log(`Copied ${images.length} firmware images to ${outputRoot}`);
}
