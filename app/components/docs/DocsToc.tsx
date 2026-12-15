"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/app/lib/markdown";

/** "On this page", highlighting the section being read. */
export function DocsToc({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(headings[0]?.id);

  useEffect(() => {
    const targets = headings.map((heading) => document.getElementById(heading.id)).filter((element): element is HTMLElement => element !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;
  return (
    <nav className="dx-toc" aria-label="On this page">
      <p>On this page</p>
      <ul>
        {headings.filter((heading) => heading.level < 4).map((heading) => (
          <li key={heading.id} data-level={heading.level}>
            <a href={`#${heading.id}`} aria-current={active === heading.id ? "location" : undefined}>{heading.text}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
