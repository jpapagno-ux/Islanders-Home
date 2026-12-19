"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cldFill, cldFillSrcSet } from "@/lib/cloudinary";
import type { Photo } from "@/lib/content/sample";

/**
 * Property hero: up to four photographs shown clean, with no colour wash. Swipe,
 * use the arrows, or let it advance on its own. Each frame is cropped around the
 * photograph's focal point: tall on phones, wide on larger screens.
 */
export function HeroSlider({ photos, label }: { photos: Photo[]; label: string }) {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = photos.length;

  const go = useCallback(
    (to: number) => {
      const el = rail.current;
      if (!el || !count) return;
      const next = ((to % count) + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    },
    [count],
  );

  // Keep the dots in step with swipes.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Advance every six seconds unless the visitor is interacting or prefers no motion.
  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => go(index + 1), 6000);
    return () => window.clearInterval(t);
  }, [paused, count, index, go]);

  const arrow =
    "absolute top-1/2 z-10 hidden h-[52px] w-[52px] -translate-y-1/2 cursor-pointer items-center justify-center bg-paper/90 text-[20px] text-ocean hover:bg-paper sm:flex";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className="relative bg-sand"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div ref={rail} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {photos.map((ph, n) => (
          <div
            key={ph.publicId}
            role="group"
            aria-roledescription="slide"
            aria-label={`${n + 1} of ${count}`}
            className="relative aspect-[4/5] max-h-[82vh] w-full shrink-0 snap-start sm:aspect-[16/9]"
          >
            <picture>
              <source media="(max-width: 639px)" srcSet={cldFillSrcSet(ph.publicId, "4:5", [480, 768, 1024])} sizes="100vw" />
              <source srcSet={cldFillSrcSet(ph.publicId, "16:9", [1024, 1600, 2400])} sizes="100vw" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cldFill(ph.publicId, 1600, "16:9")}
                alt={ph.alt}
                loading={n === 0 ? "eager" : "lazy"}
                fetchPriority={n === 0 ? "high" : undefined}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </picture>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button type="button" aria-label="Previous photograph" className={`${arrow} left-4`} onClick={() => go(index - 1)}>
            ←
          </button>
          <button type="button" aria-label="Next photograph" className={`${arrow} right-4`} onClick={() => go(index + 1)}>
            →
          </button>
          <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-2">
            {photos.map((ph, n) => (
              <button
                key={ph.publicId}
                type="button"
                aria-label={`Show photograph ${n + 1}`}
                aria-current={n === index}
                onClick={() => go(n)}
                className={`h-[10px] w-[10px] cursor-pointer rounded-full border border-paper shadow-[0_0_0_1px_rgba(0,0,0,0.25)] ${n === index ? "bg-paper" : "bg-paper/30"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
