import { getCommunity } from "@/app/lib/community";

/** Discord and X links (and Discord's online count) for the site's community buttons. */
export async function GET() {
  return Response.json(await getCommunity(), { headers: { "Cache-Control": "public, max-age=60" } });
}
