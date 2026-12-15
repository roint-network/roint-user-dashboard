// How a reading travels through ROInt, as an animated illustration with the explanation below it:
// a node sniffs the air → a signed packet reaches the network, which checks it → uploads fold into
// a Merkle root sealed in a Peaq block → open data, the API, and models; a tROINT coin returns to
// the owner's wallet. It illustrates the real pipeline, not live data. Text lives in HTML below the
// drawing so it wraps in every language and stays readable on phones.
import type { Messages } from "@/app/i18n/messages";
import Link from "@/app/i18n/Link";

const Y = 128;
const X = [150, 430, 710, 990] as const;
const ROUTE = `M${X[0] + 50} ${Y} H ${X[3] - 40}`;
const REWARD = `M${X[2]} ${Y + 78} C ${X[2]} ${Y + 150}, ${X[0] + 140} ${Y + 150}, ${X[0] + 62} ${Y + 122}`;
const LINKS = ["/app/add", "/explorer", "/explorer/commitments", "/developers"] as const;

function Plate({ x, n }: { x: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={Y} r="78" className="hf-plate" />
      <text x={x - 54} y={Y - 50} className="hf-num">0{n}</text>
    </g>
  );
}

function NodeArt() {
  const x = X[0];
  return (
    <g>
      {/* smell drifting into the sensor */}
      {[0, 1, 2].map((i) => <circle key={i} cx={x - 70} cy={Y - 20 + i * 18} r="3.2" className="hf-smell" style={{ animationDelay: `${i * 0.7}s` }} />)}
      {/* MQ module with its sensor can */}
      <rect x={x - 52} y={Y - 30} width="56" height="62" rx="7" fill="#1D3F8F" />
      <circle cx={x - 24} cy={Y + 1} r="21" fill="#C7A253" />
      <circle cx={x - 24} cy={Y + 1} r="17" fill="#C9CED6" />
      <circle cx={x - 24} cy={Y + 1} r="12" fill="url(#hf-mesh)" />
      {/* jumper wires to the ESP32 */}
      <path d={`M${x + 4} ${Y - 12} H ${x + 16}`} stroke="#E5484D" strokeWidth="2.5" />
      <path d={`M${x + 4} ${Y} H ${x + 16}`} stroke="#F59E0B" strokeWidth="2.5" />
      <path d={`M${x + 4} ${Y + 12} H ${x + 16}`} stroke="#64748B" strokeWidth="2.5" />
      {/* ESP32 */}
      <rect x={x + 16} y={Y - 36} width="40" height="74" rx="6" fill="#151A22" />
      <rect x={x + 22} y={Y - 30} width="28" height="24" rx="3" fill="#B9BEC6" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + 21} cy={Y + 2 + i * 7} r="1.6" fill="#D4A82A" />)}
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + 51} cy={Y + 2 + i * 7} r="1.6" fill="#D4A82A" />)}
      {/* Wi-Fi */}
      <g className="hf-wifi" transform={`translate(${x + 36} ${Y - 44})`}>
        <path d="M-7 0a10 10 0 0 1 14 0" /><path d="M-13 -6a18 18 0 0 1 26 0" />
      </g>
    </g>
  );
}

function NetworkArt() {
  const x = X[1];
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x - 38} y={Y - 34 + i * 24} width="76" height="18" rx="5" className="hf-rack" />
          <circle cx={x - 26} cy={Y - 25 + i * 24} r="2.6" className="hf-led" style={{ animationDelay: `${i * 0.5}s` }} />
          <path d={`M${x - 14} ${Y - 25 + i * 24} H ${x + 26}`} className="hf-rack-line" />
        </g>
      ))}
      <g className="hf-check" transform={`translate(${x + 30} ${Y + 30})`}>
        <path d="M0 -16 12 -11v9c0 8-5 14-12 17-7-3-12-9-12-17v-9Z" />
        <path d="m-5 0 3.5 3.5L6 -4" className="hf-check__tick" />
      </g>
    </g>
  );
}

function ChainArt() {
  const x = X[2];
  const leaves = [x - 42, x - 14, x + 14, x + 42];
  return (
    <g>
      {/* Merkle tree: four uploads → two → root */}
      {leaves.map((lx, i) => <path key={i} d={`M${lx} ${Y - 2} L ${i < 2 ? x - 28 : x + 28} ${Y - 26}`} className="hf-tree" />)}
      <path d={`M${x - 28} ${Y - 26} L ${x} ${Y - 46} M${x + 28} ${Y - 26} L ${x} ${Y - 46}`} className="hf-tree" />
      {leaves.map((lx, i) => <rect key={i} x={lx - 7} y={Y - 4} width="14" height="12" rx="3" className="hf-leaf" style={{ animationDelay: `${i * 0.25}s` }} />)}
      <circle cx={x - 28} cy={Y - 26} r="6" className="hf-branch" />
      <circle cx={x + 28} cy={Y - 26} r="6" className="hf-branch" />
      <circle cx={x} cy={Y - 46} r="9" fill="url(#hf-grad)" className="hf-root" />
      {/* the root sealed into a chain of blocks */}
      <path d={`M${x} ${Y - 37} V ${Y + 22}`} className="hf-seal" />
      {[-34, 0, 34].map((dx, i) => (
        <g key={dx}>
          <rect x={x + dx - 13} y={Y + 24} width="26" height="24" rx="5" className={i === 1 ? "hf-block hf-block--new" : "hf-block"} />
          {i < 2 && <path d={`M${x + dx + 13} ${Y + 36} H ${x + dx + 21}`} className="hf-tree" />}
        </g>
      ))}
    </g>
  );
}

function OpenArt() {
  const x = X[3];
  return (
    <g>
      {/* dataset sheet */}
      <rect x={x - 46} y={Y - 36} width="52" height="66" rx="6" className="hf-sheet" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={x - 38} y={Y - 26 + i * 11} width={i === 0 ? 36 : 28 + (i % 2) * 8} height="5" rx="2.5" className={i === 0 ? "hf-sheet__head" : "hf-sheet__row"} style={{ animationDelay: `${i * 0.3}s` }} />)}
      {/* API and model */}
      <rect x={x + 14} y={Y - 38} width="40" height="24" rx="6" className="hf-api" />
      <text x={x + 34} y={Y - 22} textAnchor="middle" className="hf-api__text">/v1</text>
      <g transform={`translate(${x + 34} ${Y + 14})`} className="hf-model">
        <path d="M-12 -8 0 0 -12 8M12 -8 0 0 12 8" />
        <circle cx="-12" cy="-8" r="3.5" /><circle cx="-12" cy="8" r="3.5" /><circle cx="12" cy="-8" r="3.5" /><circle cx="12" cy="8" r="3.5" />
        <circle cx="0" cy="0" r="5" fill="url(#hf-grad)" />
      </g>
    </g>
  );
}

function WalletArt() {
  const x = X[0] + 40;
  const y = Y + 112;
  return (
    <g>
      <rect x={x} y={y} width="44" height="30" rx="7" fill="url(#hf-grad)" />
      <rect x={x + 26} y={y + 10} width="18" height="11" rx="4" className="hf-wallet-flap" />
      <circle cx={x + 33} cy={y + 15.5} r="2.4" fill="#07090D" />
    </g>
  );
}

export function HeroFlow({ text }: { text: Messages["home"]["flow"] }) {
  const steps = [
    { title: text.node, detail: text.nodeDetail, chips: ["ESP32", "MQ-135 · MQ-3"] },
    { title: text.network, detail: text.networkDetail, chips: ["sig ✓", "quality ✓"] },
    { title: text.chain, detail: text.chainDetail, chips: ["Merkle root", "NodeRegistry"] },
    { title: text.open, detail: text.openDetail, chips: ["CSV · Parquet", "/v1", "CC BY 4.0"] },
  ];
  return (
    <figure className="hero-flow">
      <svg viewBox="0 36 1140 258" role="img" aria-label={text.label} className="hero-flow__art">
        <defs>
          <linearGradient id="hf-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2EF2C1" /><stop offset="1" stopColor="#8B7CFF" /></linearGradient>
          <pattern id="hf-mesh" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#D9DCE1" /><circle cx="2" cy="2" r="1" fill="#8E949E" /></pattern>
          <path id="hf-route" d={ROUTE} />
          <path id="hf-reward" d={REWARD} />
        </defs>

        {/* the track, and packets travelling it (drawn first so they pass behind each stage) */}
        <path d={ROUTE} className="hf-track" />
        {[0, -2, -4].map((begin) => (
          <g key={begin} className="hf-packet">
            <rect x="-11" y="-7" width="22" height="14" rx="4" fill="url(#hf-grad)" />
            <path d="M-6 -1 0 3 6 -1" stroke="#07090D" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            <animateMotion dur="6s" begin={`${begin}s`} repeatCount="indefinite"><mpath href="#hf-route" /></animateMotion>
          </g>
        ))}
        <path d={REWARD} className="hf-reward-track" />
        <g className="hf-packet">
          <circle r="10" fill="url(#hf-grad)" />
          <text y="3.5" textAnchor="middle" className="hf-coin">t</text>
          <animateMotion dur="6s" begin="-3s" repeatCount="indefinite"><mpath href="#hf-reward" /></animateMotion>
        </g>

        {X.map((x, i) => <Plate key={x} x={x} n={i + 1} />)}
        <NodeArt />
        <NetworkArt />
        <ChainArt />
        <OpenArt />
        <WalletArt />

        <g className="hero-flow__tags">
          <text x={(X[0] + X[1]) / 2} y={Y - 14} textAnchor="middle">{text.toNetwork}</text>
          <text x={(X[1] + X[2]) / 2} y={Y - 14} textAnchor="middle">{text.toChain}</text>
          <text x={(X[2] + X[3]) / 2} y={Y - 14} textAnchor="middle">{text.toOpen}</text>
        </g>
      </svg>

      <ol className="hero-flow__steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <Link href={LINKS[index]}>
              <span className="hero-flow__n">0{index + 1}</span>
              <h3>{step.title} <span aria-hidden="true">→</span></h3>
              <p>{step.detail}</p>
              <span className="hero-flow__chips">{step.chips.map((chip) => <code key={chip}>{chip}</code>)}</span>
            </Link>
          </li>
        ))}
      </ol>
      <figcaption className="hero-flow__reward">
        <span className="hero-flow__coin" aria-hidden="true">t</span>
        <span>{text.reward}</span>
      </figcaption>
    </figure>
  );
}
