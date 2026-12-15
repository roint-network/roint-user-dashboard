const UNITS_PER_TOKEN = BigInt(10) ** BigInt(18);

/** Formats an 18-decimal base-unit amount (AGUNG, tROINT) with up to four decimals, rounding down. */
export function formatUnits18(value: bigint): string {
  const whole = value / UNITS_PER_TOKEN;
  const fraction = (value % UNITS_PER_TOKEN)
    .toString()
    .padStart(18, "0")
    .slice(0, 4)
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
