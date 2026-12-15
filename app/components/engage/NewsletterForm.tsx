"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useMessages } from "@/app/i18n/client";
import en from "@/app/i18n/messages/en.json";
import { postForm } from "./post";

/** Sign-up for the monthly network report (one email a month, one-click unsubscribe). */
export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const t = useMessages()?.engage.newsletter ?? en.engage.newsletter;
  const locale = useLocale();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    const result = await postForm("/api/subscribe", { email: form.get("email"), website: form.get("website"), locale });
    setState(result.ok ? "sent" : "error");
  }

  return (
    <div className={compact ? "newsletter newsletter--compact" : "newsletter"}>
      <div>
        <h2 className="newsletter__title">{t.title}</h2>
        {!compact && <p className="newsletter__lead">{t.lead}</p>}
      </div>
      {state === "sent" ? (
        <p className="newsletter__done" role="status">✓ {t.thanks}</p>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="newsletter__form">
          <label className="sr-only" htmlFor={compact ? "newsletter-email-footer" : "newsletter-email"}>{t.label}</label>
          <input id={compact ? "newsletter-email-footer" : "newsletter-email"} name="email" type="email" required maxLength={254} autoComplete="email" placeholder={t.placeholder} />
          <input name="website" className="engage-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <button className="button button--primary" disabled={state === "sending"}>{t.button}</button>
          <small>{state === "error" ? <span role="alert">{t.error}</span> : t.note}</small>
        </form>
      )}
    </div>
  );
}
