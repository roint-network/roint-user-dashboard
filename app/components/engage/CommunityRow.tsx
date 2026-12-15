import type { Messages } from "@/app/i18n/messages";
import { CommunityLinks } from "./CommunityLinks";

/** One quiet row: "Join the community" and the channel buttons (home, /support, /contact). */
export function CommunityRow({ t }: { t: Messages["engage"]["community"] }) {
  return (
    <div className="community-row">
      <div>
        <h3>{t.title}</h3>
        <p>{t.lead}</p>
      </div>
      <CommunityLinks variant="pills" />
    </div>
  );
}
