import { connection } from "next/server";
import { allPosts, categoryOf, postUrl, SITE_URL } from "@/app/lib/blog";
import { escapeHtml } from "@/app/lib/markdown";
import { networkDb } from "@/app/lib/network-db";

/** RSS 2.0 feed of the 50 newest posts, with full content. */
export async function GET() {
  await connection();
  const posts = await allPosts(await networkDb(), 50);
  const items = posts
    .map(
      (post) => `    <item>
      <title>${escapeHtml(post.title)}</title>
      <link>${postUrl(post.slug)}</link>
      <guid isPermaLink="true">${postUrl(post.slug)}</guid>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>
      <dc:creator>${escapeHtml(post.author.name)}</dc:creator>
      <category>${escapeHtml(categoryOf(post.category)?.label ?? post.category)}</category>
      <description>${escapeHtml(post.excerpt)}</description>
      <content:encoded><![CDATA[${post.html.replaceAll("]]>", "]]]]><![CDATA[>")}]]></content:encoded>
    </item>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>ROInt.network blog</title>
    <link>${SITE_URL}/blog</link>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>News, research, and engineering from the open network for machine olfaction.</description>
    <language>en</language>
${posts[0] ? `    <lastBuildDate>${new Date(posts[0].publishedAt).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
