import "server-only";

// Blog and news: posts are written in the admin console and stored in the network database
// (`posts`); the public site only reads published posts whose publish time has passed.

import type { Db, Filter } from "mongodb";
import { readingMinutes, renderMarkdown, type Heading } from "./markdown.ts";
import type { PostDoc } from "./network-db.ts";

export const BLOG_CATEGORIES = [
  { id: "news", label: "News", description: "Releases, milestones, and what changed on the network." },
  { id: "product", label: "Product", description: "Demos and walkthroughs of the app, the explorer, and the network." },
  { id: "research", label: "Research", description: "Machine olfaction, sensors, datasets, and open AI modules." },
  { id: "engineering", label: "Engineering", description: "How the nodes, proofs, contracts, and API are built." },
  { id: "guides", label: "Guides", description: "Step-by-step: build a node, use the API, verify data yourself." },
  { id: "community", label: "Community", description: "Contributors, cities, and people building with ROInt." },
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number]["id"];
export const categoryOf = (id: string) => BLOG_CATEGORIES.find((category) => category.id === id);

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://roint.network").replace(/\/$/, "");
export const POSTS_PER_PAGE = 9;

export type PostCard = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  cover: string | null;
  coverAlt: string | null;
  author: { name: string; role: string | null };
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  minutes: number;
};

export type Post = PostCard & { seoTitle: string | null; html: string; headings: Heading[] };

const live = (now = new Date()): Filter<PostDoc> => ({ status: "published", publishedAt: { $lte: now } });

function card(doc: PostDoc): PostCard {
  return {
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt,
    category: doc.category,
    tags: doc.tags ?? [],
    cover: doc.cover,
    coverAlt: doc.coverAlt,
    author: doc.author,
    featured: Boolean(doc.featured),
    publishedAt: (doc.publishedAt ?? doc.createdAt).toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    minutes: readingMinutes(doc.body.split(/\s+/).filter(Boolean).length),
  };
}

const CARD_FIELDS = { body: 1, slug: 1, title: 1, excerpt: 1, category: 1, tags: 1, cover: 1, coverAlt: 1, author: 1, featured: 1, publishedAt: 1, createdAt: 1, updatedAt: 1 } as const;

/** One page of published posts, newest first, optionally in one category, with one tag, or matching a search. */
export async function listPosts(db: Db, options: { category?: string; tag?: string; q?: string; page?: number; limit?: number } = {}) {
  const filter: Filter<PostDoc> = live();
  if (options.category) filter.category = options.category;
  if (options.tag) filter.tags = options.tag;
  const q = options.q?.trim().slice(0, 80);
  if (q) {
    // nosemgrep: detect-non-literal-regexp -- input is escaped and capped at 80 chars
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: pattern }, { excerpt: pattern }, { tags: pattern }];
  }
  const limit = options.limit ?? POSTS_PER_PAGE;
  const page = Math.max(1, options.page ?? 1);
  const posts = db.collection<PostDoc>("posts");
  const [docs, total] = await Promise.all([
    posts.find(filter, { sort: { publishedAt: -1 }, skip: (page - 1) * limit, limit, projection: CARD_FIELDS }).toArray(),
    posts.countDocuments(filter),
  ]);
  return { posts: docs.map(card), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** The newest featured post (or the newest post) for the top of the blog. */
export async function featuredPost(db: Db): Promise<PostCard | null> {
  const posts = db.collection<PostDoc>("posts");
  const doc = (await posts.findOne({ ...live(), featured: true }, { sort: { publishedAt: -1 }, projection: CARD_FIELDS })) ?? (await posts.findOne(live(), { sort: { publishedAt: -1 }, projection: CARD_FIELDS }));
  return doc ? card(doc) : null;
}

export async function getPost(db: Db, slug: string): Promise<Post | null> {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const doc = await db.collection<PostDoc>("posts").findOne({ ...live(), slug });
  if (!doc) return null;
  const rendered = renderMarkdown(doc.body);
  return { ...card(doc), minutes: readingMinutes(rendered.words), seoTitle: doc.seoTitle, html: rendered.html, headings: rendered.headings };
}

/** Same category or shared tags first, then the newest; never the post itself. */
export async function relatedPosts(db: Db, post: PostCard, limit = 3): Promise<PostCard[]> {
  const posts = db.collection<PostDoc>("posts");
  const close = await posts
    .find({ ...live(), slug: { $ne: post.slug }, $or: [{ category: post.category }, { tags: { $in: post.tags } }] }, { sort: { publishedAt: -1 }, limit, projection: CARD_FIELDS })
    .toArray();
  if (close.length < limit) {
    const more = await posts.find({ ...live(), slug: { $nin: [post.slug, ...close.map((doc) => doc.slug)] } }, { sort: { publishedAt: -1 }, limit: limit - close.length, projection: CARD_FIELDS }).toArray();
    close.push(...more);
  }
  return close.map(card);
}

/** The newer and older neighbours of a post. */
export async function adjacentPosts(db: Db, post: PostCard) {
  const posts = db.collection<PostDoc>("posts");
  const at = new Date(post.publishedAt);
  const [newer, older] = await Promise.all([
    posts.findOne({ ...live(), publishedAt: { $gt: at, $lte: new Date() } }, { sort: { publishedAt: 1 }, projection: { slug: 1, title: 1 } }),
    posts.findOne({ ...live(), publishedAt: { $lt: at } }, { sort: { publishedAt: -1 }, projection: { slug: 1, title: 1 } }),
  ]);
  return { newer: newer ? { slug: newer.slug, title: newer.title } : null, older: older ? { slug: older.slug, title: older.title } : null };
}

/** Counts per category and the most used tags, for filters. */
export async function blogFacets(db: Db) {
  const posts = db.collection<PostDoc>("posts");
  const [categories, tags] = await Promise.all([
    posts.aggregate<{ _id: string; n: number }>([{ $match: live() }, { $group: { _id: "$category", n: { $sum: 1 } } }]).toArray(),
    posts.aggregate<{ _id: string; n: number }>([{ $match: live() }, { $unwind: "$tags" }, { $group: { _id: "$tags", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 12 }]).toArray(),
  ]);
  return { categories: new Map(categories.map((row) => [row._id, row.n])), tags: tags.map((row) => ({ tag: row._id, n: row.n })) };
}

/** Every published post, for the sitemap and the RSS feed. */
export async function allPosts(db: Db, limit = 1000) {
  const docs = await db.collection<PostDoc>("posts").find(live(), { sort: { publishedAt: -1 }, limit }).toArray();
  return docs.map((doc) => ({ ...card(doc), html: renderMarkdown(doc.body).html }));
}

export const postUrl = (slug: string) => `${SITE_URL}/blog/${slug}`;

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
