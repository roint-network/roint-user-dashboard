import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { BlogIndex, pageFrom, queryFrom } from "@/app/components/blog/BlogIndex";
import { pageMetadata } from "@/app/lib/site-metadata";

type Props = PageProps<"/[locale]/blog/tag/[tag]">;

const tagFrom = (raw: string) => decodeURIComponent(raw).toLowerCase().slice(0, 40);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = tagFrom((await params).tag);
  // Tag lists repeat the category pages and posts: kept out of results, links still followed.
  return pageMetadata({ title: `#${tag} | ROInt.network Blog`, description: `Posts about ${tag} from ROInt.network.`, path: `/blog/tag/${encodeURIComponent(tag)}`, index: false });
}

export default function TagPage({ params, searchParams }: Props) {
  return (
    <main className="site-shell">
      <div className="container">
        <Suspense fallback={<header className="page-head blog-head"><p className="eyebrow">Blog · Topic</p></header>}>
          <Listing params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Listing({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const tag = tagFrom((await params).tag);
  const { page, q } = await searchParams;
  return (
    <>
      <header className="page-head blog-head">
        <p className="eyebrow"><Link href="/blog">Blog</Link> · Topic</p>
        <h1>#{tag}</h1>
      </header>
      <BlogIndex tag={tag} q={queryFrom(q)} page={pageFrom(page)} />
    </>
  );
}
