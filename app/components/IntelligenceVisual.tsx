// Decorative diagram for ROInt Intelligence: sensor nodes around the open model, sending signed
// readings in; the model's fingerprint goes to Peaq. It illustrates the method only, not live
// nodes. The sensors are the ones nodes use today (MQ-135 and MQ-3).
import { MarkGlyph } from "./Logo";

const CX = 280;
const CY = 250;
const ORBIT = 178;
const NODES = [-150, -90, -30, 30, 90, 150].map((degrees, index) => {
  const angle = (degrees * Math.PI) / 180;
  return { x: CX + ORBIT * Math.cos(angle), y: CY + ORBIT * Math.sin(angle), label: index % 2 ? "MQ-3" : "MQ-135" };
});

export type IntelligenceVisualLabels = { label: string; readings: string; model: string; proof: string };

export default function IntelligenceVisual({ labels }: { labels: IntelligenceVisualLabels }) {
  return (
    <svg className="intel-visual" viewBox="0 0 560 500" role="img" aria-label={labels.label}>
      <defs>
        <linearGradient id="intel-line" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2EF2C1" />
          <stop offset="1" stopColor="#8B7CFF" />
        </linearGradient>
        <radialGradient id="intel-core" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#8B7CFF" stopOpacity=".55" />
          <stop offset=".55" stopColor="#2EF2C1" stopOpacity=".12" />
          <stop offset="1" stopColor="#2EF2C1" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={CX} cy={CY} r={ORBIT} fill="none" stroke="rgba(242,245,249,.1)" strokeDasharray="2 8" />
      <circle cx={CX} cy={CY} r="112" fill="none" stroke="rgba(242,245,249,.07)" />
      <circle cx={CX} cy={CY} r="150" fill="url(#intel-core)" />

      {NODES.map((node, index) => (
        <path key={index} d={`M${node.x} ${node.y} L${CX} ${CY}`} stroke="url(#intel-line)" strokeWidth="1.5" strokeOpacity=".75" className="flow__dash" style={{ animationDelay: `${index * -0.27}s` }} />
      ))}

      <circle cx={CX} cy={CY} r="58" fill="none" stroke="#8B7CFF" strokeOpacity=".6" className="flow__ring" />
      <circle cx={CX} cy={CY} r="58" fill="none" stroke="#2EF2C1" strokeOpacity=".5" className="flow__ring flow__ring--2" />
      <circle cx={CX} cy={CY} r="58" fill="#0E121A" stroke="url(#intel-line)" strokeWidth="2" />
      <g transform={`translate(${CX - 34} ${CY - 36}) scale(1.05)`}>
        <MarkGlyph gradientId="intel-line" />
      </g>

      {NODES.map((node, index) => (
        <g key={index} transform={`translate(${node.x} ${node.y})`}>
          <rect x="-36" y="-17" width="72" height="34" rx="10" fill="#0E121A" stroke="rgba(242,245,249,.18)" />
          <circle cx="-22" cy="0" r="4" fill={index % 2 ? "#8B7CFF" : "#2EF2C1"} className="flow__blink" style={{ animationDelay: `${index * 0.4}s` }} />
          <text x="-12" y="4.5" fill="#F2F5F9" fontSize="12" fontWeight="600" fontFamily="var(--font-geist-mono), monospace">{node.label}</text>
        </g>
      ))}

      <text x="28" y="40" fill="#5CF4D2" fontSize="12" fontWeight="600" letterSpacing="1.2" fontFamily="var(--font-geist-mono), monospace">{labels.readings.toUpperCase()}</text>
      <text x={CX} y={CY + 92} fill="#F2F5F9" fontSize="14" fontWeight="650" textAnchor="middle">{labels.model}</text>
      <path d={`M${CX + 42} ${CY + 40} Q ${CX + 120} ${CY + 150} ${CX + 170} ${CY + 202}`} fill="none" stroke="#8B7CFF" strokeWidth="1.5" strokeOpacity=".8" className="flow__dash" />
      <g transform={`translate(${CX + 98} ${CY + 202})`}>
        <rect width="168" height="38" rx="12" fill="#0E121A" stroke="#8B7CFF" strokeOpacity=".6" />
        {[0, 1, 2].map((index) => (
          <rect key={index} x={12 + index * 13} y="13" width="10" height="12" rx="2.5" fill="#8B7CFF" fillOpacity={0.45 + index * 0.25} />
        ))}
        <text x="58" y="23.5" fill="#F2F5F9" fontSize="12" fontWeight="600">{labels.proof}</text>
      </g>
    </svg>
  );
}
