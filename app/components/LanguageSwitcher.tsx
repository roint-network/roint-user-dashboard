"use client";

import { useEffect, useRef, useState } from "react";
import { LOCALE_COOKIE, LOCALES, localizePath, stripLocale, type Locale } from "@/app/i18n/config";
import { useLocale, useMessages } from "@/app/i18n/client";

/** Remember the choice (the proxy then serves unprefixed URLs in it) and open this page in it. */
export function switchLocale(code: Locale, pathname: string) {
  document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
  window.location.assign(localizePath(stripLocale(pathname), code) + window.location.search + window.location.hash);
}

const GlobeIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
  </svg>
);

/** The language menu in the header: native names, current one checked. */
export function LanguageSwitcher() {
  const locale = useLocale();
  const label = useMessages()?.nav.language ?? "Language";
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="lang" ref={root}>
      <button type="button" className="icon-button lang__button" aria-haspopup="menu" aria-expanded={open} aria-label={`${label}: ${LOCALES.find((item) => item.code === locale)?.name}`} onClick={() => setOpen(!open)}>
        <GlobeIcon />
        <span className="lang__code">{locale.toUpperCase()}</span>
      </button>
      {open && (
        <ul className="lang__menu" role="menu" aria-label={label}>
          {LOCALES.map((item) => (
            <li key={item.code} role="none">
              <button type="button" role="menuitemradio" aria-checked={item.code === locale} lang={item.hreflang} onClick={() => switchLocale(item.code, window.location.pathname)}>
                <span>{item.name}</span>
                <small>{item.english}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
