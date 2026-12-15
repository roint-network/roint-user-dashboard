import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LOCALES, localizePath, stripLocale } from "../app/i18n/config.ts";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
const load = (code: string) => JSON.parse(readFileSync(new URL(`../app/i18n/messages/${code}.json`, import.meta.url), "utf8")) as Json;
const en = load("en");
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(",");
/** Values that are code, not copy (phase status, module letters, done flags): they must stay as in English. */
const CODE_KEYS = new Set(["status", "letter", "done"]);
const isCode = (key: string, value: Json) => CODE_KEYS.has(key) && (typeof value === "boolean" || (typeof value === "string" && /^([a-z]{2,8}|[A-Z])$/.test(value)));

/** Problems that would break a page or mislead a reader; missing strings are only counted (English fills them). */
function compare(base: Json, other: Json, path: string, issues: string[], counts: { total: number; missing: number }) {
  if (typeof base === "string") {
    counts.total += 1;
    if (other === undefined) return void (counts.missing += 1);
    if (typeof other !== "string") return void issues.push(`${path}: expected text`);
    if (placeholders(base) !== placeholders(other)) issues.push(`${path}: placeholders {${placeholders(base)}} became {${placeholders(other)}}`);
    return;
  }
  if (Array.isArray(base)) {
    if (other === undefined) return base.forEach((item, i) => compare(item, undefined as unknown as Json, `${path}[${i}]`, issues, counts));
    if (!Array.isArray(other) || other.length !== base.length) return void issues.push(`${path}: needs ${base.length} items`);
    return base.forEach((item, i) => compare(item, other[i]!, `${path}[${i}]`, issues, counts));
  }
  if (base && typeof base === "object") {
    const object = (other ?? {}) as Record<string, Json>;
    if (other !== undefined && (typeof other !== "object" || Array.isArray(other))) return void issues.push(`${path}: expected an object`);
    for (const key of Object.keys(object)) if (!(key in base)) issues.push(`${path}.${key}: not in English (typo or removed key)`);
    for (const [key, value] of Object.entries(base)) {
      if (isCode(key, value)) {
        if (object[key] !== undefined && object[key] !== value) issues.push(`${path}.${key}: is code and must stay "${String(value)}"`);
      } else compare(value, object[key] as Json, `${path}.${key}`, issues, counts);
    }
  }
}

for (const locale of LOCALES.filter((item) => item.code !== "en")) {
  test(`messages/${locale.code}.json matches the English structure`, () => {
    const issues: string[] = [];
    const counts = { total: 0, missing: 0 };
    compare(en, load(locale.code), locale.code, issues, counts);
    assert.deepEqual(issues, []);
    console.log(`${locale.code}: ${counts.total - counts.missing}/${counts.total} strings translated`);
  });
}

test("locale paths: English unprefixed, others prefixed, app and API untouched", () => {
  assert.equal(localizePath("/explorer", "en"), "/explorer");
  assert.equal(localizePath("/explorer", "fr"), "/fr/explorer");
  assert.equal(localizePath("/", "ja"), "/ja");
  assert.equal(localizePath("/fr/intelligence", "tr"), "/tr/intelligence");
  assert.equal(localizePath("/docs/quickstart#wiring", "ko"), "/ko/docs/quickstart#wiring");
  assert.equal(localizePath("/app/add", "pt"), "/app/add");
  assert.equal(localizePath("/v1/models", "pt"), "/v1/models");
  assert.equal(localizePath("/brand/roint-logo.svg", "fr"), "/brand/roint-logo.svg");
  assert.equal(localizePath("https://github.com", "fr"), "https://github.com");
  assert.equal(stripLocale("/zh/blog/x"), "/blog/x");
  assert.equal(stripLocale("/zh"), "/");
  assert.equal(stripLocale("/explorer"), "/explorer");
});

test("browser language picks a supported locale, English when it comes first or nothing matches", async () => {
  const { preferredLocale } = await import("../app/i18n/config.ts");
  assert.equal(preferredLocale("ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7"), "ko");
  assert.equal(preferredLocale("en-GB,ko;q=0.5"), "en");
  assert.equal(preferredLocale("de-DE,de;q=0.9"), null);
  assert.equal(preferredLocale("de-DE,ja;q=0.6,en;q=0.5"), "ja");
  assert.equal(preferredLocale("zh-TW"), "zh");
  assert.equal(preferredLocale("pt-PT,pt;q=0.9"), "pt");
  assert.equal(preferredLocale("en;q=0.4,fr;q=0.8"), "fr");
  assert.equal(preferredLocale(""), null);
  assert.equal(preferredLocale("*"), null);
});

test("visitor country: time zones map to the use-case countries", async () => {
  const { countryForZone } = await import("../app/lib/visitor-country.ts");
  const { USE_CASES } = await import("../app/lib/use-cases.ts");
  assert.equal(countryForZone("Asia/Kathmandu"), "NP");
  assert.equal(countryForZone("Asia/Bangkok"), "TH");
  assert.equal(countryForZone("America/Los_Angeles"), "US");
  assert.equal(countryForZone("America/Argentina/Cordoba"), "AR");
  assert.equal(countryForZone("Australia/Sydney"), "AU");
  assert.equal(countryForZone("Antarctica/Troll"), null);
  // Every use-case country can be reached from at least one zone.
  const zones = ["Asia/Kathmandu", "Asia/Kolkata", "Asia/Dhaka", "Asia/Karachi", "Asia/Colombo", "Asia/Jakarta", "Asia/Ho_Chi_Minh", "Asia/Bangkok", "Asia/Manila", "Asia/Kuala_Lumpur", "Asia/Singapore", "Asia/Shanghai", "Asia/Seoul", "Asia/Tokyo", "Africa/Nairobi", "Africa/Lagos", "Africa/Accra", "Africa/Addis_Ababa", "Africa/Johannesburg", "Africa/Casablanca", "Africa/Cairo", "Asia/Riyadh", "Asia/Dubai", "Europe/Istanbul", "Europe/Amsterdam", "Europe/Berlin", "Europe/Paris", "Europe/Rome", "Europe/London", "Europe/Madrid", "Europe/Lisbon", "America/Toronto", "America/Mexico_City", "America/Bogota", "America/Sao_Paulo", "America/New_York", "Australia/Sydney", "America/Argentina/Buenos_Aires"];
  const reached = new Set(zones.map(countryForZone));
  assert.deepEqual(USE_CASES.map((item) => item.code).filter((code) => !reached.has(code)), []);
});
