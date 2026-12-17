export type DocSection = {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: Array<{
    number: string;
    title: string;
    detail: string;
  }>;
  links?: Array<{
    label: string;
    href: string;
  }>;
  code?: string;
  /** Label above the code block (default "Shell"). */
  codeLabel?: string;
  /** A small table; cells are plain text. */
  table?: { head: string[]; rows: string[][] };
  callout?: string;
  image?: {
    src: string;
    alt: string;
    caption: string;
  };
};

export type DocPage = {
  slug: string;
  title: string;
  description: string;
  category: string;
  status: "Guide" | "Proposed" | "Reference";
  sections: DocSection[];
};

export const docsPages: DocPage[] = [
  {
    slug: "quickstart",
    title: "Get started with ROInt",
    description:
      "Everything in one place: what ROInt is, what works in this public beta, and how to go from an ESP32 and an MQ-135 to live sensor readings in your browser.",
    category: "Start here",
    status: "Guide",
    sections: [
      {
        id: "what-is-roint",
        title: "What ROInt is",
        paragraphs: [
          "ROInt (Real-time Olfactory Intelligence Network) is an open-source project building a worldwide network of low-cost electronic noses. Three layers work together: ROInt Nodes (an ESP32 with gas sensors) collect readings, the Peaq blockchain gives each node a verifiable identity and records rewards, and open AI research turns reviewed data into models that recognize smells.",
          "The research question behind it: can a network of cheap, different sensors recognize odours reliably across devices, places, and time?",
        ],
      },
      {
        id: "what-is-a-node",
        title: "What a ROInt Node is",
        paragraphs: [
          "A ROInt Node is a physical sensor device: an ESP32 with its sensors (today MQ-135 and MQ-3, later noise and other modules), placed somewhere to measure the environment or to record samples. On first boot its chip creates a private key that never leaves it; the node ID comes from that key, so the same board is always the same node. Every reading it sends is signed with that key, and it belongs to the wallet that claimed it.",
          "In blockchain, \"node\" usually means a computer that runs the chain. A ROInt Node doesn't. It's a data node in the DePIN sense: it contributes real-world measurements, and the Peaq blockchain (run by Peaq's own validators) holds the proofs of that data and the node's on-chain identity.",
        ],
        bullets: [
          "It does: measure air (and later noise), sign every reading with its chip key, upload to the ROInt network, appear on the explorer, and earn test rewards (tROINT) for its owner.",
          "It doesn't: store or validate the blockchain, produce blocks, vote on consensus, hold funds, or need tokens or gas of its own.",
          "The ROInt network server checks every signature and the quality of the data, stores it, and seals it into proofs on Peaq.",
          "Your wallet owns your nodes: it claims them, signs changes (name, purpose, transfer), and receives the rewards.",
        ],
        callout: "Short version: a ROInt Node is your sensor box with its own cryptographic identity. It is not a validator, miner, or full node.",
        links: [{ label: "Glossary", href: "/docs/glossary" }],
      },
      {
        id: "beta-status",
        title: "What works in the public beta",
        bullets: [
          "Join with a real ESP32 + MQ-135 / MQ-3 from the contributor app: generated wiring, browser flashing, hardware verification, wallet claim, and a name and avatar for your node.",
          "One wallet, many nodes, each with its own sensors. Nodes can be renamed, managed (Wi-Fi, firmware, location) over USB, and transferred to another wallet with two signatures.",
          "Signed uploads every 10 seconds, streamed live to the explorer, node pages, and the app.",
          "Firmware 0.4.2 (current): an offline buffer that keeps signed readings for about 12 hours without Wi-Fi, a setup hotspot (hold BOOT) to change Wi-Fi from a phone, guided sample sessions, and uploads that check the server's certificate.",
          "Test rewards: 0.01 tROINT per valid upload (up to 50 per node per day), tiers, streaks, achievements, and one public leaderboard. See Rewards and transactions for the full math.",
          "AI: automatic smell-event detection and an open model trained on owners' labels.",
          "Proof: uploads sealed into Merkle roots and sent to Peaq; each finished day published as an open CSV whose hash (and IPFS address, when pinned) goes on-chain.",
          "Identity: the on-chain NodeRegistry contract checks each chip's own P-256 signature. Optional camera verification gives a node the blue tick.",
          "Two ways to take part: environment monitoring (set up once) or sample collection (guided, signed recordings of named samples, checked for integrity and physics), or both.",
          "On-chain on Peaq Agung: data proofs, the NodeRegistry, and daily tROINT reward roots you claim from the app (Rewards).",
        ],
      },
      {
        id: "what-you-need",
        title: "What you need",
        bullets: [
          "A classic ESP32 or ESP32-S3 dev board and a USB data cable (charge-only cables won't work).",
          "An MQ-135 (or MQ-3) analog gas-sensor module.",
          "A regulated 5 V supply for the sensor heater, and two resistors per sensor: 12 kΩ and 20 kΩ.",
          "Chrome or Edge on a desktop computer (Web Serial is required).",
          "Optional: an EVM wallet such as MetaMask, to join the testnet.",
        ],
      },
      {
        id: "path",
        title: "The 5-step path",
        steps: [
          { number: "01", title: "Pick your hardware", detail: "Open the app (Launch app → Add node), choose Classic ESP32 or ESP32-S3, then MQ-135 and/or MQ-3." },
          { number: "02", title: "Wire it", detail: "Follow the wiring diagram generated for your exact parts: 5 V supply to VCC, common ground, and a 12 kΩ / 20 kΩ divider from AOUT to the GPIO shown." },
          { number: "03", title: "Connect & test", detail: "Plug in USB and click Connect. If the board runs other firmware, install the ROInt node firmware from the browser, then watch live readings until each sensor shows a good signal." },
          { number: "04", title: "Name & claim", detail: "Give the node a name and avatar (optional). Your board signs a one-time challenge with its own private key (hardware verification) and your wallet signs to claim it. You get a node ID and a QR card." },
          { number: "05", title: "Go live", detail: "Enter your 2.4 GHz Wi-Fi. When the network receives the first signed upload, a confirmation opens your node's page. It uploads every 10 seconds and appears on the explorer with its country and city." },
        ],
        links: [
          { label: "Join the network", href: "/app/add" },
          { label: "Explore live data", href: "/explorer" },
        ],
      },
      {
        id: "wiring",
        title: "Wiring the MQ-135",
        image: {
          src: "/mq135-mq3-wiring.svg",
          alt: "An MQ-135 module wired to a classic ESP32 DevKit: VCC to a separate 5 V supply, AO through a 12 kΩ / 20 kΩ divider to GPIO 34, and all grounds joined",
          caption: "One MQ-135 on GPIO 34 of a classic ESP32 DevKit. A second sensor repeats the circuit on GPIO 35. Check your module's pin labels before powering.",
        },
        bullets: [
          "Sensor VCC → external regulated 5 V. Power the ESP32 from USB. Don't back-feed the board's 5 V/VIN pin.",
          "Sensor GND, supply negative, and ESP32 GND → joined together. Without a common ground, readings are meaningless.",
          "Sensor AOUT → 12 kΩ → GPIO 34, and GPIO 34 → 20 kΩ → GND. At 5 V this gives about 3.1 V at the pin, inside the ESP32's limit.",
          "Leave DOUT unconnected. For a second sensor, repeat on GPIO 35 with its own divider.",
        ],
        callout:
          "If your module already limits AOUT to 3.3 V, measure it first and don't add a second divider. A reading stuck at 4095 means the pin is at or above its limit: unplug and recheck the divider.",
      },
      {
        id: "reading-output",
        title: "Reading the output",
        paragraphs: [
          "Over USB, the node firmware prints one JSON line per reading every 2 seconds (the join flow shows them live; any serial monitor at 115200 baud works too). Over Wi-Fi it uploads the same values every 10 seconds, signed with the node's key.",
          "adc_raw is the 12-bit ADC value (0–4095) and adc_pin_mv is the voltage at the ESP32 pin. Higher means more of the gases the MQ-135 reacts to (alcohol vapour, ammonia, smoke and similar). These are raw, uncalibrated values, not ppm, AQI, or a safety alarm.",
        ],
        code: '{"type":"reading","firmware":"0.4.2-node","sequence":42,"uptime_ms":84000,"sensor":"MQ-135","gpio":34,"adc_raw":1234,"adc_pin_mv":980}',
      },
      {
        id: "troubleshooting",
        title: "If something doesn't work",
        bullets: [
          "The board doesn't appear in the port picker: use a data cable and install the USB-serial driver for your board's chip (CP210x or CH340).",
          "Flashing fails or stalls: hold the board's BOOT button while it connects, then release.",
          "Port busy: close Arduino IDE, PlatformIO, or any other serial monitor using the board.",
          "Readings near 0: wrong GPIO or AOUT not connected. Readings stuck at 4095: missing divider, unplug immediately.",
          "Readings drift for the first minutes: normal heater warm-up. MQ sensors need a long burn-in for stable values.",
        ],
        links: [{ label: "More troubleshooting", href: "/docs/troubleshooting" }],
      },
      {
        id: "network-details",
        title: "Network details",
        code: "Network: Peaq Agung Testnet\nChain ID: 9990\nRPC: https://wss-async-agung.peaq.xyz\nExplorer: https://agung-testnet.subscan.io/\nFaucet: https://docs.peaq.xyz/peaqchain/build/getting-started/get-test-tokens",
        callout: "The site only ever asks your wallet for your public address. Never share a seed phrase or private key.",
      },
      {
        id: "go-further",
        title: "Go further",
        bullets: [
          "Hardware and firmware: board choices, the BME688 node design, and how the firmware works.",
          "Data and validation: the planned data schema, quality checks, and provenance.",
          "Research: open questions, sampling protocols, and how models will be evaluated fairly.",
          "Contributing: code, hardware, research, docs, and translation are all welcome.",
        ],
        links: [
          { label: "Your nodes, names & ownership", href: "/docs/nodes-and-ownership" },
          { label: "Rewards and transactions", href: "/docs/rewards" },
          { label: "Data provenance & on-chain proofs", href: "/docs/provenance" },
          { label: "Hardware setup", href: "/docs/hardware" },
          { label: "Research questions", href: "/docs/research-questions" },
          { label: "How to contribute", href: "/docs/contributing" },
        ],
      },
    ],
  },
  {
    slug: "architecture",
    title: "System architecture",
    description: "How a reading travels from an ESP32 to the explorer, the rewards ledger, the smell model, and Peaq.",
    category: "Concepts",
    status: "Reference",
    sections: [
      {
        id: "data-path",
        title: "From sensor to network",
        steps: [
          { number: "01", title: "ROInt Node", detail: "A sensor device (not a blockchain node): an ESP32 with MQ-135 / MQ-3 sensors reads its analog inputs every 2 seconds. On first boot it generated a P-256 key that never leaves the chip." },
          { number: "02", title: "Signed upload", detail: "Every 10 seconds it POSTs its readings to /api/ingest over Wi-Fi, signed with the device key, with a per-boot ID and sequence number." },
          { number: "03", title: "Verification", detail: "The server checks the signature against the key registered at join, rejects replays (each signed body is accepted once) and floods (one upload per 4 s)." },
          { number: "04", title: "Quality", detail: "Each reading is flagged ok, warming, saturated, dead, or flatline. Only all-ok uploads are valid." },
          { number: "05", title: "Air signal & events", detail: "Valid readings update the node's own baseline; a sustained rise opens a smell event, which the open model tries to name." },
          { number: "06", title: "Rewards", detail: "A valid upload earns 0.01 tROINT for the node's wallet, up to 50 per node per day. Once a day every wallet's total becomes one Merkle root on the RewardDistributor; owners claim it on-chain from the app." },
          { number: "07", title: "Proof on Peaq", detail: "Every 10 minutes the hashes of all new uploads are sealed into one Merkle root and sent to Peaq as a 0-value transaction, then confirmed with its block. Each finished day is also published as an open CSV whose hash goes on-chain." },
          { number: "08", title: "Identity on Peaq", detail: "The NodeRegistry contract records each node with its chip's public key and owner. The contract itself verifies the chip's P-256 signature and the owner's wallet signature, so no server has to be trusted." },
        ],
      },
      {
        id: "components",
        title: "Components",
        bullets: [
          "roint-firmware: node firmware for ESP32 and ESP32-S3 (device key, USB protocol, signed uploads, offline buffer, setup hotspot).",
          "roint-user-dashboard: the public site (explorer, docs, research), the contributor app (app.roint.network), and the network server (Next.js + MongoDB). It streams live data over Server-Sent Events and relays commitments to Peaq.",
          "roint-contracts: NodeRegistry (on-chain node identity and two-signature transfers) and the test token prototype.",
          "Peaq: anchors and dataset commitments (0-value transactions), the node registry, and wallets. Open datasets can also be pinned to IPFS.",
          "roint-sdk: the TypeScript SDK (npm @roint/sdk) for the public API, independent node-signature verification, and Peaq contract helpers.",
          "roint-sdk-python: the Python SDK (PyPI roint) for the whole Open API, proof and dataset verification, and pandas helpers.",
          "roint-admin-dashboard (private): the operators' console for settings, moderation, verifications, and the chain.",
        ],
      },
      {
        id: "roles",
        title: "Who does what",
        bullets: [
          "ROInt Node (contributors' devices): measures and signs data. A data node, not a blockchain node.",
          "ROInt network server: verifies signatures, checks quality, stores data, computes rewards, seals Merkle roots, and relays registrations to Peaq.",
          "Peaq nodes and validators (Peaq's infrastructure): run the chain that holds our commitments and the NodeRegistry.",
          "Owner wallet: claims nodes, signs changes, receives rewards.",
          "ROInt Verifier (planned): community software that re-checks data and proofs independently. Network software never takes the name \"node\", so the word always means the device.",
        ],
      },
      {
        id: "trust-boundaries",
        title: "What the proofs do and don't show",
        paragraphs: [
          "A valid signature proves the reading came from the board that holds that key, unchanged. The hardware check at join proves a real board was present. The Merkle anchor proves the data existed at that time and hasn't been edited since.",
          "None of that proves the reading is scientifically correct: someone could write their own firmware that signs invented values. Quality flags, per-node baselines, cross-node comparison, and human review exist to catch that, and sensor values are always labelled raw and uncalibrated.",
        ],
      },
    ],
  },
  {
    slug: "glossary",
    title: "Glossary",
    description: "The words used across ROInt, starting with what a ROInt Node is and isn't.",
    category: "Concepts",
    status: "Reference",
    sections: [
      {
        id: "devices-and-roles",
        title: "Devices and roles",
        bullets: [
          "ROInt Node (node): a physical sensor device, an ESP32 with its sensors, that measures the environment and signs every reading with a key generated on its chip. A data node in the DePIN sense, not a blockchain node.",
          "Blockchain node / validator: a computer that runs Peaq itself. Peaq operates these. A ROInt Node is never a validator, miner, or full node.",
          "Owner: the wallet that claimed a node. It signs changes and receives the node's rewards. One wallet can own many nodes.",
          "ROInt network server: the open-source service that verifies, stores, rewards, and anchors data.",
          "ROInt Verifier (planned): community software that independently re-checks data and proofs.",
        ],
      },
      {
        id: "identity",
        title: "Identity",
        bullets: [
          "Node key: the P-256 key pair the chip creates on first boot. The private key never leaves the board.",
          "Node ID: the first 8 bytes of SHA-256 of the node's public key, as 16 hex characters. It never changes for a board.",
          "Claim: the two signatures that join a node: the chip signs a one-time challenge (it's a real board) and the wallet signs ownership.",
          "NodeRegistry: the Peaq contract holding each node's key and owner. It checks both claim signatures itself.",
          "Blue tick (verified): a node approved after optional camera verification of the real hardware.",
          "Node name and avatar: a readable, unique name (or an automatic one like amber-fox-3f2a) and one of twelve avatars.",
        ],
      },
      {
        id: "data",
        title: "Data",
        bullets: [
          "Reading: one sensor value (raw ADC 0–4095 and pin millivolts) with a quality flag.",
          "Upload: one signed message from a node with its readings; its SHA-256 is the upload hash.",
          "Valid upload: every reading flagged ok. Only valid uploads earn tROINT.",
          "Air signal: a reading compared with the node's own slow baseline; 100 means normal.",
          "Smell event: a sustained rise above the baseline on one sensor, which the open model tries to name.",
          "Node purpose: environment monitoring (set up once), sample collection (guided recordings of named samples), or both.",
          "Sample session: one guided recording (clean air, sample, recovery), signed by the node and checked by Gates 1–3.",
          "Run, stop, restart: a run is a stretch of continuous uploads; a stop is a gap of three or more missed uploads; a restart is a new boot of the board. The same boot after a gap means only the connection was down.",
        ],
      },
      {
        id: "proofs-and-rewards",
        title: "Proofs and rewards",
        bullets: [
          "Merkle root and proof: one hash for a batch of uploads; a proof shows one upload is inside it.",
          "Anchor (commitment): a 0-value Peaq transaction carrying a Merkle root or a dataset hash.",
          "Open dataset: one finished UTC day of readings as a CSV, its hash on-chain, optionally pinned to IPFS (CID).",
          "Anchor wallet: the network's dedicated key that sends commitments and pays gas for registrations.",
          "tROINT: the test reward token (ERC-20 on Peaq Agung, no monetary value). Earned off-chain for valid uploads, claimed on-chain from daily reward roots.",
          "Reward root: a daily Merkle root over every wallet's total earned, published to the RewardDistributor contract.",
        ],
      },
    ],
  },
  {
    slug: "hardware",
    title: "Hardware setup",
    description: "Plan a sensor node and review electrical and research limitations before assembly.",
    category: "Build a node",
    status: "Proposed",
    sections: [
      {
        id: "supported-configurations",
        title: "Experimental prototype target",
        image: {
          src: "/mq135-mq3-wiring.svg",
          alt: "An MQ-135 module wired to a classic ESP32 DevKit: VCC to a separate 5 V supply, AO through a 12 kΩ / 20 kΩ divider to GPIO 34, and all grounds joined",
          caption:
            "One sensor on a classic ESP32. The Join flow draws this for your exact board, sensors, and pins. Check your module's pin labels before powering.",
        },
        paragraphs: [
          "The browser offers separate Wi-Fi-only firmware and an experimental MQ analog bench-test firmware. The MQ firmware supports one or two MQ-3 / MQ-135 analog channels and displays raw ADC counts and ADC-pin millivolts over local USB. It has no calibrated concentration, sample classification, sensor upload, or blockchain integration. This is not a certified safety instrument.",
        ],
      },
      {
        id: "candidate-parts",
        title: "MQ bench-test connection checklist",
        bullets: [
          "For a classic ESP32, the diagram uses ADC1 GPIO 34 for one sensor and GPIO 35 for an optional second sensor. The browser lets the operator choose supported ADC1 pins.",
          "Use a separate regulated 5 V supply sized for the exact sensor module(s); power the ESP32 separately. Connect sensor ground, supply negative, and ESP32 ground together.",
          "For a 5 V analog output, use a separate 12 kΩ series / 20 kΩ to GND divider per channel before the ADC. Verify the ADC node stays ≤3.3 V. Check the module first; do not blindly double-divide an already limited output.",
          "Leave DOUT unused. Record sensor module/board revision and allow manufacturer-specified warm-up. Raw ADC values do not equal ppm, AQI, or a hazard determination.",
          "Installing firmware erases the existing ESP32 sketch and flash data. Use only a board you are ready to reflash.",
        ],
        links: [{ label: "Open the join flow", href: "/app/add" }],
      },
      {
        id: "module-differences",
        title: "Why the exact module matters",
        paragraphs: [
          "A sensor IC and a breakout module are not interchangeable descriptions: breakouts can differ in regulators, level shifting, pin labels, and analog output range. MQ-family modules also require heater power and may expose voltages that are not safe for direct connection to ESP32 inputs. Confirm the specific board and module datasheets before designing an interface.",
        ],
      },
      {
        id: "electrical-safety",
        title: "Electrical safety",
        paragraphs: [
          "Before assembly, verify logic voltage, sensor-module requirements, pin mapping, heater current, and output levels against the manufacturers' documentation. Do not connect an unknown module output directly to an ESP32 input. Record the exact board and module revisions used in any eventual test.",
        ],
        callout:
          "The BME688 is on the hardware roadmap; the current node firmware supports MQ-135 and MQ-3. Confirm any module's voltage and pin labels before powering it.",
      },
    ],
  },
  {
    slug: "firmware",
    title: "Firmware and node software",
    description: "The roint-node firmware: device key, USB protocol, and signed uploads.",
    category: "Build a node",
    status: "Reference",
    sections: [
      {
        id: "overview",
        title: "One firmware for every node",
        paragraphs: [
          "The Join flow flashes roint-node onto classic ESP32 or ESP32-S3 boards straight from the browser. The same firmware handles one or two MQ-135 / MQ-3 sensors on any supported analog pin.",
        ],
        bullets: [
          "Device identity: a P-256 key generated with the hardware RNG on first boot and stored in flash. The node ID is the first 8 bytes of SHA-256(public key).",
          "Hardware verification: signs one-time server challenges over USB.",
          "Live test: prints raw readings over USB every 2 seconds.",
          "Signed uploads: POSTs readings every 10 seconds with an X-ROInt-Signature header (DER ECDSA over SHA-256 of the exact body).",
          "Real time (0.3): sets its clock by NTP and adds measured_at to each upload, so readings keep the moment they were taken.",
          "Offline buffer (0.3): when uploads can't get through, it keeps signing a reading every 30 seconds and stores it in flash (about 12 hours), then sends the backlog oldest first. The network accepts buffered readings up to 24 hours late.",
          "Setup hotspot (0.3): hold BOOT for 3 seconds (or start it with no Wi-Fi set) and it opens a Wi-Fi network named ROInt-xxxxxx with a setup page to choose a new network from your phone. Only Wi-Fi can be changed there; it closes after 10 minutes.",
          "Sample sessions (0.4): the node picks up a guided recording from the reply to its regular upload, records at 1 Hz, and signs the whole recording.",
          "Stability fix (0.4.1): earlier versions could crash right after an upload (reset reason panic or watchdog) and restart every ~10 seconds. Update over USB; your node ID is kept.",
          "Security (0.4.2, current): uploads to roint.network check the server's certificate, so a hostile Wi-Fi can't pose as the network, and the setup hotspot no longer opens by itself when Wi-Fi is lost. Update over USB; your node ID is kept.",
        ],
      },
      {
        id: "keep-your-id",
        title: "Updates keep your node ID",
        paragraphs: [
          "The node's key lives in flash storage (NVS at 0x9000) that firmware updates don't touch, so updating keeps the same node, name, rewards, and history. Only installing on a board that runs other firmware erases it and creates a new node.",
          "Every erase asks first. A board running other firmware shows what will be erased. A board that already is a ROInt Node offers Keep this node (update, identity kept) or Erase and start as a new node, which destroys its key and needs you to type ERASE.",
          "The first start after a full install prepares the offline-buffer storage and can take up to 30 seconds before the board answers.",
          "To update or change Wi-Fi without re-joining: App → Add node → \"A node I already have\", plug in by USB. From there you can also refresh the node's location after a move.",
        ],
      },
      {
        id: "usb-protocol",
        title: "USB protocol",
        paragraphs: ["JSON objects, one per line, at 115200 baud. Commands the browser sends:"],
        code: '{"command":"identity"}          // also reports time_synced, buffered_bytes, hotspot\n{"command":"sign","challenge":"<64 hex>"}\n{"command":"configure_sensors","channels":[{"sensor":"MQ-135","pin":34}]}\n{"command":"configure_network","ssid":"…","password":"…","server":"https://…","interval_s":10}\n{"command":"forget_network"}',
      },
      {
        id: "build",
        title: "Build it yourself",
        code: "cd roint-firmware\npio run                      # both boards\npio run -e esp32-node -t upload",
        callout: "A first install erases the board; updates keep the node ID. Wi-Fi details stay on the board and are never sent to ROInt. The classic ESP32 build uses the huge_app partition table (3 MB app, 896 KB storage for the offline buffer).",
      },
    ],
  },
  {
    slug: "data-schema",
    title: "Data schema",
    description: "Recommended fields for versioned sensor batches and research metadata.",
    category: "Data and validation",
    status: "Reference",
    sections: [
      {
        id: "batch-metadata",
        title: "Batch metadata",
        paragraphs: [
          "A reusable dataset needs the measurements and the context needed to interpret them. The fields below are proposed research metadata, not a published schema contract or a live ingestion API.",
        ],
        bullets: [
          "Dataset, batch, schema, experiment, and protocol identifiers.",
          "Node, board, sensor-module identifier, firmware, and calibration records.",
          "Timestamped raw ADC counts and ADC-pin millivolts; these are not gas concentration units.",
          "Sequence numbers, channel GPIO, units, and device-health flags.",
          "Environmental context such as temperature, humidity, pressure, airflow, and chamber conditions when available.",
          "Sample preparation, odour label and label source, replicate, quality checks, exclusions, and dataset license.",
        ],
      },
      {
        id: "example",
        title: "What the MQ firmware sends today",
        code: '{"type":"reading","firmware":"0.4.2-node","sequence":42,"uptime_ms":84000,"sensor":"MQ-3","gpio":34,"adc_raw":1234,"adc_pin_mv":980}',
        callout:
          "This is the exact line format that roint-firmware (mq_sensor.cpp) prints over USB serial, one JSON object per line (the values shown are an example). It is a raw, uncalibrated reading with no device signature; the network schema adds device identity, protocol, and environment context.",
      },
    ],
  },
  {
    slug: "validation",
    title: "Data validation",
    description: "The checks every upload passes before it counts, and what makes it earn rewards.",
    category: "Data and validation",
    status: "Reference",
    sections: [
      {
        id: "checks",
        title: "Checks on every upload",
        bullets: [
          "Schema: node ID, boot ID, sequence, uptime, firmware, and 1–4 readings with sensor, GPIO, raw ADC (0–4095), and pin millivolts.",
          "Signature: must verify against the public key the node registered with.",
          "Replay: each signed body is accepted once, ever; within a boot, sequence numbers must increase.",
          "Rate: at most one upload per 4 seconds per node.",
        ],
      },
      {
        id: "quality",
        title: "Quality flags",
        bullets: [
          "warming: the node has been up for less than 60 seconds; MQ heaters need time.",
          "saturated: 4090 or more; the pin is at its limit (check the divider).",
          "dead: 5 or less; nothing is connected or the sensor is unpowered.",
          "flatline: the same value 30 uploads in a row; a stuck input.",
          "ok: everything else. Only uploads where every reading is ok are valid and earn rewards.",
        ],
      },
      {
        id: "air-signal",
        title: "Air signal",
        paragraphs: [
          "Each channel keeps its own slow baseline (exponential moving average of ok readings). The air signal is 100 at the baseline and falls as the reading rises above it. It's relative to that node, not an official AQI or ppm.",
        ],
      },
    ],
  },
  {
    slug: "provenance",
    title: "Data provenance & on-chain proofs",
    description: "Signed uploads, Merkle anchoring, daily open datasets, IPFS, and the node registry on Peaq: how anyone can check ROInt data.",
    category: "Data and validation",
    status: "Reference",
    sections: [
      {
        id: "signatures",
        title: "Signed at the source",
        paragraphs: [
          "Every upload is signed by the node's own key. The server stores the SHA-256 of each signed body (the upload hash). With the node's public key, anyone can re-verify an upload using the ROInt SDK's verifyNodeSignature.",
        ],
      },
      {
        id: "anchoring",
        title: "Anchored on Peaq",
        steps: [
          { number: "01", title: "Seal", detail: "Every 10 minutes the hashes of all uploads not yet anchored become one Merkle root." },
          { number: "02", title: "Send", detail: "The anchor wallet sends a 0-value transaction whose data is ROINT-ANCHOR:v1:<root>. If the wallet has no key or no funds yet, sealed roots wait in a queue and are sent oldest first later, so nothing is skipped." },
          { number: "03", title: "Confirm", detail: "Once mined, the block number and time are recorded. The explorer's On-chain tab lists every commitment with links to the transaction, block, and anchor wallet on Subscan." },
          { number: "04", title: "Prove", detail: "Each upload page shows its Merkle path to the root, checked against the root that's on-chain." },
        ],
      },
      {
        id: "open-data",
        title: "Daily open datasets",
        paragraphs: [
          "After each UTC day ends (plus 24 hours, so offline readings can still arrive), all of its readings are published as one CSV at /api/network/datasets/<day>. Its SHA-256 is committed on-chain as ROINT-DATASET:v1:<day>:<sha256>.",
          "When the network pins datasets to IPFS (its own IPFS node or Pinata), the file's content address is committed too: ROINT-DATASET:v2:<day>:<sha256>:<cid>. Then anyone can fetch the identical file from any IPFS gateway.",
        ],
        code: "curl -s https://roint.network/api/network/datasets/2026-10-30 -o day.csv\nsha256sum day.csv        # must equal the hash in the transaction",
      },
      {
        id: "verify-yourself",
        title: "Check a commitment yourself",
        paragraphs: ["Every commitment page in the explorer checks the chain live and shows this command. It needs nothing from ROInt, just a public RPC:"],
        code: "curl -s -X POST https://wss-async-agung.peaq.xyz -H 'content-type: application/json' \\\n  --data '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getTransactionByHash\",\"params\":[\"<tx hash>\"]}' \\\n  | jq -r .result.input | xxd -r -p; echo",
      },
      {
        id: "registry",
        title: "Node identity on-chain",
        paragraphs: [
          "The NodeRegistry contract records each node's public key and owner. When a node joins, its two signatures (the chip's P-256 signature over a one-time challenge, and the owner's wallet signature) are relayed to the contract, which verifies both itself and checks that the node ID is the hash of the key. Owners pay no gas.",
          "Transfers between wallets need the owner's offer and the recipient's acceptance; the same two signatures move the node on-chain.",
        ],
        links: [{ label: "Your nodes, names & ownership", href: "/docs/nodes-and-ownership" }],
      },
      {
        id: "limits",
        title: "Limits",
        paragraphs: [
          "Anchoring proves data existed at a time and hasn't changed since; the registry proves which chip and wallet a node is. Neither proves a measurement is correct: that's what quality checks, per-node baselines, verification, and review are for. Raw readings stay off-chain because writing every reading to a blockchain would be slow, costly, and permanent.",
        ],
      },
    ],
  },
  {
    slug: "rewards",
    title: "Rewards and transactions",
    description: "How tROINT is earned, the exact reward math with worked examples, when and why the network sends transactions on Peaq, and how you claim.",
    category: "Your node",
    status: "Reference",
    sections: [
      {
        id: "summary",
        title: "In 30 seconds",
        bullets: [
          "Your node uploads signed readings every 10 seconds. Each valid upload earns 0.01 tROINT for the wallet that owns the node.",
          "One node can earn at most 50 tROINT per UTC day, however fast it uploads. That is 5,000 valid uploads, about 14 hours of a healthy node.",
          "Earning is free and off-chain: no transaction, no gas. It is added to the network's public reward ledger.",
          "Once a day the network puts every wallet's total on Peaq as one Merkle root. You claim from the app with one transaction, whenever you like.",
          "tROINT is a test token on Peaq Agung. It has no monetary value, there is no token sale, and it is not an investment.",
        ],
        callout: "The values on this page are the network defaults. The current values are always on the leaderboard page (Rates), and they are read live from the network settings.",
        links: [{ label: "Leaderboard and live rates", href: "/leaderboard" }, { label: "Claim in the app", href: "/app/rewards" }],
      },
      {
        id: "lifecycle",
        title: "From a reading to tokens in your wallet",
        steps: [
          { number: "01", title: "Upload (every 10 s, off-chain)", detail: "The node signs its readings with its chip key and sends them. No transaction, no fee." },
          { number: "02", title: "Check (instant)", detail: "The server verifies the signature, rejects replays and too-fast uploads, and flags each reading. Only an upload whose readings are all ok is valid." },
          { number: "03", title: "Earn (instant, off-chain)", detail: "A valid upload adds 0.01 tROINT to the owner's total in the reward ledger, until the node reaches the daily cap. You see it at once in the app and on the leaderboard." },
          { number: "04", title: "Seal (every 10 min, on-chain)", detail: "The hashes of all new uploads become one Merkle root, sent to Peaq. This proves the data, not the rewards." },
          { number: "05", title: "Publish (once a day, on-chain)", detail: "Every wallet's total earned so far becomes one leaf of a Merkle tree; its root goes to the RewardDistributor contract." },
          { number: "06", title: "Wait (10 min)", detail: "A safety delay: a wrong root can be cancelled before anyone claims from it." },
          { number: "07", title: "Claim (when you choose, on-chain)", detail: "App → Rewards → Claim. Your wallet sends one transaction; the contract checks your proof and mints what you haven't claimed yet." },
        ],
      },
      {
        id: "rules",
        title: "Reward rules",
        table: {
          head: ["Rule", "Default", "Why"],
          rows: [
            ["Reward per valid upload", "0.01 tROINT", "Pays for steady, good data, not for bursts."],
            ["Daily cap per node", "50 tROINT per UTC day", "Uploading faster can't pay more; one node can't dominate."],
            ["Day boundary", "00:00 UTC", "The day of the measurement time counts, also for readings sent later from the offline buffer."],
            ["Fastest upload accepted", "One per 4 seconds per node", "Measured on the signed measurement time, across reboots."],
            ["Late readings", "Up to 24 hours old", "The offline buffer can catch up after a Wi-Fi outage; older readings are refused."],
            ["Minimum firmware", "0.2.0", "Older firmware is stored but flagged outdated and earns nothing."],
          ],
        },
      },
      {
        id: "valid",
        title: "Which uploads earn",
        paragraphs: [
          "Every reading in an upload gets a quality flag. An upload is valid only if every one of its readings is ok. One bad sensor makes the whole upload earn nothing, so check both channels on a two-sensor node.",
        ],
        table: {
          head: ["Flag", "When", "Earns"],
          rows: [
            ["ok", "A normal reading", "Yes"],
            ["warming", "The first 60 seconds after the board starts (the MQ heater needs time)", "No"],
            ["saturated", "Raw value 4,090 or more (input at its maximum)", "No"],
            ["dead", "Raw value 5 or less (nothing connected, or a broken wire)", "No"],
            ["flatline", "The same value 30 uploads in a row (a stuck input)", "No"],
            ["outdated", "Firmware older than the network minimum", "No"],
          ],
        },
        bullets: [
          "A valid upload also earns nothing when: rewards are paused network-wide, the node is suspended, the wallet is banned, or the node is a sample-collection node (bench recordings are not environment data).",
          "Flagged uploads are still stored and shown. They just don't count.",
          "Simulated test nodes earn in the ledger so ranks can be tested, but their wallets are never put in an on-chain root, so their tROINT can never be claimed.",
        ],
      },
      {
        id: "math",
        title: "The math",
        paragraphs: [
          "The network counts in whole micro-tROINT units so there is no rounding: 1 tROINT = 1,000,000 units. Per upload, the reward is the rate, or what is left of today's cap, whichever is smaller:",
        ],
        codeLabel: "Formula",
        code: "reward = valid ? min(rate, cap - earnedToday) : 0\n\nrate        = 10,000 units      (0.01 tROINT)\ncap         = 50,000,000 units  (50 tROINT per node per UTC day)\nearnedToday = this node's units so far in this UTC day\n\nuploads to reach the cap = cap / rate = 5,000\non-chain amount (wei)    = units × 10^12   (the token has 18 decimals)",
      },
      {
        id: "example-day",
        title: "Example: one node, one day",
        paragraphs: [
          "A node with MQ-135 and MQ-3 is plugged in at 00:00 UTC and uploads every 10 seconds. That is 6 uploads a minute, 8,640 a day.",
        ],
        table: {
          head: ["Time (UTC)", "What happens", "Uploads", "Earned today"],
          rows: [
            ["00:00:00 – 00:01:00", "Warming: the first 6 uploads are flagged warming", "6 flagged", "0"],
            ["00:01:00 – 02:00:00", "Healthy readings", "714 valid", "7.14 tROINT"],
            ["02:00:00 – 02:30:00", "Wi-Fi drops; readings wait in the offline buffer", "0 sent", "7.14 tROINT"],
            ["02:30:00", "Wi-Fi back; the 180 buffered readings are sent and counted for their own times", "180 valid", "8.94 tROINT"],
            ["Until about 13:54", "Healthy readings continue", "valid count reaches 5,000", "50 tROINT (cap)"],
            ["13:54 – 24:00", "Still uploading and still valid, but the cap is reached", "about 3,640 valid", "50 tROINT"],
            ["00:00 next day", "New UTC day, the cap resets", "", "0 again"],
          ],
        },
        callout: "The uploads after the cap still matter: they are in the open dataset and the proofs. They just don't add tROINT. A node that is healthy for about 14 hours a day already earns the maximum.",
      },
      {
        id: "example-claim",
        title: "Example: claiming over a week",
        paragraphs: [
          "Roots carry your cumulative total, everything earned since you joined, not just one day. So you never lose anything by waiting, and one claim always collects everything that is waiting.",
        ],
        table: {
          head: ["Day", "Your total in the daily root", "Already claimed", "You click Claim", "You receive"],
          rows: [
            ["Mon", "50", "0", "Yes", "50 tROINT"],
            ["Tue", "100", "50", "No", "—"],
            ["Wed", "137.5", "50", "No", "—"],
            ["Thu", "187.5", "50", "Yes", "137.5 tROINT"],
            ["Fri", "187.5", "187.5", "—", "Nothing new until the next root"],
          ],
        },
        bullets: [
          "What you receive = total in the active root − what you already claimed. The contract keeps the second number.",
          "Earnings after the latest root are added to the next daily root, then become claimable 10 minutes after it is published.",
          "Several nodes on one wallet add up: three healthy nodes can earn up to 150 tROINT a day for that wallet.",
        ],
      },
      {
        id: "tiers",
        title: "Tiers",
        paragraphs: ["Your tier follows the total tROINT your wallet has earned, all nodes together. It never goes down."],
        table: {
          head: ["Tier", "From", "One node at the daily cap"],
          rows: [
            ["Sniffer", "0 tROINT", "Your first valid upload"],
            ["Scout", "10 tROINT", "About 3 hours (1,000 valid uploads)"],
            ["Tracker", "100 tROINT", "2 days"],
            ["Nose", "1,000 tROINT", "20 days"],
            ["Master Nose", "10,000 tROINT", "200 days (or 50 days with 4 nodes)"],
          ],
        },
      },
      {
        id: "transactions",
        title: "When transactions happen, and why",
        paragraphs: [
          "Most of ROInt is off-chain: uploads, earning, labels and sample sessions cost nothing and send no transaction. The chain is used only where a public, permanent record adds trust. Seven kinds of transaction exist; only the last one is sent by you.",
        ],
        table: {
          head: ["Transaction", "When", "Sent and paid by", "Why"],
          rows: [
            ["Batch seal (0-value, data = Merkle root)", "Every 10 minutes, if there are new uploads", "Network anchor wallet", "Proves no upload was changed or removed after it arrived."],
            ["Dataset hash (0-value)", "Once per finished UTC day", "Network anchor wallet", "Ties the open CSV of that day to a hash anyone can check."],
            ["Model fingerprint (0-value)", "When a new AI model version is published", "Network anchor wallet", "Shows which exact model made a prediction."],
            ["NodeRegistry.registerNode", "Once, after you claim a new node", "Network (gas paid for you)", "Puts the chip's public key and its owner on-chain; the contract checks both signatures."],
            ["NodeRegistry.transferNode", "When a node moves to another wallet", "Network (gas paid for you)", "Records the new owner, signed by both wallets."],
            ["RewardDistributor.publish", "Once a day, if any total changed", "Network publisher wallet", "Makes every balance checkable and claimable."],
            ["RewardDistributor.claim", "When you click Claim", "You (a tiny AGUNG gas fee)", "Mints your unclaimed tROINT to your address."],
          ],
        },
        bullets: [
          "Need AGUNG for gas? Use the Peaq faucet linked under Network details in the quickstart. Only the claim needs it.",
          "Every network transaction appears on the explorer's On-chain tab with its block, and links to Subscan.",
        ],
        links: [{ label: "Explorer · On-chain", href: "/explorer#chain" }, { label: "Data provenance", href: "/docs/provenance" }],
      },
      {
        id: "safety",
        title: "Safety limits and how to check",
        bullets: [
          "Contracts on Peaq Agung (chain 9990): ROIntToken 0xCe757B064F383A91d6edAaf1c8B62F96A29e9121 and RewardDistributor 0x8fFdb08474c084B65f5ecFA38f6a7E96DfC051BE.",
          "A new root waits 10 minutes before it can be claimed, and can be cancelled in that time.",
          "One root can add at most 1,000,000 tROINT across all wallets, and totals can never go down.",
          "Claims can't be repeated or redirected: the proof is tied to your address and total, and the tokens always go to that address, whoever sends the transaction.",
          "The admin can pause claims in an emergency. Your total stays in the ledger and in the published roots.",
          "Every root's full list is public. Rebuild the tree with OpenZeppelin's StandardMerkleTree and compare the root and data hash with the transaction.",
        ],
        codeLabel: "Check it yourself",
        code: "curl https://roint.network/v1/rewards/epochs          # every published root\ncurl https://roint.network/v1/rewards/epochs/1        # one root with its full list\ncurl https://roint.network/v1/rewards/<your-address>  # earned, published, claimed",
        links: [{ label: "Rebuild a reward root", href: "/developers/guides/reward-root" }, { label: "Rewards API", href: "/developers/rewards" }],
      },
      {
        id: "faq",
        title: "Common questions",
        bullets: [
          "My node is online but earns nothing: open its page and check the quality flags. Usually it is warming after a restart, a loose wire (dead), or one sensor stuck (flatline).",
          "The leaderboard shows tROINT but my wallet shows 0: tokens reach your wallet only when you claim. What you earned since the last daily root is included in the next one.",
          "Does uploading faster earn more? No. The cap is per node per day, and uploads closer than 4 seconds are refused.",
          "Can I sell tROINT? No. It is a test token with no value, for the testnet only.",
        ],
      },
    ],
  },
  {
    slug: "ai-ml",
    title: "AI: naming smells",
    description: "Smell-event detection, community labels, and the open k-nearest-neighbour model.",
    category: "Research",
    status: "Reference",
    sections: [
      {
        id: "events",
        title: "Smell events",
        paragraphs: [
          "When a channel rises to 1.3× its baseline it opens an event; it closes when the reading falls back under 1.12×. Single-upload spikes are ignored as noise. Each event records its peak, mean ratio, duration, and how the node's other sensor reacted.",
        ],
      },
      {
        id: "model",
        title: "The model",
        bullets: [
          "Node owners label events (wallet-signed) from a fixed list: alcohol / sanitizer, smoke, cooking, perfume / scent, cleaning product, fuel / solvent, outdoor / traffic air, other.",
          "Features: log peak ratio, log mean ratio, log duration, log ratio on the other sensor, all scale-free so nodes are comparable.",
          "Classifier: k-nearest neighbours (k = 3) on standardized features. It starts predicting after 5 labels.",
          "Evaluation: leave-one-out accuracy over all labels, recomputed live and shown on the AI page.",
        ],
        links: [{ label: "Open ROInt Intelligence", href: "/intelligence" }],
      },
      {
        id: "limits",
        title: "Limits",
        paragraphs: [
          "Two cheap, cross-sensitive sensors can't identify chemicals. Predictions are best guesses from similar past events, weighted by how much the community has labelled. Better sensors (BME688) and controlled sampling protocols are next on the research roadmap.",
        ],
      },
    ],
  },
  {
    slug: "research-protocols",
    title: "Research protocols",
    description: "Design experiments with controls, repeatability, and limitations documented.",
    category: "Research",
    status: "Proposed",
    sections: [
      {
        id: "protocol-record",
        title: "What a protocol should record",
        bullets: [
          "Research question, odour classes or unknown-sample policy, hypothesis, and measurable outcomes.",
          "Sensor array and board identifiers, calibration, warm-up, chamber conditions, and firmware revision.",
          "Sample preparation, environmental conditions, controls, labeling method, and human-review steps.",
          "Sampling schedule, randomized or balanced order where practical, replicates, exclusions, and data handling.",
          "Analysis plan for cross-device, cross-environment, and over-time evaluation, plus limitations and safety considerations.",
        ],
      },
      {
        id: "reproducibility",
        title: "Reproducibility checklist",
        paragraphs: [
          "Keep the protocol and analysis scripts versioned alongside the dataset manifest. Report deviations from the planned method and preserve the original records so another researcher can understand how conclusions were reached.",
        ],
      },
    ],
  },
  {
    slug: "research-questions",
    title: "Research questions",
    description: "The scientific questions guiding ROInt's proposed distributed e-nose research.",
    category: "Research",
    status: "Proposed",
    sections: [
      {
        id: "central-question",
        title: "Central research question",
        paragraphs: [
          "How can a distributed network of low-cost electronic noses use artificial intelligence to achieve reliable odour recognition across different sensors, devices, environments, and time periods?",
        ],
      },
      {
        id: "subquestions",
        title: "Questions to investigate",
        bullets: [
          "Data reliability: how effectively can validation detect malformed, duplicate, replayed, or suspicious submissions?",
          "Device heterogeneity: how do different sensors and devices affect classification, and can calibration improve transfer across nodes?",
          "Environmental and temporal variation: how do temperature, humidity, airflow, background gases, chamber conditions, and sensor aging affect odour signals?",
          "Unknown odours: how should a model identify samples outside its known classes and route them for human verification?",
          "Provenance trade-offs: does a ledger add any integrity, cost, or latency benefit compared with signed manifests or conventional storage, and if so, how much?",
        ],
      },
      {
        id: "evidence",
        title: "What would count as evidence?",
        paragraphs: [
          "Answering these questions requires a documented protocol, repeatable measurements, a multi-device dataset, appropriate held-out evaluations, and disclosed failure cases. The project PDFs outline this work; they do not report completed results.",
        ],
      },
    ],
  },
  {
    slug: "security-privacy",
    title: "Security and privacy",
    description: "Security and privacy basics for ROInt: how nodes, keys, and readings are protected, what data is public by design, and the limits of a research prototype.",
    category: "Project",
    status: "Reference",
    sections: [
      {
        id: "security-basics",
        title: "Security basics",
        bullets: [
          "Never commit Wi-Fi passwords, API tokens, private keys, or participant data.",
          "Use authenticated and encrypted transport when transmitting data.",
          "Validate input at ingestion and apply size and rate limits to future APIs.",
          "Keep device credentials and dataset access separate from public identifiers.",
          "Report suspected vulnerabilities privately to the project maintainers.",
        ],
      },
      {
        id: "privacy-basics",
        title: "Privacy basics",
        paragraphs: [
          "A deployment must disclose what data it collects, why it collects it, how long it is retained, who can access it, and how contributors can request changes or deletion where applicable. Avoid collecting precise location or personal information unless there is a justified need and informed consent.",
        ],
      },
      {
        id: "prototype-limitations",
        title: "Prototype limitations",
        paragraphs: [
          "A live public-chain block feed is available at /explorer. No ROInt node-registration contract, sensor submission API, device activity feed, or reward transaction is deployed.",
        ],
      },
    ],
  },
  {
    slug: "contributing",
    title: "Contributing",
    description: "Ways to contribute across software, hardware, research, and documentation.",
    category: "Community",
    status: "Guide",
    sections: [
      {
        id: "contribution-areas",
        title: "Choose an area",
        bullets: [
          "Software: review architecture, test parsing and validation code, or improve tooling.",
          "Hardware: document exact tested parts, wiring, power requirements, and repeatable setup.",
          "Research: propose protocols, baselines, validation plans, and independent evaluations.",
          "Documentation: clarify setup instructions and distinguish verified behavior from proposals.",
        ],
      },
      {
        id: "workflow",
        title: "Contribution workflow",
        code: "Choose an area → Read the guide → Set up locally → Run checks → Open an issue or pull request",
        paragraphs: [
          "Before contributing, check the repository for its current license, contribution guidelines, and issue tracker. Do not assume that code or datasets have a particular license until maintainers publish it.",
        ],
      },
    ],
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting",
    description: "Fixes for common node problems, then a checklist for research-data issues.",
    category: "Community",
    status: "Guide",
    sections: [
      {
        id: "node-offline",
        title: "My node is offline",
        bullets: [
          "Check power first: a weak charger or the MQ heater on the ESP32's 5V pin causes brownouts. The node page shows the last restart reason.",
          "New router or password? App → Add node → \"A node I already have\", plug in by USB, Change Wi-Fi. Or hold BOOT for 3 seconds and set it from your phone via the ROInt-xxxxxx hotspot (firmware 0.3 and later).",
          "Server address changed? Use the same \"A node I already have\" screen; the node keeps its ID.",
          "With firmware 0.3 nothing is lost during short outages: the backlog arrives when it's back online.",
        ],
      },
      {
        id: "restarts",
        title: "It keeps restarting",
        bullets: [
          "See exactly when: the node page's Run history lists every run, stop, and restart with its reason, and tells a board restart from a Wi-Fi outage.",
          "Brownout: power the MQ heater from a separate 5 V supply and join grounds; use a 1 A+ USB charger and a good cable.",
          "Panic or watchdog every ~10 seconds: a bug in firmware before 0.4.1. Update over USB (App → Add node → A node I already have → Update firmware); your node ID is kept.",
          "A node that restarted twice in 5 minutes can't start a sample session until it runs steadily.",
          "Readings in the first minute after each restart count as warm-up and don't earn rewards.",
        ],
      },
      {
        id: "wallet",
        title: "Connect wallet does nothing",
        bullets: [
          "Read the red message under the button: it names the problem.",
          "\"Your wallet already has a request waiting\": click the MetaMask icon in the browser toolbar and answer (or reject) the old popup, then try again.",
          "\"No wallet found\": install MetaMask (or another EVM wallet) and reload. With several wallet extensions, ROInt picks MetaMask when it's installed.",
          "Approve adding and switching to Peaq Agung Testnet when asked.",
        ],
      },
      {
        id: "camera",
        title: "Camera verification won't start",
        bullets: [
          "Browsers allow the camera only on https:// or localhost. Allow it in the address bar when asked.",
          "No camera on this computer? The verification page shows a QR code to continue on your phone.",
        ],
      },
      {
        id: "hardware",
        title: "Hardware is not detected",
        bullets: [
          "Confirm board and sensor part numbers against the relevant manufacturer documentation.",
          "Check power, ground, bus wiring, I²C address, and voltage compatibility.",
          "Use a known-good cable and inspect serial output for explicit errors.",
        ],
      },
      {
        id: "data",
        title: "Readings look inconsistent",
        bullets: [
          "Record warm-up time, ambient conditions, and calibration history.",
          "Check timestamps, sampling intervals, units, and sensor status flags.",
          "Repeat the procedure with controls and preserve failed runs for investigation.",
        ],
      },
      {
        id: "support",
        title: "Ask for help",
        paragraphs: [
          "When requesting help, include board and sensor versions, relevant firmware commit, protocol, and sanitized logs. Remove credentials, personal information, and precise location data first.",
        ],
      },
    ],
  },
  {
    slug: "nodes-and-ownership",
    title: "Your nodes, names & ownership",
    description: "Run many nodes from one wallet, name them, manage them over USB, and transfer them safely.",
    category: "Your node",
    status: "Guide",
    sections: [
      {
        id: "one-node",
        title: "One ESP32 = one node = one owner",
        paragraphs: [
          "A ROInt Node is a sensor board, identified by a key its chip created and never reveals. It provides data; it doesn't run or validate the blockchain. The node ID is the first 8 bytes of SHA-256 of that public key, so the same board is always the same node: after power cuts, new Wi-Fi, or firmware updates.",
          "One wallet can own any number of nodes, each with its own sensors (MQ-135, MQ-3, or both) and place. Rewards from all of them go to that wallet.",
        ],
      },
      {
        id: "names",
        title: "Names and avatars",
        bullets: [
          "Every node has a readable name: one you choose, or an automatic one like amber-fox-3f2a.",
          "Chosen names are unique across the network: 3–24 lowercase letters, numbers, and single hyphens, starting with a letter.",
          "Pick one of twelve avatars. Set both when joining, or later from My nodes or the node's page; your wallet signs each change (free, nothing on-chain).",
        ],
      },
      {
        id: "manage",
        title: "Manage a node you already have",
        paragraphs: ["App → Add node → \"A node I already have\". Plug the node in by USB; it's recognised by its key. Then:"],
        bullets: [
          "Change Wi-Fi: confirmed only when the network receives a new upload.",
          "Update firmware: keeps the node ID, sensors, and Wi-Fi.",
          "Update location: re-checks the hardware and your wallet and records the new city. Nodes that joined before on-chain claims were stored need this once to be registered in the on-chain NodeRegistry.",
        ],
      },
      {
        id: "run-history",
        title: "Run history",
        paragraphs: [
          "Every node page has a Run history: when the node ran, for how long, when it stopped, and why it came back, over 24 hours, 7 days, 30 days, or all time.",
        ],
        bullets: [
          "Running now for how long, and how long the board itself has been powered on (from its own uptime counter).",
          "Uptime %, total running time, stops (gaps longer than three missed uploads), restarts with their reason, and the longest run.",
          "A timeline bar with every restart marked, and a table of runs with start, stop, duration, and how long it was off afterwards.",
          "A stop that ends with the same boot means only Wi-Fi or the internet was down; a new boot means the board restarted (power cut, brownout, crash). Readings buffered offline count at the time they were measured.",
        ],
      },
      {
        id: "app",
        title: "The contributor app",
        bullets: [
          "Home: node health, next steps, earnings, AI contribution, achievements.",
          "Notifications: a node goes offline, restart-loops, needs a firmware update, or has smell events to name; or someone offers you a node.",
          "Rewards: per day and per node, your pace, the daily cap, your rank, and tROINT on-chain: claimable now, the next daily root, and the Claim button.",
          "Samples: calibrate (blank, then ethanol reference), then record named samples, including your own names; cancel a session at any time.",
          "Settings: wallet, network, and CSV export of your nodes' readings.",
        ],
        links: [{ label: "Open the app", href: "/app" }],
      },
      {
        id: "transfer",
        title: "Transferring a node",
        steps: [
          { number: "01", title: "Offer", detail: "On the node's page, the owner enters the recipient's wallet address and signs the offer. It stays open for 7 days and can be cancelled." },
          { number: "02", title: "Accept", detail: "The recipient opens the link (/app/transfer/<node>) with that wallet and signs to accept. Nothing changes before that." },
          { number: "03", title: "Recorded", detail: "The node, its name, history, and blue tick move to the new owner. Rewards already earned stay with the previous owner. The same two signatures update the on-chain registry; the network pays the gas." },
        ],
        callout: "Two signatures are required so a node can never be sent to a mistyped address or taken without consent.",
      },
    ],
  },
  {
    slug: "sample-sessions",
    title: "Sample collection",
    description: "Record named samples in guided sessions; how the network checks each recording before it joins the open smell library.",
    category: "Your node",
    status: "Guide",
    sections: [
      {
        id: "two-ways",
        title: "Two ways to take part",
        bullets: [
          "Environment monitoring: set up once and forget it. The node measures the air around it all day for the worldwide environment map and open data.",
          "Sample collection: you record named samples (vodka, smoke, coffee…) in short guided sessions to build the open smell library.",
          "Both: environment data all day, samples whenever you like. Choose when joining, or change it on the node's page.",
        ],
      },
      {
        id: "session",
        title: "A session, step by step",
        steps: [
          { number: "01", title: "Start", detail: "In the app (Samples), pick your node and what you're sampling: one from the list, or type your own name (its result stays unverified until others record the same thing). Your wallet signs it and the network creates a one-time session code. The node must be online, on firmware 0.4.1+, and running steadily (no restarts in the last 5 minutes). You can cancel a session at any time." },
          { number: "02", title: "Pick-up", detail: "The node receives the session with its next regular upload (about 10 seconds; no USB). It pauses its environment uploads." },
          { number: "03", title: "Clean air · 60 s", detail: "Keep the sample closed and at least 1 m away." },
          { number: "04", title: "Sample · 45 s", detail: "Hold it open about 2 cm below the sensors. Don't touch or blow on them." },
          { number: "05", title: "Recovery · 120 s", detail: "Take it away. The node then signs the whole recording with its key and the session code and sends it." },
        ],
      },
      {
        id: "calibrate",
        title: "Calibrate once: blank and ethanol reference",
        paragraphs: [
          "Before samples, every node records two references: a blank (a rinsed, empty jar or plain water, which should give no response) and an ethanol reference (a capful of vodka or 40% ethanol). The blank catches fake recordings: a \"sample\" that looks like your blank is rejected. The reference calibrates your sensors' sensitivity, so a node in Nepal and one in Japan can be compared.",
        ],
      },
      {
        id: "checks",
        title: "How each recording is checked",
        bullets: [
          "Gate 1 · Integrity: signed by the node's key with the session code, firmware 0.4.1+, heater warmed up, recorded continuously without a restart, every point present, nothing maxed out, and delivered only after the protocol's real time had passed.",
          "Gate 2 · Physics: a stable clean-air baseline, a real response (at least 5× the noise and 5%), rising while the sample was held and falling afterwards, and clearly above your own blank.",
          "Gate 3 · Normalization: readings are converted to sensor resistance and divided by the clean-air value, then compared with your ethanol reference, so different builds become comparable.",
        ],
        callout: "Passing means the recording is genuine and well-formed, not yet that it really was vodka. Label evidence (agreement with other people's independent recordings) and each contributor's track record come in the next release and will re-score recordings automatically.",
      },
      {
        id: "what-can-be-sensed",
        title: "What MQ sensors can sense",
        paragraphs: [
          "MQ-3 reacts mostly to alcohol-type gases (vodka, beer, sanitizer, perfume, petrol); MQ-135 to ammonia, smoke, and benzene-type gases. The app only offers samples at least one of your sensors can sense. Fresh milk and plain water give off too little gas for MQ sensors; they need a BME688-class sensor (hardware tier 2).",
        ],
      },
    ],
  },
  {
    slug: "verified-nodes",
    title: "Verified nodes (blue tick)",
    description: "Optional camera verification: scan the node's QR sticker and take two photos for an operator to review.",
    category: "Your node",
    status: "Guide",
    sections: [
      {
        id: "why",
        title: "What the blue tick means",
        paragraphs: [
          "Every node already proves with its own key that it's a real board. The blue tick adds a human check that it's real hardware with a gas sensor, installed in a real place. It's optional: unverified nodes work and earn the same. Verified nodes show a blue tick across the explorer and can be filtered.",
        ],
      },
      {
        id: "how",
        title: "How to get it",
        steps: [
          { number: "01", title: "Sticker", detail: "Print the node's QR sticker (/sticker/<node>) and stick it on the board or case." },
          { number: "02", title: "Scan", detail: "From the node's page or card choose Get verified. The camera reads the sticker and checks it belongs to this node." },
          { number: "03", title: "Photos", detail: "Take two live photos: the device with its sensor and sticker, and where it's installed. Photos come only from the camera, never from files." },
          { number: "04", title: "Sign & review", detail: "Your wallet signs the node ID, a fingerprint of both photos, and the time. An operator approves or explains what to retake." },
        ],
        callout: "Photos are seen only by network operators and are never published. Avoid faces and personal documents.",
      },
    ],
  },
];

export const docsGroups = [
  { title: "Start here", slugs: ["quickstart"] },
  { title: "Concepts", slugs: ["architecture"] },
  { title: "Build a node", slugs: ["hardware", "firmware"] },
  { title: "Your node", slugs: ["nodes-and-ownership", "sample-sessions", "verified-nodes"] },
  { title: "Data and validation", slugs: ["data-schema", "validation", "provenance", "rewards"] },
  { title: "Research", slugs: ["research-questions", "ai-ml", "research-protocols"] },
  { title: "Project", slugs: ["security-privacy"] },
  { title: "Community", slugs: ["contributing", "troubleshooting"] },
];
