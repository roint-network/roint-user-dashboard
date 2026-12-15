"use client";

import { useEffect, useState } from "react";
import { JoinWizard } from "@/app/components/join/JoinWizard";
import { ManageBoard } from "@/app/components/join/ManageBoard";

type Mode = "new" | "manage";

/** Add node: set up a new board, or manage one that is already a node (#manage). */
export function AddNode() {
  const [mode, setModeState] = useState<Mode>("new");
  useEffect(() => {
    const fromHash = () => setModeState(window.location.hash === "#manage" ? "manage" : "new");
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const setMode = (next: Mode) => {
    setModeState(next);
    window.history.replaceState(null, "", next === "manage" ? "#manage" : window.location.pathname);
  };
  return (
    <>
      <nav className="explorer-tabs" role="tablist" aria-label="What are you plugging in?">
        <button type="button" role="tab" aria-selected={mode === "new"} onClick={() => setMode("new")}>New node</button>
        <button type="button" role="tab" aria-selected={mode === "manage"} onClick={() => setMode("manage")}>A node I already have<span className="join-mode__detail"> · Wi-Fi, firmware, location</span></button>
      </nav>
      {mode === "new" ? <JoinWizard /> : <ManageBoard onNewBoard={() => setMode("new")} />}
    </>
  );
}
