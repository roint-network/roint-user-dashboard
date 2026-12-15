// Sends a public form (feedback, contact, newsletter) and says whether it worked.

export async function postForm(url: string, body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (response.ok) return { ok: true };
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: data.error };
  } catch {
    return { ok: false };
  }
}

/** Opens the feedback dialog from anywhere (a card, a link in the app). */
export const FEEDBACK_EVENT = "roint:feedback";
export const openFeedback = () => window.dispatchEvent(new Event(FEEDBACK_EVENT));
