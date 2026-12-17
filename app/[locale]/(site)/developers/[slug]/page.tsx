import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DocsArticle } from "@/app/components/docs/DocsArticle";
import { devDocInLanguage, docsMetadata } from "@/app/i18n/docs";
import { DEV_DOCS, devDocHref } from "@/app/lib/dev-docs";
import { JsonLd } from "@/app/components/JsonLd";
import { DATA_LICENCE } from "@/app/lib/datasets";
import { SITE_URL } from "@/app/lib/site-metadata";

type Props = PageProps<"/[locale]/developers/[slug]">;

const articles = DEV_DOCS.filter((doc) => doc.section !== "guides");

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const english = articles.find((item) => item.slug === slug);
  if (!english) return {};
  const { doc, translated } = await devDocInLanguage(english, devDocHref(english));
  return docsMetadata({ title: `${doc.title} | ROInt developer docs`, description: doc.description, path: devDocHref(doc), translated });
}

export default function DevDocPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="dx-loading" role="status">Loading…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const english = articles.find((item) => item.slug === slug);
  if (!english) notFound();
  const { doc, html, headings, source } = await devDocInLanguage(english, devDocHref(english));
  return (
    <>
      {doc.slug === "datasets" && <JsonLd data={DATASET_SCHEMA} />}
      <DocsArticle href={devDocHref(doc)} title={doc.title} description={doc.description} html={html} headings={headings} markdown={doc.body} source={source} />
    </>
  );
}

/** Lets Google Dataset Search (and other research indexes) find the daily open datasets. */
const DATASET_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Dataset",
  name: "ROInt open electronic-nose sensor readings (daily datasets)",
  alternateName: "ROInt.network daily datasets",
  description:
    "Raw readings from community-built low-cost electronic noses (ESP32 boards with MQ-series metal-oxide gas sensors such as MQ-135 and MQ-3), one file per UTC day in CSV and Parquet. Every reading is signed on the device, and each day's SHA-256 is committed on the Peaq blockchain. Columns: timestamp, node ID, sensor, ADC value and pin voltage, quality flag, upload hash, simulated flag, city, and country. Simulated test nodes are marked, so research can use real nodes only.",
  url: `${SITE_URL}/developers/datasets`,
  sameAs: `${SITE_URL}/v1/datasets`,
  keywords: ["machine olfaction", "electronic nose", "e-nose", "gas sensor", "MQ-135", "metal-oxide sensor", "odour", "air quality", "open data", "IoT"],
  license: DATA_LICENCE.url,
  isAccessibleForFree: true,
  creator: { "@type": "Organization", name: "ROInt.network contributors", url: SITE_URL },
  publisher: { "@type": "Organization", name: "ROInt", url: SITE_URL },
  temporalCoverage: "2026-10-30/..",
  spatialCoverage: { "@type": "Place", name: "Worldwide (node locations at city level)" },
  measurementTechnique: "Low-cost metal-oxide gas sensors on ESP32 nodes, sampled by ADC and signed on-device (ECDSA P-256)",
  variableMeasured: ["timestamp_utc", "node_id", "sensor", "gpio", "adc_raw", "adc_pin_mv", "quality", "upload_hash", "simulated", "city", "country_code"],
  distribution: [
    { "@type": "DataDownload", name: "Index of daily datasets (JSON)", encodingFormat: "application/json", contentUrl: `${SITE_URL}/v1/datasets` },
    { "@type": "DataDownload", name: "One day as CSV: /v1/datasets/{YYYY-MM-DD}", encodingFormat: "text/csv", contentUrl: `${SITE_URL}/v1/datasets/2026-10-31` },
    { "@type": "DataDownload", name: "One day as Parquet: /v1/datasets/{YYYY-MM-DD}?format=parquet", encodingFormat: "application/vnd.apache.parquet", contentUrl: `${SITE_URL}/v1/datasets/2026-10-31?format=parquet` },
  ],
};
