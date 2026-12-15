"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { format } from "@/app/i18n/config";
import { useLocale, useMessages } from "@/app/i18n/client";
import Link from "@/app/i18n/Link";
import en from "@/app/i18n/messages/en.json";
import { CONTACT_TOPICS, type ContactTopic } from "@/app/lib/inbox";
import { postForm } from "./post";

/** The contact form: lands in the admin Inbox with its topic, ready to become a lead. */
export function ContactForm({ initialTopic = "question" }: { initialTopic?: ContactTopic }) {
  const t = useMessages()?.engage.contactForm ?? en.engage.contactForm;
  const locale = useLocale();
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const message = useRef<HTMLTextAreaElement>(null);

  // The topic cards below the form link to #contact-<topic>: pick it and start typing.
  useEffect(() => {
    const pick = () => {
      const match = /^#contact-(\w+)$/.exec(window.location.hash);
      const next = CONTACT_TOPICS.find((item) => item === match?.[1]);
      if (!next) return;
      setTopic(next);
      document.getElementById("contact-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => message.current?.focus({ preventScroll: true }), 350);
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    const result = await postForm("/api/inbox", {
      kind: "contact",
      topic: form.get("topic"),
      name: form.get("name"),
      email: form.get("email"),
      message: form.get("message"),
      website: form.get("website"),
      page: window.location.pathname,
      locale,
    });
    if (result.ok) setSentTo(String(form.get("email")));
    setState(result.ok ? "idle" : "error");
  }

  if (sentTo) {
    return (
      <div className="engage-done" role="status">
        <span aria-hidden="true">✓</span>
        <p>{format(t.thanks, { email: sentTo })}</p>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="engage-form">
      <label>
        {t.topicLabel}
        <select name="topic" value={topic} onChange={(event) => setTopic(event.target.value as ContactTopic)}>
          {CONTACT_TOPICS.map((topic) => <option key={topic} value={topic}>{t.topics[topic]}</option>)}
        </select>
      </label>
      <div className="engage-form__row">
        <label>
          {t.nameLabel}
          <input name="name" maxLength={100} autoComplete="name" />
        </label>
        <label>
          {t.emailLabel}
          <input name="email" type="email" required maxLength={254} autoComplete="email" />
        </label>
      </div>
      <label>
        {t.messageLabel}
        <textarea ref={message} name="message" rows={5} required minLength={10} maxLength={4000} />
      </label>
      <input name="website" className="engage-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {state === "error" && <p className="engage-form__error" role="alert">{t.error}</p>}
      <div className="engage-form__foot">
        <button className="button button--brand" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
        <small>{t.privacy} <Link href="/privacy" className="text-link">{t.privacyLink}</Link></small>
      </div>
    </form>
  );
}
