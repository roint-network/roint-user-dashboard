import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { SITE_URL } from "@/app/lib/blog";
import { APP_HOST } from "@/app/lib/hosts";
import { getSettings } from "@/app/lib/settings-server";

/** Follows Settings → SEO in the admin console: everything disallowed until indexing is turned on. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  // The app host (app.roint.network) is a per-wallet tool: never indexed, whatever the setting.
  if (APP_HOST && (await headers()).get("host") === APP_HOST) return { rules: [{ userAgent: "*", disallow: "/" }] };
  const { seo } = await getSettings();
  if (!seo.indexing) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    // The contributor app is per-wallet and the internal API is not content; /v1 is documented at /developers.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app/", "/api/", "/v1/", "/sticker/", ...seo.disallow] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
