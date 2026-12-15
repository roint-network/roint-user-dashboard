/* eslint-disable @next/next/no-img-element -- covers are author-provided URLs on any host. */

import { PostBanner } from "./PostBanner";

// A post's cover: its own image when it has one, otherwise the blog banner (PostBanner): one
// design and one size for every post, with an illustration chosen from its tags.

export function PostCover({ post, size = "card" }: { post: { slug: string; title: string; category: string; tags: string[]; cover: string | null; coverAlt: string | null }; size?: "card" | "hero" }) {
  return (
    <div className={`post-cover post-cover--${size}`} data-category={post.category}>
      {post.cover ? <img src={post.cover} alt={post.coverAlt ?? ""} loading={size === "hero" ? "eager" : "lazy"} /> : <PostBanner post={post} size={size} />}
    </div>
  );
}
