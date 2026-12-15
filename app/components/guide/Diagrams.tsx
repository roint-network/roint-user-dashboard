// Animated explainers for the guide. Inline SVG and CSS only, theme tokens for colour; every
// animation stops for visitors who prefer reduced motion (see .guide-anim in globals.css).

/** Node → network → Peaq → open data: four stages joined by links a signed reading travels along. */
export function LayersFlow({ items, packet }: { items: { title: string; detail: string }[]; packet: string }) {
  return (
    <div className="guide-layers">
      <ol>
        {items.map((item, index) => (
          <li key={item.title} style={{ ["--i" as string]: index }}>
            <span className="guide-layers__n">{String(index + 1).padStart(2, "0")}</span>
            <h3>{item.title}</h3>
            <p>{item.detail}</p>
            {index < items.length - 1 && <span className="guide-layers__link" aria-hidden="true"><i className="guide-anim" /></span>}
          </li>
        ))}
      </ol>
      <p className="guide-layers__legend"><i aria-hidden="true" />{packet}</p>
    </div>
  );
}

/** One upload passing the four arrival checks, ticking each in turn. */
export function ValidityChecks({ checks }: { checks: { title: string; detail: string }[] }) {
  return (
    <ol className="guide-checks">
      {checks.map((check, index) => (
        <li key={check.title} style={{ ["--i" as string]: index }}>
          <span className="guide-checks__tick guide-anim" aria-hidden="true">✓</span>
          <div>
            <h3>{check.title}</h3>
            <p>{check.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The sensor curve of a sample session: baseline, rise while the sample is held, recovery. */
export function SampleCurve({ phases }: { phases: { title: string; time: string; detail: string }[] }) {
  // Phase widths follow their real durations: 60 s, 45 s, 120 s (of 225 s).
  const widths = [60, 45, 120].map((seconds) => (seconds / 225) * 100);
  return (
    <figure className="guide-curve">
      <svg viewBox="0 0 450 160" role="img" aria-label={phases.map((phase) => `${phase.title} ${phase.time}`).join(", ")}>
        <rect x={(widths[0]! / 100) * 450} y="0" width={(widths[1]! / 100) * 450} height="160" className="guide-curve__band" />
        <line x1="0" y1="130" x2="450" y2="130" className="guide-curve__axis" />
        <line x1="0" y1="10" x2="0" y2="130" className="guide-curve__cursor guide-anim" />
        <path
          className="guide-curve__line"
          d="M0 120 L40 121 L80 119 L120 120 C128 120 132 104 140 86 C150 62 160 44 170 38 C180 34 190 34 200 36 C214 40 222 60 236 80 C256 104 290 114 330 117 C370 119 410 120 450 120"
        />
      </svg>
      <figcaption>
        {phases.map((phase, index) => (
          <span key={phase.title} style={{ width: `${widths[index]}%` }}>
            <b>{phase.title} · {phase.time}</b>
            <small>{phase.detail}</small>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Eight upload hashes folding into one root that lands on Peaq. */
export function MerkleTree({ leaf, root }: { leaf: string; root: string }) {
  const leaves = Array.from({ length: 8 }, (_, i) => 30 + i * 55);
  const level1 = [0, 1, 2, 3].map((i) => (leaves[i * 2]! + leaves[i * 2 + 1]!) / 2);
  const level2 = [0, 1].map((i) => (level1[i * 2]! + level1[i * 2 + 1]!) / 2);
  const top = (level2[0]! + level2[1]!) / 2;
  return (
    <figure className="guide-merkle">
      <svg viewBox="0 0 440 250" role="img" aria-label={`8 × ${leaf} → ${root}`}>
        {leaves.map((x, i) => <line key={`a${i}`} x1={x} y1="200" x2={level1[Math.floor(i / 2)]} y2="140" className="guide-merkle__edge guide-anim" style={{ ["--d" as string]: "0s" }} />)}
        {level1.map((x, i) => <line key={`b${i}`} x1={x} y1="140" x2={level2[Math.floor(i / 2)]} y2="85" className="guide-merkle__edge guide-anim" style={{ ["--d" as string]: ".6s" }} />)}
        {level2.map((x, i) => <line key={`c${i}`} x1={x} y1="85" x2={top} y2="38" className="guide-merkle__edge guide-anim" style={{ ["--d" as string]: "1.2s" }} />)}
        {leaves.map((x, i) => <rect key={`l${i}`} x={x - 18} y="200" width="36" height="22" rx="6" className="guide-merkle__leaf" />)}
        {level1.map((x, i) => <circle key={`m${i}`} cx={x} cy="140" r="9" className="guide-merkle__node guide-anim" style={{ ["--d" as string]: ".5s" }} />)}
        {level2.map((x, i) => <circle key={`n${i}`} cx={x} cy="85" r="10" className="guide-merkle__node guide-anim" style={{ ["--d" as string]: "1.1s" }} />)}
        <circle cx={top} cy="38" r="14" className="guide-merkle__root guide-anim" style={{ ["--d" as string]: "1.7s" }} />
        <text x={top + 24} y="43" className="guide-merkle__label">{root}</text>
        <text x="220" y="244" textAnchor="middle" className="guide-merkle__label guide-merkle__label--muted">8 × {leaf}</text>
      </svg>
    </figure>
  );
}

/** 24 hours on the chain: seals every 10 minutes, the daily dataset and reward root, your claim. */
export function DayTimeline({ labels }: { labels: { seal: string; dataset: string; publish: string; claim: string } }) {
  const ticks = Array.from({ length: 48 }, (_, i) => i);
  return (
    <figure className="guide-day">
      <div className="guide-day__track">
        <div className="guide-day__ticks" aria-hidden="true">
          {ticks.map((i) => <i key={i} className="guide-anim" style={{ ["--i" as string]: i }} />)}
        </div>
        <span className="guide-day__mark guide-day__mark--dataset" style={{ left: "0%" }} />
        <span className="guide-day__mark guide-day__mark--publish" style={{ left: "6%" }} />
        <span className="guide-day__mark guide-day__mark--claim" style={{ left: "62%" }} />
      </div>
      <div className="guide-day__hours" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
      <ul className="guide-day__legend">
        <li><i className="guide-day__key guide-day__key--seal" />{labels.seal}</li>
        <li><i className="guide-day__key guide-day__key--dataset" />{labels.dataset}</li>
        <li><i className="guide-day__key guide-day__key--publish" />{labels.publish}</li>
        <li><i className="guide-day__key guide-day__key--claim" />{labels.claim}</li>
      </ul>
    </figure>
  );
}

/** A screenshot of the app in a quiet browser frame, with a caption. */
export function Screenshot({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="guide-shot">
      <div className="guide-shot__frame">
        <div className="guide-shot__bar" aria-hidden="true"><i /><i /><i /></div>
        {/* Static screenshots in public/guide; 1440 × 900, lazy-loaded. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={1440} height={900} loading="lazy" decoding="async" />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
