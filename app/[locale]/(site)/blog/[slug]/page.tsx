import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PostCard, PostMeta } from "@/app/components/blog/BlogIndex";
import { PostCover } from "@/app/components/blog/PostCover";
import { adjacentPosts, categoryOf, formatDate, getPost, postUrl, relatedPosts, SITE_URL } from "@/app/lib/blog";
import { networkDb } from "@/app/lib/network-db";

type Props = PageProps<"/[locale]/blog/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  await connection();
  const post = await getPost(await networkDb(), slug);
  // Not found here (before streaming) gives crawlers a real 404 status.
  if (!post) notFound();
  const image = post.cover ? { url: post.cover, alt: post.coverAlt ?? post.title } : { url: `/blog/${post.slug}/og`, width: 1200, height: 630, alt: post.title };
  return {
    // The brand suffix only when the whole title still fits a search result (about 60 characters).
    title: (post.seoTitle || post.title).length <= 44 ? `${post.seoTitle || post.title} | ROInt.network` : post.seoTitle || post.title,
    description: post.excerpt,
    keywords: post.tags,
    authors: [{ name: post.author.name }],
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seoTitle || post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      siteName: "ROInt.network",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      section: categoryOf(post.category)?.label,
      tags: post.tags,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: post.seoTitle || post.title, description: post.excerpt, images: [image.url] },
  };
}

export default function PostPage({ params }: Props) {
  return (
    <main className="site-shell">
      <Suspense fallback={<div className="container"><p className="blog-loading" role="status">Loading post…</p></div>}>
        <PostContent params={params} />
      </Suspense>
    </main>
  );
}

async function PostContent({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  await connection();
  const db = await networkDb();
  const post = await getPost(db, slug);
  if (!post) notFound();
  const [related, { newer, older }] = await Promise.all([relatedPosts(db, post), adjacentPosts(db, post)]);
  const category = categoryOf(post.category);
  const url = postUrl(post.slug);
  const updated = post.updatedAt.slice(0, 10) > post.publishedAt.slice(0, 10);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      author: { "@type": "Person", name: post.author.name, ...(post.author.role ? { jobTitle: post.author.role } : {}) },
      publisher: { "@type": "Organization", name: "ROInt.network", url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/roint-icon-512.png` } },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      image: post.cover ?? `${url}/og`,
      articleSection: category?.label,
      keywords: post.tags.join(", "),
      wordCount: post.minutes * 220,
      url,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 2, name: category?.label ?? post.category, item: `${SITE_URL}/blog/category/${post.category}` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];
  const share = [
    { label: "X", href: `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { label: "Email", href: `mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(url)}` },
  ];

  return (
    <>
      {/* JSON-LD: "<" is escaped so post text can't close the script tag. */}
      {/* nosemgrep: react-dangerouslysetinnerhtml */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="post">
        <header className="container post__head">
          <nav className="post__crumbs" aria-label="Breadcrumb">
            <Link href="/blog">Blog</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/blog/category/${post.category}`}>{category?.label ?? post.category}</Link>
          </nav>
          <h1>{post.title}</h1>
          <p className="post__excerpt">{post.excerpt}</p>
          <div className="post__byline">
            <span className="post__avatar" aria-hidden="true">{post.author.name.slice(0, 1).toUpperCase()}</span>
            <span>
              <b>{post.author.name}</b>
              {post.author.role && <small>{post.author.role}</small>}
            </span>
            <PostMeta post={post} />
          </div>
        </header>

        <div className="container">
          <PostCover post={post} size="hero" />
        </div>

        <div className="container post__layout">
          <div className="post__main">
            {/* nosemgrep: react-dangerouslysetinnerhtml -- renderMarkdown escapes all text and allows only safe tags and URLs */}
            <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
            {updated && <p className="post__updated">Updated {formatDate(post.updatedAt)}</p>}
            {post.tags.length > 0 && (
              <ul className="post__tags" aria-label="Topics">
                {post.tags.map((tag) => <li key={tag}><Link href={`/blog/tag/${encodeURIComponent(tag)}`}>#{tag}</Link></li>)}
              </ul>
            )}
            <aside className="post__cta">
              <div>
                <p className="eyebrow">Take part</p>
                <h2>Build a node, or build on the data</h2>
                <p>An ESP32 and an MQ sensor join the network in about 15 minutes. The data and AI modules are free through the open API.</p>
              </div>
              <div className="post__cta-actions">
                <Link href="/app/add" className="button button--brand button--small">Add your node →</Link>
                <Link href="/developers" className="button button--secondary button--small">Use the API</Link>
              </div>
            </aside>
          </div>

          <aside className="post__side">
            {post.headings.length > 1 && (
              <nav className="post__toc" aria-label="On this page">
                <p>On this page</p>
                <ol>{post.headings.filter((heading) => heading.level < 4).map((heading) => <li key={heading.id} data-level={heading.level}><a href={`#${heading.id}`}>{heading.text}</a></li>)}</ol>
              </nav>
            )}
            <div className="post__share">
              <p>Share</p>
              <ul>{share.map((item) => <li key={item.label}><a href={item.href} target="_blank" rel="noopener noreferrer">{item.label}</a></li>)}</ul>
            </div>
          </aside>
        </div>

        {(newer || older) && (
          <nav className="container post__pager" aria-label="More posts">
            {older ? <Link href={`/blog/${older.slug}`} rel="prev"><small>← Older</small><span>{older.title}</span></Link> : <span />}
            {newer ? <Link href={`/blog/${newer.slug}`} rel="next" className="post__pager-next"><small>Newer →</small><span>{newer.title}</span></Link> : <span />}
          </nav>
        )}
      </article>

      {related.length > 0 && (
        <section className="container post__related" aria-labelledby="related-heading">
          <div className="post__related-head">
            <h2 id="related-heading">Keep reading</h2>
            <Link href="/blog" className="text-link">All posts →</Link>
          </div>
          <div className="post-grid">{related.map((item) => <PostCard key={item.slug} post={item} />)}</div>
        </section>
      )}
    </>
  );
}
