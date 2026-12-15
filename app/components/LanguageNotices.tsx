"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { switchLocale } from "@/app/components/LanguageSwitcher";
import { format, isTranslatedPath, LOCALE_COOKIE, LOCALES, localeInfo, stripLocale, type Locale } from "@/app/i18n/config";
import { useLocale, useMessages } from "@/app/i18n/client";

// Translation fixes come in through the contact form until the site repository is public.
const TRANSLATING = "/contact";

/** The visitor's preferred supported language, if they haven't chosen one yet (client only). */
function suggestedLocale(): Locale | null {
  if (document.cookie.split("; ").some((item) => item.startsWith(`${LOCALE_COOKIE}=`))) return null;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split("-")[0];
    const match = LOCALES.find((locale) => locale.code === base);
    if (match) return match.code;
  }
  return null;
}
const noSubscribe = () => () => {};

/**
 * Two quiet banners instead of automatic redirects (which confuse search engines and annoy
 * travellers): on untranslated pages, say the content is in English; and if the browser prefers
 * another supported language, offer it once.
 */
export function LanguageNotices() {
  const locale = useLocale();
  const t = useMessages()?.i18n;
  const pathname = usePathname();
  const suggestion = useSyncExternalStore(noSubscribe, suggestedLocale, () => null);
  if (!t) return null;
  const bare = stripLocale(pathname);

  if (locale !== "en" && !isTranslatedPath(bare)) {
    return (
      <p className="lang-notice" role="note">
        {format(t.notTranslated, { language: localeInfo(locale).name })}{" "}
        <a href={`/${locale}${TRANSLATING}`}>{t.helpTranslate} →</a>
      </p>
    );
  }
  // Offer a language only on English pages: someone who opened /ja/… already chose.
  if (locale === "en" && suggestion && suggestion !== "en") {
    const target = localeInfo(suggestion);
    // Shown in the suggested language, since that's the one the visitor reads.
    return (
      <div className="lang-notice lang-notice--suggest" lang={target.hreflang}>
        <span>{SUGGEST[suggestion].text}</span>
        <button type="button" className="button button--primary button--small" onClick={() => switchLocale(suggestion, pathname)}>{SUGGEST[suggestion].action}</button>
        <button
          type="button"
          className="button button--secondary button--small"
          onClick={() => { document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`; window.location.reload(); }}
        >
          {SUGGEST[suggestion].dismiss}
        </button>
      </div>
    );
  }
  return null;
}

/** The offer in each language itself (a visitor who reads Japanese may not read English). */
const SUGGEST: Record<Locale, { text: string; action: string; dismiss: string }> = {
  en: { text: "ROInt.network is available in English.", action: "Switch to English", dismiss: "No thanks" },
  zh: { text: "ROInt.network 提供简体中文版本。", action: "切换到简体中文", dismiss: "不用了" },
  ja: { text: "ROInt.network は日本語でもご覧いただけます。", action: "日本語に切り替える", dismiss: "今はしない" },
  ko: { text: "ROInt.network를 한국어로 볼 수 있습니다.", action: "한국어로 전환", dismiss: "괜찮습니다" },
  es: { text: "ROInt.network está disponible en español.", action: "Cambiar a español", dismiss: "No, gracias" },
  fr: { text: "ROInt.network est disponible en français.", action: "Passer en français", dismiss: "Non merci" },
  pt: { text: "A ROInt.network está disponível em português.", action: "Mudar para português", dismiss: "Não, obrigado" },
  tr: { text: "ROInt.network Türkçe olarak da kullanılabilir.", action: "Türkçeye geç", dismiss: "Hayır, teşekkürler" },
  th: { text: "ROInt.network มีภาษาไทยให้ใช้งาน", action: "เปลี่ยนเป็นภาษาไทย", dismiss: "ไม่เป็นไร" },
};
