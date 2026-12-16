import { docsPages } from "@/app/[locale]/(site)/docs/docs-content";
import { DEV_DOCS, devDocHref } from "@/app/lib/dev-docs";
import { SITE_URL } from "@/app/lib/site-metadata";

// llms.txt (https://llmstxt.org): a plain map of the site for AI assistants and research tools,
// built from the same lists as the docs navigation, so it never lists a page that doesn't exist.

const link = (title: string, path: string, note?: string) => `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;

export function GET() {
  const body = [
    "# ROInt.network",
    "",
    "> ROInt (Real-time Olfactory Intelligence Network) is an open research network for machine olfaction: community-built low-cost electronic noses (ESP32 boards with MQ-series gas sensors) sign every reading on the device, daily open datasets (CC BY 4.0) are committed on the Peaq blockchain, and open AI modules learn to recognise smells. Public beta on the Peaq Agung testnet.",
    "",
    "Data from simulated test nodes is always marked as simulated. The free Open API is at /v1 (OpenAPI 3.1 spec at /v1/openapi.json).",
    "",
    "## Research",
    link("Research proposal", "/whitepaper", "the open question, what is built, what is unproven, and how it will be tested"),
    link("ROInt Intelligence", "/intelligence", "open AI research in machine olfaction: modules, smell library, evaluation"),
    link("How ROInt works", "/guide", "the complete guide: nodes, valid data, samples, rewards, and what goes on-chain"),
    link("Use cases", "/use-cases", "where low-cost electronic noses can help, country by country"),
    "",
    "## Docs",
    ...docsPages.map((page) => link(page.title, `/docs/${page.slug}`, page.description)),
    "",
    "## Open API and data",
    link("Developer docs", "/developers", "the free ROInt Open API, SDKs, and guides"),
    link("API reference", "/developers/reference", "every endpoint, generated from the OpenAPI 3.1 spec"),
    ...DEV_DOCS.map((doc) => link(doc.title, devDocHref(doc), doc.description)),
    link("OpenAPI spec", "/v1/openapi.json"),
    link("Daily datasets index", "/v1/datasets", "one CSV and Parquet file per UTC day, with on-chain hashes"),
    "- [Python SDK on PyPI](https://pypi.org/project/roint/): `pip install roint`",
    "- [TypeScript SDK on npm](https://www.npmjs.com/package/@roint/sdk): `npm install @roint/sdk`",
    "",
    "## Project",
    link("About", "/about"),
    link("FAQ", "/faq"),
    link("Testnet", "/testnet", "network details, contracts, and the road to mainnet"),
    link("Explorer", "/explorer", "live nodes, uploads, and on-chain commitments"),
    link("Blog", "/blog"),
    link("Contact", "/contact", "hello@roint.network"),
    "- [Source code](https://github.com/roint-network): Apache-2.0 code, CC BY 4.0 docs and data",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
