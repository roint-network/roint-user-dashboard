// The visitor's country, guessed in the browser from its time zone (then from the region in its
// language settings, like "th-TH"). Nothing is sent anywhere and no IP lookup is made; a wrong
// guess only changes which use case is shown first.

const ZONES: Record<string, string[]> = {
  NP: ["Asia/Kathmandu", "Asia/Katmandu"],
  IN: ["Asia/Kolkata", "Asia/Calcutta"],
  BD: ["Asia/Dhaka"],
  PK: ["Asia/Karachi"],
  LK: ["Asia/Colombo"],
  ID: ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "Asia/Pontianak"],
  VN: ["Asia/Ho_Chi_Minh", "Asia/Saigon"],
  TH: ["Asia/Bangkok"],
  PH: ["Asia/Manila"],
  MY: ["Asia/Kuala_Lumpur", "Asia/Kuching"],
  SG: ["Asia/Singapore"],
  CN: ["Asia/Shanghai", "Asia/Chongqing", "Asia/Harbin", "Asia/Urumqi"],
  KR: ["Asia/Seoul"],
  JP: ["Asia/Tokyo"],
  KE: ["Africa/Nairobi"],
  NG: ["Africa/Lagos"],
  GH: ["Africa/Accra"],
  ET: ["Africa/Addis_Ababa"],
  ZA: ["Africa/Johannesburg"],
  MA: ["Africa/Casablanca"],
  EG: ["Africa/Cairo"],
  SA: ["Asia/Riyadh"],
  AE: ["Asia/Dubai"],
  TR: ["Europe/Istanbul", "Asia/Istanbul"],
  NL: ["Europe/Amsterdam"],
  DE: ["Europe/Berlin", "Europe/Busingen"],
  FR: ["Europe/Paris"],
  IT: ["Europe/Rome"],
  GB: ["Europe/London"],
  ES: ["Europe/Madrid", "Atlantic/Canary", "Africa/Ceuta"],
  PT: ["Europe/Lisbon", "Atlantic/Madeira", "Atlantic/Azores"],
  CA: ["America/Toronto", "America/Montreal", "America/Vancouver", "America/Edmonton", "America/Winnipeg", "America/Regina", "America/Halifax", "America/St_Johns", "America/Moncton", "America/Whitehorse", "America/Yellowknife", "America/Iqaluit"],
  MX: ["America/Mexico_City", "America/Monterrey", "America/Cancun", "America/Merida", "America/Tijuana", "America/Hermosillo", "America/Chihuahua", "America/Mazatlan", "America/Matamoros", "America/Bahia_Banderas"],
  CO: ["America/Bogota"],
  BR: ["America/Sao_Paulo", "America/Bahia", "America/Fortaleza", "America/Recife", "America/Belem", "America/Manaus", "America/Cuiaba", "America/Campo_Grande", "America/Porto_Velho", "America/Maceio", "America/Noronha"],
};
const BY_ZONE = new Map(Object.entries(ZONES).flatMap(([code, zones]) => zones.map((zone) => [zone, code] as const)));
// Zone families that belong to one country.
const PREFIXES: [string, string][] = [["Australia/", "AU"], ["America/Argentina/", "AR"], ["America/Indiana/", "US"], ["America/Kentucky/", "US"], ["America/North_Dakota/", "US"]];
const US = new Set(["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Phoenix", "America/Anchorage", "America/Detroit", "America/Boise", "Pacific/Honolulu"]);

/** The country for an IANA time zone, or null when it isn't one we know. */
export function countryForZone(zone: string): string | null {
  if (BY_ZONE.has(zone)) return BY_ZONE.get(zone)!;
  if (US.has(zone)) return "US";
  if (zone === "America/Buenos_Aires") return "AR";
  return PREFIXES.find(([prefix]) => zone.startsWith(prefix))?.[1] ?? null;
}

/** The visitor's country code (client only), or null when there is no good guess. */
export function visitorCountry(): string | null {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const byZone = zone ? countryForZone(zone) : null;
    if (byZone) return byZone;
  } catch {
    // No Intl time zone: try the language settings.
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const region = tag.split("-")[1];
    if (region && /^[A-Za-z]{2}$/.test(region)) return region.toUpperCase();
  }
  return null;
}
