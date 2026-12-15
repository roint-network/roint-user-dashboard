import Link from "@/app/i18n/Link";
import { connection } from "next/server";
import { BLOG_CATEGORIES, blogFacets, categoryOf, featuredPost, formatDate, listPosts, type PostCard as Card } from "@/app/lib/blog";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";
import { networkDb } from "@/app/lib/network-db";
import { getMessages } from "@/app/i18n/server";
import { PostCover } from "./PostCover";

export function PostMeta({ post }: { post: Card }) {
  return (
    <p className="post-meta">
      <span className="post-meta__category" data-category={post.category}>{categoryOf(post.category)?.label ?? post.category}</span>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      <span>{post.minutes} min read</span>
    </p>
  );
}

export function PostCard({ post }: { post: Card }) {
  return (
    <article className="post-card">
      <Link href={`/blog/${post.slug}`} className="post-card__link">
        <PostCover post={post} />
        <div className="post-card__body">
          <p className="post-card__kicker">
            <span data-category={post.category}>{categoryOf(post.category)?.label ?? post.category}</span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          </p>
          <h3>{post.title}</h3>
          <p className="post-card__by">{post.author.name} · {post.minutes} min read</p>
        </div>
      </Link>
    </article>
  );
}

/** The blog listing: all posts, one category, one tag, or a search; page 1 of "all" leads with the featured post. */
export async function BlogIndex({ category, tag, q, page }: { category?: string; tag?: string; q?: string; page: number }) {
  await connection();
  const db = await networkDb();
  const query = q?.trim() || undefined;
  const lead = !category && !tag && !query && page === 1 ? await featuredPost(db) : null;
  const [{ posts, total, pages }, facets] = await Promise.all([listPosts(db, { category, tag, q: query, page, limit: lead ? 10 : 9 }), blogFacets(db)]);
  const shown = lead ? posts.filter((post) => post.slug !== lead.slug).slice(0, 9) : posts;
  const base = category ? `/blog/category/${category}` : tag ? `/blog/tag/${encodeURIComponent(tag)}` : "/blog";
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (n > 1) params.set("page", String(n));
    return params.size ? `${base}?${params}` : base;
  };
  const allCount = [...facets.categories.values()].reduce((sum, n) => sum + n, 0);
  const filtered = Boolean(category || tag || query);

  return (
    <>
      {lead && (
        <article className="blog-feature">
          <Link href={`/blog/${lead.slug}`} className="blog-feature__link">
            <PostCover post={lead} size="hero" />
            <div className="blog-feature__body">
              <p className="blog-feature__label">Featured · {categoryOf(lead.category)?.label ?? lead.category}</p>
              <h2>{lead.title}</h2>
              <p>{lead.excerpt}</p>
              <p className="blog-feature__by">{lead.author.name} · {formatDate(lead.publishedAt)} · {lead.minutes} min read</p>
              <span className="blog-feature__more">Read more →</span>
            </div>
          </Link>
        </article>
      )}

      <div className="blog-toolbar">
        <nav className="blog-filters" aria-label="Blog sections">
          <Link href="/blog" aria-current={!filtered ? "page" : undefined}>All <span>{allCount}</span></Link>
          {BLOG_CATEGORIES.filter((item) => facets.categories.get(item.id)).map((item) => (
            <Link key={item.id} href={`/blog/category/${item.id}`} aria-current={category === item.id ? "page" : undefined}>
              {item.label} <span>{facets.categories.get(item.id)}</span>
            </Link>
          ))}
          {tag && <span className="blog-filters__tag" aria-current="page">#{tag}</span>}
          {filtered && <Link href="/blog" className="blog-filters__reset">Reset filters</Link>}
        </nav>
        <form className="blog-search" action={base} method="get" role="search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM21 21l-5.2-5.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input type="search" name="q" defaultValue={query} placeholder="Search posts" aria-label="Search posts" maxLength={80} />
        </form>
      </div>

      {query && <p className="blog-results">{total} result{total === 1 ? "" : "s"} for “{query}”</p>}

      {total === 0 ? (
        <div className="blog-empty">
          <h2>Nothing here yet</h2>
          <p>{query ? "No post matches that search." : filtered ? "No posts in this section yet." : "The first posts are on their way."} Follow along on <a className="text-link" href="https://github.com/roint-network">GitHub</a> or the <Link className="text-link" href="/explorer">live explorer</Link>.</p>
        </div>
      ) : (
        <div className="post-grid">{shown.map((post) => <PostCard key={post.slug} post={post} />)}</div>
      )}

      {pages > 1 && (
        <nav className="blog-pages" aria-label="Pages">
          {page > 1 ? <Link href={pageHref(page - 1)} rel="prev" className="button button--secondary button--small">← Newer</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link href={pageHref(page + 1)} rel="next" className="button button--secondary button--small">Older →</Link> : <span />}
        </nav>
      )}

      {facets.tags.length > 0 && (
        <aside className="blog-tags" aria-label="Topics">
          <h2>Topics</h2>
          <ul>{facets.tags.map((item) => <li key={item.tag}><Link href={`/blog/tag/${encodeURIComponent(item.tag)}`} aria-current={tag === item.tag ? "page" : undefined}>#{item.tag}</Link></li>)}</ul>
        </aside>
      )}

      <section className="blog-follow" aria-labelledby="blog-follow">
        <div>
          <h2 id="blog-follow">Stay close to the <em>open nose</em></h2>
          <p>Product updates, research from the data, and guides from the ROInt team, as they ship.</p>
        </div>
        <div className="blog-follow__actions">
          <a className="button button--brand" href="/blog/rss.xml">Follow the RSS feed</a>
          <a className="button button--secondary" href="https://github.com/roint-network" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          <a className="text-link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </div>
      </section>
    </>
  );
}

/** The newest posts, for the home page; renders nothing until the first post exists. */
export async function LatestPosts({ limit = 3 }: { limit?: number }) {
  await connection();
  const { posts } = await listPosts(await networkDb(), { limit }).catch(() => ({ posts: [] as Card[] }));
  if (posts.length === 0) return null;
  const t = (await getMessages()).home;
  return (
    <section className="section" id="blog">
      <div className="container">
        <div className="section-title section-title--row">
          <div>
            <p className="eyebrow">{t.blogEyebrow}</p>
            <h2>{t.blogTitle}</h2>
          </div>
          <Link href="/blog" className="text-link">{t.blogAll}</Link>
        </div>
        <div className="post-grid">{posts.map((post) => <PostCard key={post.slug} post={post} />)}</div>
      </div>
    </section>
  );
}

export const pageFrom = (value: string | string[] | undefined) => {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page > 0 && page < 1000 ? page : 1;
};

export const queryFrom = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.slice(0, 80);
