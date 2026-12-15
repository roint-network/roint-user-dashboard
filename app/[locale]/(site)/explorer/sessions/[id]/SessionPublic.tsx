"use client";

import { useEffect, useState } from "react";
import { SessionResultView, useSession } from "@/app/components/samples/SessionViews";

export function SessionPublic({ id }: { id: string }) {
  const { session } = useSession(id);
  const [node, setNode] = useState<{ name: string; avatar: string; verified: boolean } | null>(null);
  useEffect(() => {
    if (!session) return;
    void fetch(`/api/nodes/${session.nodeId}`).then(async (response) => response.ok && setNode(await response.json()));
  }, [session]);
  if (!session) return <p className="text-muted">Loading…</p>;
  return (
    <div className="grid gap-4 pt-2">
      <SessionResultView session={session} showNode={node ?? undefined} />
    </div>
  );
}
