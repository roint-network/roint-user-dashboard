// Navigation for the one docs site: the tabs along the top (each with its own sidebar), page
// order for previous/next, and the search index. Covers the project docs (/docs, docs-content.ts),
// the developer docs (/developers, dev-docs.ts), and the API reference (from the OpenAPI spec).

import { docsPages } from "@/app/[locale]/(site)/docs/docs-content";
import { DEV_DOCS, devDocHref, type DevSection } from "@/app/lib/dev-docs";
import { renderMarkdown } from "@/app/lib/markdown";
import spec from "@/app/lib/openapi-v1.json";
import { groups, type Operation, type Spec } from "@/app/lib/openapi-view";

import { activeTab, type DocsTab, type NavItem, type SearchEntry } from "@/app/lib/docs-tabs";

/** What each API reference page covers, in the spec's tag order. */
const TAGS: Record<string, { title: string; intro: string }> = {
  Network: { title: "Network", intro: "The API index, a live summary of the network, and the chain and contract addresses." },
  Nodes: { title: "Nodes", intro: "ROInt Nodes, their raw readings, and their run history. See [Nodes and readings](/developers/nodes-and-readings)." },
  Uploads: { title: "Uploads", intro: "Signed uploads as received from nodes, each with its Merkle proof once sealed. See [Uploads and proofs](/developers/uploads-and-proofs)." },
  Proofs: { title: "Commitments", intro: "On-chain commitments: Merkle roots of upload batches, daily dataset hashes, and model fingerprints, each re-checkable against Peaq." },
  Datasets: { title: "Datasets", intro: "One open file per UTC day in CSV or Parquet, with its hash on-chain and a data card. See [Datasets](/developers/datasets)." },
  Samples: { title: "Sample sessions", intro: "Guided recordings of known samples, with their quality gates and status." },
  Events: { title: "Smell events", intro: "Moments when a node's signal changed sharply, with owners' labels and model predictions." },
  Rewards: { title: "Rewards", intro: "Daily tROINT reward roots with their full lists, and each wallet's earnings and claim state. See [Rewards](/developers/rewards)." },
  AI: { title: "AI modules", intro: "The open model registry, model cards, network-wide anomalies, and predictions. See [AI modules](/developers/ai-modules)." },
};

export const tagSlug = (tag: string) => tag.toLowerCase();
export const referenceGroups = () => groups(spec as unknown as Spec).map((group) => ({ ...group, slug: tagSlug(group.tag), ...(TAGS[group.tag] ?? { title: group.tag, intro: "" }) }));
export const operationHref = (op: Operation) => `/developers/reference/${tagSlug(op.tag)}#${op.id}`;
export const apiVersion = (spec.info as { version: string }).version;

const doc = (slug: string): NavItem => {
  const page = docsPages.find((item) => item.slug === slug);
  if (!page) throw new Error(`docs-nav: no docs page "${slug}"`);
  return { title: page.title, href: `/docs/${slug}` };
};
const dev = (section: DevSection): NavItem[] => DEV_DOCS.filter((item) => item.section === section).map((item) => ({ title: item.title, href: devDocHref(item) }));

/** The tabs, in order. Every page appears exactly once. */
export function docsTabs(): DocsTab[] {
  return [
    { id: "start", title: "Start here", href: "/docs/quickstart", groups: [
      { title: "Start here", items: [doc("quickstart"), doc("architecture"), doc("glossary")] },
      { title: "Your node", items: [doc("nodes-and-ownership"), doc("rewards"), doc("sample-sessions"), doc("verified-nodes"), doc("troubleshooting")] },
    ] },
    { id: "build", title: "Build a node", href: "/docs/hardware", groups: [
      { title: "Build a node", items: [doc("hardware"), doc("firmware")] },
    ] },
    { id: "data", title: "Data", href: "/docs/data-schema", groups: [
      { title: "Data and validation", items: [doc("data-schema"), doc("validation"), doc("provenance")] },
    ] },
    { id: "api", title: "API", href: "/developers", groups: [
      { title: "Getting started", items: [{ title: "Overview", href: "/developers" }, ...dev("start")] },
      { title: "Core concepts", items: dev("concepts") },
      { title: "SDKs", items: dev("sdks") },
      { title: "Reference", items: [
        { title: "All endpoints", href: "/developers/reference" },
        ...referenceGroups().map((group) => ({
          title: group.title,
          href: `/developers/reference/${group.slug}`,
          children: group.operations.map((op) => ({ title: op.summary, href: operationHref(op), method: op.method })),
        })),
      ] },
    ] },
    { id: "guides", title: "Guides", href: "/developers/guides", groups: [
      { title: "Guides", items: [{ title: "All guides", href: "/developers/guides" }, ...dev("guides")] },
    ] },
    { id: "research", title: "Research", href: "/docs/research-questions", groups: [
      { title: "Research", items: [doc("research-questions"), doc("ai-ml"), doc("research-protocols")] },
      { title: "Project", items: [doc("security-privacy"), doc("contributing")] },
    ] },
  ];
}

const items = (tab: DocsTab) => tab.groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.title, tab })));

/** Previous and next page across all tabs, and where this page sits. */
export function neighbours(href: string) {
  const order = docsTabs().flatMap(items);
  const index = order.findIndex((page) => page.href === href);
  const here = order[index];
  return {
    previous: index > 0 ? order[index - 1]! : null,
    next: index >= 0 && index < order.length - 1 ? order[index + 1]! : null,
    tab: here?.tab.title ?? "Docs",
    tabHref: here?.tab.href ?? "/docs/quickstart",
    group: here?.group ?? "",
  };
}

export function searchIndex(): SearchEntry[] {
  const tabs = docsTabs();
  const where = (href: string) => {
    const tab = activeTab(tabs, href);
    return tab.groups.find((group) => group.items.some((item) => item.href === href))?.title ?? tab.title;
  };
  const project = docsPages.flatMap((page) => {
    const href = `/docs/${page.slug}`;
    return [
      { title: page.title, section: where(href), href, text: page.description },
      ...page.sections.map((section) => ({ title: section.title, section: page.title, href: `${href}#${section.id}`, text: "" })),
    ];
  });
  const developer = DEV_DOCS.flatMap((item) => {
    const href = devDocHref(item);
    const { headings } = renderMarkdown(item.body);
    return [
      { title: item.title, section: where(href), href, text: item.description },
      ...headings.filter((heading) => heading.level === 2).map((heading) => ({ title: heading.text, section: item.title, href: `${href}#${heading.id}`, text: "" })),
    ];
  });
  const reference = referenceGroups().flatMap((group) =>
    group.operations.map((op) => ({ title: op.summary, section: `API · ${group.title}`, href: operationHref(op), text: `/v1${op.path === "/" ? "" : op.path} ${op.description ?? ""}`.slice(0, 200), method: op.method.toUpperCase() })),
  );
  return [{ title: "API overview", section: "API", href: "/developers", text: "Base URL, first call, SDKs" }, ...project, ...developer, ...reference];
}
