"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChatIcon } from "@/app/components/icons";
import { useLocale, useMessages } from "@/app/i18n/client";
import en from "@/app/i18n/messages/en.json";
import { RATINGS, type Rating } from "@/app/lib/inbox";
import { FEEDBACK_EVENT, postForm } from "./post";

const FACES: Record<Rating, string> = { bad: "🙁", ok: "😐", great: "🙂" };

/** The "Feedback" button on every page and its dialog. Messages land in the admin Inbox. */
export function FeedbackButton() {
  const t = useMessages()?.engage.feedback ?? en.engage.feedback;
  const locale = useLocale();
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState<Rating | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  // The footer has its own "Give feedback" link; the floating button steps aside there so it
  // never covers the footer's links. (The app has a Feedback link in its sidebar; CSS hides the
  // floating button there.)
  const [atFooter, setAtFooter] = useState(false);
  // On a phone the round button would sit on top of the text: it steps aside while the visitor
  // scrolls down to read, and comes back as soon as they scroll up.
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const phone = window.matchMedia("(max-width: 639px)");
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 12) return;
      setReading(phone.matches && y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setAtFooter(Boolean(entry?.isIntersecting)), { rootMargin: "0px 0px -40px 0px" });
    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const open = () => dialog.current?.showModal();
    window.addEventListener(FEEDBACK_EVENT, open);
    return () => window.removeEventListener(FEEDBACK_EVENT, open);
  }, []);

  // The sticker page is printed; the feedback button has no place there.
  if (pathname?.startsWith("/sticker")) return null;

  function close() {
    dialog.current?.close();
    if (state === "sent") {
      setState("idle");
      setRating(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    const result = await postForm("/api/inbox", {
      kind: "feedback",
      rating,
      message: form.get("message"),
      email: form.get("email") || undefined,
      website: form.get("website"),
      page: pathname,
      locale,
    });
    setState(result.ok ? "sent" : "error");
  }

  return (
    <>
      <button type="button" className="feedback-fab" data-hidden={atFooter || reading || undefined} tabIndex={atFooter ? -1 : undefined} onClick={() => dialog.current?.showModal()}>
        <ChatIcon size={18} />
        <span>{t.button}</span>
      </button>
      <dialog ref={dialog} className="feedback-dialog" aria-labelledby="feedback-title" onClose={() => state === "sent" && close()}>
        <button type="button" className="feedback-dialog__close" onClick={close} aria-label={t.close}>×</button>
        {state === "sent" ? (
          <div className="feedback-dialog__done" role="status">
            <span aria-hidden="true">✓</span>
            <p>{t.thanks}</p>
            <button type="button" className="button button--secondary" onClick={close}>{t.close}</button>
          </div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="engage-form">
            <h2 id="feedback-title">{t.title}</h2>
            <p className="engage-form__lead">{t.lead}</p>
            <fieldset className="feedback-faces">
              <legend>{t.ratingLabel}</legend>
              {RATINGS.map((value) => (
                <button key={value} type="button" aria-pressed={rating === value} onClick={() => setRating(rating === value ? null : value)}>
                  <span aria-hidden="true">{FACES[value]}</span>
                  {t.ratings[value]}
                </button>
              ))}
            </fieldset>
            <label>
              {t.messageLabel}
              <textarea name="message" rows={4} maxLength={4000} placeholder={t.messagePlaceholder} required={!rating} />
            </label>
            <label>
              {t.emailLabel}
              <input name="email" type="email" maxLength={254} autoComplete="email" />
            </label>
            {/* Left empty by people; bots fill it in. */}
            <input name="website" className="engage-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            {state === "error" && <p className="engage-form__error" role="alert">{t.error}</p>}
            <button className="button button--primary" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
          </form>
        )}
      </dialog>
    </>
  );
}
