"use client";

import { useMessages } from "@/app/i18n/client";
import { useWallet } from "@/app/providers/Web3Providers";

/** Site-wide message set in the admin console (also shows maintenance mode). */
export function Announcement() {
  const { config } = useWallet();
  const maintenance = useMessages()?.i18n.maintenance ?? "Maintenance: uploads are paused. Nodes keep their data and resume automatically.";
  const messages = [
    ...(config.announcement ? [{ text: config.announcement.text, tone: config.announcement.tone }] : []),
    ...(!config.ingestEnabled ? [{ text: maintenance, tone: "warn" as const }] : []),
  ];
  if (messages.length === 0) return null;
  return (
    <div className="announcement-bar">
      {messages.map((message) => (
        <p key={message.text} className={message.tone === "warn" ? "announcement announcement--warn" : "announcement"} role="status">
          {message.text}
        </p>
      ))}
    </div>
  );
}
