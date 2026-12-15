import { APP_URL } from "@/app/lib/hosts";
import { getSettings } from "@/app/lib/settings-server";
import { isHiddenFromSearch, sitePages } from "@/app/lib/site-pages";
import { SITE_URL } from "@/app/lib/site-metadata";

/**
 * GET: every public page and where the site and app live, for the admin console's SEO and
 * links pages. The same list the sitemap is built from, but complete while indexing is off.
 */
export async function GET() {
  const [pages, { seo }] = await Promise.all([sitePages(), getSettings()]);
  return Response.json(
    {
      site: SITE_URL,
      app: APP_URL || null,
      indexing: seo.indexing,
      pages: pages.map((page) => ({ path: page.path, group: page.group, translationOf: page.translationOf ?? null, hidden: isHiddenFromSearch(page.path, seo.disallow) })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
