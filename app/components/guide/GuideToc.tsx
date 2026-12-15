"use client";

import { useEffect, useState } from "react";

/** The sticky chapter list: highlights the chapter in view. */
export function GuideToc({ label, chapters, parts }: { label: string; chapters: { id: string; title: string }[]; parts: { start: number; title: string }[] }) {
  const [active, setActive] = useState(chapters[0]?.id ?? "");

  useEffect(() => {
    const sections = chapters.map((chapter) => document.getElementById(chapter.id)).filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [chapters]);

  return (
    <nav className="guide-toc" aria-label={label}>
      <p>{label}</p>
      <ol>
        {chapters.map((chapter, index) => (
          <li key={chapter.id}>
            {parts.find((part) => part.start === index) && <small className="guide-toc__part">{parts.find((part) => part.start === index)!.title}</small>}
            <a href={`#${chapter.id}`} aria-current={active === chapter.id ? "true" : undefined}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {chapter.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
