import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { DocsArticle } from "@/app/components/docs/DocsArticle";
import { HashRedirect } from "@/app/components/docs/HashRedirect";
import { DEV_DOCS, devDocHref } from "@/app/lib/dev-docs";

export const metadata: Metadata = {
  title: "Guides | ROInt developer docs",
  description: "Short, complete recipes: verify a reading's Merkle proof against Peaq, check a dataset's hash, rebuild a reward root, analyse readings in pandas, and handle rate limits.",
  alternates: { canonical: "/developers/guides" },
};

const guides = DEV_DOCS.filter((doc) => doc.section === "guides");

export default function GuidesPage() {
  return (
    <DocsArticle
      href="/developers/guides"
      title="Guides"
      description="Short, complete recipes. Everything the API returns can be checked independently: that's the point."
      wide
    >
      <HashRedirect targets={Object.fromEntries(guides.map((guide) => [guide.slug, devDocHref(guide)]))} />
      <div className="dx-cards">
        {guides.map((guide) => (
          <Link key={guide.slug} href={devDocHref(guide)} className="dx-card">
            <b>{guide.title}</b>
            <span>{guide.description}</span>
          </Link>
        ))}
      </div>
    </DocsArticle>
  );
}
