# Translating ROInt.network

The public site is available in English, Español, Français, Português (Brasil), Türkçe, 简体中文,
日本語, 한국어, and ไทย.
Translations were made with AI assistance and are reviewed by the community. If you read one of
these languages, your review is the most useful contribution you can make. New languages are
welcome too.

## How it works

- **One file per language** in [`app/i18n/messages`](app/i18n/messages). `en.json` is the source:
  every other file has the same keys, in the same order.
- **Missing strings fall back to English.** A partial translation is fine to submit: the page
  never breaks, and the untranslated strings show in English until someone translates them.
- **Addresses:** English has no prefix (`/explorer`); other languages use theirs (`/fr/explorer`).
  The language menu remembers a visitor's choice. Browser language is only ever offered as a
  suggestion, never forced.
- **What's translated:** menus, footer, buttons, the main pages (`TRANSLATED_PATHS` in
  [`app/i18n/config.ts`](app/i18n/config.ts)), the docs' own words (tabs, "On this page"…), and
  the docs pages listed in [`app/i18n/docs/translated.ts`](app/i18n/docs/translated.ts). Other
  docs pages, blog posts, the explorer's data, and the contributor app are in English for now;
  translated menus surround them with a short notice, and search engines are pointed at the
  English page.

## Docs pages

Docs translations live in [`app/i18n/docs/<code>.ts`](app/i18n/docs), one file per language, laid
over the English pages ([`docs-content.ts`](app/[locale]/(site)/docs/docs-content.ts) and
[`dev-docs.ts`](app/lib/dev-docs.ts)). Only text goes there: code, links, and images come from
English, and anything left out shows in English.

- **/docs pages:** the title, description, and each section by its English `id`. Lists
  (`paragraphs`, `bullets`, `steps`, `links` labels) need exactly as many items as English, or the
  English list is shown.
- **/developers articles:** the whole Markdown `body`. Keep every code block exactly as in
  English and every link target the same, and end each `##` heading with its English anchor, so
  links into the page still land: `## Llama a la API {#1-call-the-api}`. Callouts can use the
  translated label from `docs.callouts` in the messages (`> **Nota:** …`).
- **Publishing a page:** when a page is translated in every language, add its path to
  `TRANSLATED_DOC_PATHS`. That makes the translated pages indexable, with hreflang links between
  the languages. `npm test` checks all of the above (`tests/docs-i18n.test.ts`).
- Names of buttons in the contributor app (`Launch app → Add node`) stay in English, because the
  app is in English.

## Review or improve a translation

1. Open `app/i18n/messages/<code>.json` (for example `fr.json`) next to `en.json`.
2. Fix wording so it reads naturally to a native speaker. Prefer clear, everyday words over
   literal translation.
3. Run `npm test`. It checks every file against English (see the rules below) and prints how many
   strings each language has.
4. Open a pull request. Say which pages you checked in the browser (`npm run dev`, then
   `http://localhost:3000/<code>` and `/<code>/ai`).

## Rules the test enforces

- **Same structure as English:** no extra keys (a typo or a removed key), and lists have the same
  number of items.
- **Placeholders stay the same:** `{count}`, `{language}`, `{total}`… may move within the
  sentence but must keep their names.
- **Code values stay in English:** `status` values (`now`, `done`, `next`, `planned`, `later`),
  module `letter`s, and `done: true` are read by the code, not shown.

## Style

- Keep product and technical names as they are: ROInt, ROInt Node (you may translate "Node"),
  Peaq, Peaq Agung, tROINT, AGUNG, ESP32, MQ-135, MQ-3, BME280, API, SDK, Merkle, CSV, Parquet,
  CC BY 4.0, and module IDs like `air-anomaly`.
- Be honest and plain, like the English: don't add claims, and keep caveats ("raw and
  uncalibrated", "test rewards", "not a safety instrument").
- Use the local number and date conventions; the site formats numbers itself.

## Add a language

1. Add it to `LOCALES` in `app/i18n/config.ts` (code, native name, English name, `hreflang`,
   `dir`: `"rtl"` for Arabic, Hebrew, Persian, Urdu).
2. Add `app/i18n/messages/<code>.json` (start by copying `en.json`) and register it in
   `app/i18n/messages.ts`. Add `app/i18n/docs/<code>.ts` (it can start empty:
   `{ docs: {}, dev: {} }`) and register it in `app/i18n/docs/index.ts`.
3. Add the "available in …" line for it in `app/components/LanguageNotices.tsx`.
4. For scripts Geist doesn't cover, add a font stack in the "Languages" block of `app/globals.css`.
5. Run `npm test`, check the pages, and open a pull request.
