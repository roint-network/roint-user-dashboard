// Board and sensor picker cards for the join flow: a drawing of the real part, its name, one line of
// detail, and an unmistakable selected state: a tick, "Selected", a strong border and tint.
import type { ReactNode } from "react";

export function HardwareOption({ kind, checked, onSelect, art, title, detail, badge }: {
  kind: "radio" | "checkbox";
  checked: boolean;
  onSelect: () => void;
  art: ReactNode;
  title: string;
  detail: string;
  badge?: string;
}) {
  return (
    <button type="button" role={kind} aria-checked={checked} className="hw-option" data-kind={kind} onClick={onSelect}>
      <span className="hw-option__mark" aria-hidden="true">{checked ? "✓ Selected" : ""}</span>
      <span className="hw-option__art" aria-hidden="true">{art}</span>
      <span className="hw-option__body">
        <span className="hw-option__title">{title}{badge && <em>{badge}</em>}</span>
        <span className="hw-option__detail">{detail}</span>
      </span>
    </button>
  );
}

/** A dev board seen from above: classic DevKit (one USB) or S3 DevKitC (two USB, "S3" on the shield). */
export function BoardArt({ variant }: { variant: "esp32" | "esp32-s3" }) {
  const s3 = variant === "esp32-s3";
  return (
    <svg viewBox="0 0 120 150" width="96" height="120">
      <rect x="22" y="6" width="76" height="138" rx="7" fill="#151A22" />
      <rect x="32" y="14" width="56" height="44" rx="3" fill="#B9BEC6" stroke="#8E949E" />
      <path d="M38 21h8v5h-5v5h11V21h5v10h5V21h5v10" fill="none" stroke="#8E949E" strokeWidth="1.6" />
      <text x="60" y="51" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#3F4652" fontFamily="ui-monospace, monospace">{s3 ? "ESP32-S3" : "ESP32"}</text>
      {Array.from({ length: 12 }, (_, i) => <circle key={`l${i}`} cx="29" cy={66 + i * 6.2} r="1.8" fill="#D4A82A" />)}
      {Array.from({ length: 12 }, (_, i) => <circle key={`r${i}`} cx="91" cy={66 + i * 6.2} r="1.8" fill="#D4A82A" />)}
      <rect x="42" y="98" width="9" height="6" rx="1.5" fill="#2A3445" /><rect x="69" y="98" width="9" height="6" rx="1.5" fill="#2A3445" />
      {s3 && <circle cx="60" cy="104" r="3" fill="#8B7CFF" />}
      {s3 ? (
        <>
          <rect x="34" y="134" width="20" height="13" rx="3" fill="#C9CED6" stroke="#8E949E" />
          <rect x="66" y="134" width="20" height="13" rx="3" fill="#C9CED6" stroke="#8E949E" />
        </>
      ) : (
        <rect x="49" y="134" width="22" height="13" rx="3" fill="#C9CED6" stroke="#8E949E" />
      )}
    </svg>
  );
}

/** An MQ sensor module: blue board, the mesh-covered sensor can, and its four header pins. */
export function SensorArt({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 120 150" width="96" height="120">
      <rect x="18" y="20" width="84" height="104" rx="8" fill="#1D3F8F" />
      <circle cx="60" cy="66" r="31" fill="#C7A253" />
      <circle cx="60" cy="66" r="26" fill="#C9CED6" stroke="#8E949E" />
      <circle cx="60" cy="66" r="19" fill="#D9DCE1" />
      {Array.from({ length: 5 }, (_, row) => Array.from({ length: 5 }, (_, col) => (
        <circle key={`${row}-${col}`} cx={50 + col * 5} cy={56 + row * 5} r="1.2" fill="#8E949E" />
      )))}
      <rect x="84" y="28" width="12" height="12" rx="2" fill="#2563EB" />
      <text x="60" y="114" textAnchor="middle" fontSize="10" fontWeight="700" fill="#F2F5F9" fontFamily="ui-monospace, monospace">{label}</text>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={36 + i * 14} y="124" width="6" height="20" rx="1.5" fill="#D4A82A" />)}
    </svg>
  );
}
