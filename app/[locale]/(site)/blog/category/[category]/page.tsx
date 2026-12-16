import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlogIndex, pageFrom, queryFrom } from "@/app/components/blog/BlogIndex";
import { BLOG_CATEGORIES, categoryOf } from "@/app/lib/blog";
import { pageMetadata } from "@/app/lib/site-metadata";

type Props = PageProps<"/[locale]/blog/category/[category]">;

export function generateStaticParams() {
  return BLOG_CATEGORIES.map((category) => ({ category: category.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = categoryOf((await params).category);
  if (!category) return {};
  return pageMetadata({
    title: `${category.label} | ROInt.network Blog`,
    description: `${category.description} Posts from ROInt.network, the open network for machine olfaction.`,
    path: `/blog/category/${category.id}`,
  });
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = categoryOf((await params).category);
  if (!category) notFound();
  return (
    <main className="site-shell">
      <div className="container">
        <header className="page-head blog-head">
          <p className="eyebrow"><Link href="/blog">Blog</Link> · {category.label}</p>
          <h1>{category.label}</h1>
          <p className="lead">{category.description}</p>
        </header>
        <Suspense fallback={<p className="blog-loading" role="status">Loading posts…</p>}>
          <Listing category={category.id} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Listing({ category, searchParams }: { category: string; searchParams: Props["searchParams"] }) {
  const { page, q } = await searchParams;
  return <BlogIndex category={category} q={queryFrom(q)} page={pageFrom(page)} />;
}
