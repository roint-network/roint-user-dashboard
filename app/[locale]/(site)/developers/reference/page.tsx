import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { DocsArticle } from "@/app/components/docs/DocsArticle";
import { HashRedirect } from "@/app/components/docs/HashRedirect";
import { apiVersion, operationHref, referenceGroups } from "@/app/lib/docs-nav";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "API reference | ROInt developer docs",
  description: "Every endpoint of the ROInt Open API, generated from its OpenAPI 3.1 spec, with parameters, response fields, code samples, and live requests.",
  path: "/developers/reference",
});

export default function ReferencePage() {
  const sections = referenceGroups();
  const targets = Object.fromEntries(sections.flatMap((section) => [
    [`tag-${section.slug}`, `/developers/reference/${section.slug}`],
    ...section.operations.map((op) => [op.id, operationHref(op)]),
  ]));
  return (
    <DocsArticle
      href="/developers/reference"
      title="API reference"
      description={`Every endpoint of the ROInt Open API v${apiVersion}, generated from the OpenAPI spec, so it always matches the API. Each page lets you send live requests from your browser.`}
      wide
    >
      <HashRedirect targets={targets} />
      <dl className="dx-facts">
        <div><dt>Base URL</dt><dd><code>https://roint.network/v1</code></dd></div>
        <div><dt>Auth</dt><dd>None needed · optional <code>X-API-Key</code> (<Link href="/developers/authentication">keys</Link>)</dd></div>
        <div><dt>Format</dt><dd>JSON · <code>{"{ data, page }"}</code> · <Link href="/developers/responses">errors</Link></dd></div>
        <div><dt>Spec</dt><dd><a href="/v1/openapi.json" target="_blank" rel="noopener noreferrer">OpenAPI 3.1 ↗</a></dd></div>
      </dl>

      {sections.map((section) => (
        <section key={section.slug} className="dx-endpoints" aria-labelledby={`ref-${section.slug}`}>
          <div className="dx-endpoints__head">
            <h2 id={`ref-${section.slug}`}><Link href={`/developers/reference/${section.slug}`}>{section.title}</Link></h2>
            <Link href={`/developers/reference/${section.slug}`} className="text-link">{section.operations.length} endpoint{section.operations.length === 1 ? "" : "s"} →</Link>
          </div>
          <ul>
            {section.operations.map((op) => (
              <li key={op.id}>
                <Link href={operationHref(op)}>
                  <span className="dx-method" data-method={op.method}>{op.method.toUpperCase()}</span>
                  <code>/v1{op.path === "/" ? "" : op.path}</code>
                  <span>{op.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DocsArticle>
  );
}
