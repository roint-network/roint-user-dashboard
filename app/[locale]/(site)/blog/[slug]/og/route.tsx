import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { OgWordmark } from "@/app/components/Logo";
import { categoryOf, formatDate, getPost } from "@/app/lib/blog";
import { networkDb } from "@/app/lib/network-db";

const size = { width: 1200, height: 630 };

/** The social preview for a post (/blog/<slug>/og): its title, section, author, and date on the brand canvas. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const post = await getPost(await networkDb(), slug);
  const title = post?.title ?? "ROInt.network blog";
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "64px 72px", background: "#07090D", color: "#F2F5F9", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", right: -120, bottom: -220, width: 760, height: 760, borderRadius: 760, background: "radial-gradient(circle, rgba(46,242,193,0.28) 0%, rgba(139,124,255,0.18) 45%, rgba(7,9,13,0) 70%)", display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#5CF4D2", letterSpacing: 4, textTransform: "uppercase" }}>
          <OgWordmark height={44} />
          <span style={{ paddingLeft: 18, borderLeft: "2px solid #2D3747" }}>{post ? categoryOf(post.category)?.label ?? post.category : "Blog"}</span>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 70 ? 56 : 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: "flex", gap: 24, fontSize: 26, color: "#A8B2C1" }}>
          {post ? `${post.author.name} · ${formatDate(post.publishedAt)} · ${post.minutes} min read` : "The open network for machine olfaction"}
        </div>
      </div>
    ),
    { ...size, headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
