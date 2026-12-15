"use client";

import { useEffect, useRef } from "react";

// The home hero's background: a slowly drifting, twinkling star field (stars are "nodes" far
// away) and a glow rising from below. Stars take the theme's ink colour, so they read on light
// and dark. Still for reduced motion; paused off-screen and in background tabs.

type Star = { x: number; y: number; r: number; speed: number; phase: number; rate: number; bright: boolean };

const DENSITY = 1 / 4200; // stars per square CSS pixel

export function HeroSky() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: Star[] = [];
    let width = 0;
    let height = 0;
    let color = "242, 245, 249";
    let frame = 0;
    let visible = true;

    const readColor = () => {
      // --ink is the theme's text colour (#rrggbb); fall back to near-white.
      const ink = getComputedStyle(element).getPropertyValue("--ink").trim();
      const hex = /^#([0-9a-f]{6})$/i.exec(ink)?.[1];
      color = hex ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ") : "242, 245, 249";
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(width * height * DENSITY);
      stars = Array.from({ length: count }, () => {
        const bright = Math.random() < 0.08;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: bright ? 1.1 + Math.random() * 0.8 : 0.4 + Math.random() * 0.7,
          speed: 0.02 + Math.random() * 0.06,
          phase: Math.random() * Math.PI * 2,
          rate: 0.6 + Math.random() * 1.6,
          bright,
        };
      });
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      const t = time / 1000;
      for (const star of stars) {
        if (!still) {
          star.y -= star.speed;
          if (star.y < -4) {
            star.y = height + 4;
            star.x = Math.random() * width;
          }
        }
        const twinkle = still ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * star.rate + star.phase));
        context.globalAlpha = (star.bright ? 0.85 : 0.5) * twinkle;
        context.fillStyle = `rgb(${color})`;
        context.beginPath();
        context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        context.fill();
        if (star.bright && twinkle > 0.8) {
          // A small cross flare on the brightest moments.
          context.globalAlpha = (twinkle - 0.8) * 2;
          context.fillRect(star.x - star.r * 3, star.y - 0.25, star.r * 6, 0.5);
          context.fillRect(star.x - 0.25, star.y - star.r * 3, 0.5, star.r * 6);
        }
      }
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!still && !frame && visible && !document.hidden) frame = requestAnimationFrame(loop);
    };

    readColor();
    resize();
    draw(0);
    start();

    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      start();
    });
    observer.observe(element);
    const sized = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    sized.observe(element);
    // The theme toggle flips data-theme on <html>: recolour the stars.
    const themed = new MutationObserver(() => {
      readColor();
      if (still) draw(0);
    });
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
    document.addEventListener("visibilitychange", start);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sized.disconnect();
      themed.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  return (
    <div className="hero-sky" aria-hidden="true">
      <canvas ref={canvas} className="hero-sky__stars" />
      <div className="hero-sky__glow" />
    </div>
  );
}
