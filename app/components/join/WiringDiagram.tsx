import type { BoardChoice } from "@/app/lib/node-serial";

export type WiredSensor = { sensor: "MQ-135" | "MQ-3"; pin: number };

const BOARD_NAMES: Record<BoardChoice, string> = { esp32: "Classic ESP32", "esp32-s3": "ESP32-S3" };

/** Schematic ground symbol whose top touches (x, y). */
function Ground({ x, y }: { x: number; y: number }) {
  return (
    <g className="wiring__ground">
      <path d={`M${x} ${y} V ${y + 10} M${x - 10} ${y + 10} H ${x + 10} M${x - 6} ${y + 15} H ${x + 6} M${x - 2} ${y + 20} H ${x + 2}`} />
    </g>
  );
}

/** "+5 V" net label: everything carrying it connects to the supply's + terminal. */
function Plus5({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y} V ${y - 12} M${x - 7} ${y - 12} H ${x + 7}`} className="wiring__wire wiring__wire--power" />
      <text x={x} y={y - 18} textAnchor="middle" className="wiring__net">+5 V</text>
    </g>
  );
}

/**
 * Wiring for the chosen board and sensors, generated from the selection.
 * Uses net symbols (⏚ ground, +5 V) instead of long wires so no line ever crosses another.
 */
export function WiringDiagram({ board, sensors }: { board: BoardChoice; sensors: WiredSensor[] }) {
  const rowH = 160;
  const top0 = 70;
  const height = top0 + sensors.length * rowH + 20;
  const boardTop = top0;
  const boardH = sensors.length * rowH - 40;

  return (
    <div className="wiring">
      <svg
        viewBox={`0 0 880 ${height}`}
        role="img"
        aria-label={`Wiring for ${sensors.map((item) => `${item.sensor} on GPIO ${item.pin}`).join(" and ")} on a ${BOARD_NAMES[board]}`}
      >
        <text x="20" y="30" className="wiring__title">{BOARD_NAMES[board]} · {sensors.map((item) => item.sensor).join(" + ")}</text>

        {/* ESP32 */}
        <rect x="520" y={boardTop} width="170" height={boardH} rx="14" className="wiring__box wiring__box--board" />
        <text x="605" y={boardTop + 28} textAnchor="middle" className="wiring__label">{BOARD_NAMES[board]}</text>
        <text x="605" y={boardTop + 46} textAnchor="middle" className="wiring__small">powered by USB</text>
        <rect x="570" y={boardTop + boardH - 34} width="70" height="24" rx="6" className="wiring__pin" />
        <text x="605" y={boardTop + boardH - 17} textAnchor="middle" className="wiring__pintext">GND</text>
        <path d={`M605 ${boardTop + boardH - 10} V ${boardTop + boardH + 4}`} className="wiring__wire wiring__wire--ground" />
        <Ground x={605} y={boardTop + boardH + 4} />

        {/* 5 V supply with its two terminals */}
        <rect x="730" y={boardTop} width="130" height="96" rx="12" className="wiring__box wiring__box--power" />
        <text x="795" y={boardTop + 26} textAnchor="middle" className="wiring__label">5 V supply</text>
        <text x="795" y={boardTop + 46} textAnchor="middle" className="wiring__small">sensor heaters</text>
        <text x="765" y={boardTop + 78} textAnchor="middle" className="wiring__pintext">+</text>
        <text x="825" y={boardTop + 78} textAnchor="middle" className="wiring__pintext">−</text>
        <path d={`M765 ${boardTop + 96} V ${boardTop + 112}`} className="wiring__wire wiring__wire--power" />
        <text x="765" y={boardTop + 128} textAnchor="middle" className="wiring__net">+5 V</text>
        <path d={`M825 ${boardTop + 96} V ${boardTop + 108}`} className="wiring__wire wiring__wire--ground" />
        <Ground x={825} y={boardTop + 108} />

        {sensors.map((item, index) => {
          const top = top0 + index * rowH;
          const vccY = top + 48;
          const aoutY = top + 72;
          const gndY = top + 96;
          const nodeX = 420;
          return (
            <g key={item.pin}>
              <rect x="20" y={top} width="150" height="112" rx="12" className="wiring__box" />
              <text x="95" y={top + 26} textAnchor="middle" className="wiring__label">{item.sensor}</text>
              <text x="160" y={vccY + 4} textAnchor="end" className="wiring__small">VCC</text>
              <text x="160" y={aoutY + 4} textAnchor="end" className="wiring__small">AOUT</text>
              <text x="160" y={gndY + 4} textAnchor="end" className="wiring__small">GND</text>

              {/* VCC → +5 V */}
              <path d={`M170 ${vccY} H 200`} className="wiring__wire wiring__wire--power" />
              <Plus5 x={200} y={vccY} />

              {/* GND → ground */}
              <path d={`M170 ${gndY} H 215 V ${gndY + 4}`} className="wiring__wire wiring__wire--ground" />
              <Ground x={215} y={gndY + 4} />

              {/* AOUT → R1 → divider node → GPIO */}
              <path d={`M170 ${aoutY} H 250`} className="wiring__wire wiring__wire--signal" />
              <rect x="250" y={aoutY - 12} width="96" height="24" rx="6" className="wiring__resistor" />
              <text x="298" y={aoutY + 4} textAnchor="middle" className="wiring__pintext">R1 12 kΩ</text>
              <path d={`M346 ${aoutY} H 570`} className="wiring__wire wiring__wire--signal" />
              <circle cx={nodeX} cy={aoutY} r="4" className="wiring__dot" />
              <rect x="570" y={aoutY - 12} width="70" height="24" rx="6" className="wiring__pin wiring__pin--signal" />
              <text x="605" y={aoutY + 5} textAnchor="middle" className="wiring__pintext">GPIO {item.pin}</text>

              {/* divider node → R2 → ground */}
              <path d={`M${nodeX} ${aoutY} V ${aoutY + 14}`} className="wiring__wire wiring__wire--signal" />
              <rect x={nodeX - 48} y={aoutY + 14} width="96" height="24" rx="6" className="wiring__resistor" />
              <text x={nodeX} y={aoutY + 30} textAnchor="middle" className="wiring__pintext">R2 20 kΩ</text>
              <path d={`M${nodeX} ${aoutY + 38} V ${aoutY + 46}`} className="wiring__wire wiring__wire--ground" />
              <Ground x={nodeX} y={aoutY + 46} />
            </g>
          );
        })}
      </svg>
      <p className="wiring__legend">
        <span><b className="wiring__swatch wiring__swatch--ground" /> Every ⏚ is joined together (common ground)</span>
        <span><b className="wiring__swatch wiring__swatch--power" /> Every +5 V goes to the supply&apos;s +</span>
        <span><b className="wiring__swatch wiring__swatch--signal" /> Signal to the ESP32</span>
      </p>

      <table className="wiring__table">
        <thead>
          <tr><th>From</th><th>To</th><th>Why</th></tr>
        </thead>
        <tbody>
          {sensors.map((item) => (
            <tr key={`vcc-${item.pin}`}><td>{item.sensor} VCC</td><td>5 V supply +</td><td>Heater power. Don&apos;t power the heater from the ESP32.</td></tr>
          ))}
          {sensors.map((item) => (
            <tr key={`aout-${item.pin}`}>
              <td>{item.sensor} AOUT</td>
              <td>12 kΩ → <strong>GPIO {item.pin}</strong>, plus 20 kΩ from GPIO {item.pin} to GND</td>
              <td>Divides 5 V down to about 3.1 V, inside the ESP32&apos;s limit.</td>
            </tr>
          ))}
          <tr><td>All sensor GND</td><td>ESP32 GND and supply −</td><td>Readings are meaningless without a common ground.</td></tr>
          <tr><td>Sensor DOUT</td><td>Not connected</td><td>Only the analog output is used.</td></tr>
        </tbody>
      </table>
    </div>
  );
}
