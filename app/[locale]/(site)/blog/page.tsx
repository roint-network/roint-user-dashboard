import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogIndex, pageFrom, queryFrom } from "@/app/components/blog/BlogIndex";
import { pageMetadata } from "@/app/lib/site-metadata";

const blogMetadata = pageMetadata({
  title: "Blog: machine olfaction research and news | ROInt.network",
  description: "News, research, and engineering from ROInt.network: open sensor nodes, verifiable air data on Peaq, and open AI for machine olfaction.",
  path: "/blog",
});
export const metadata: Metadata = { ...blogMetadata, alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } } };

export default function BlogPage({ searchParams }: PageProps<"/[locale]/blog">) {
  return (
    <main className="site-shell">
      <div className="container">
        <header className="page-head blog-head">
          <p className="eyebrow">Blog · News · Product · Research</p>
          <h1>Notes from the <span className="gradient-text">open nose</span></h1>
          <p className="lead">What we ship, what we learn from the data, and step-by-step guides to every piece of ROInt, written by the people building it.</p>
          <a className="blog-rss" href="/blog/rss.xml">RSS feed</a>
        </header>
        <Suspense fallback={<p className="blog-loading" role="status">Loading posts…</p>}>
          <Listing searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Listing({ searchParams }: { searchParams: PageProps<"/[locale]/blog">["searchParams"] }) {
  const { page, q } = await searchParams;
  return <BlogIndex q={queryFrom(q)} page={pageFrom(page)} />;
}
