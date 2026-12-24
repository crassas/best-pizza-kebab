import { useEffect, useRef, useState, type TouchEvent } from "react";
import { Star, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { CheckeredRibbon } from "@/components/site/marquee-banner";
import { SITE_REVIEWS, GOOGLE_REVIEW_COUNT, GOOGLE_REVIEWS_URL, reviewText, reviewSource } from "@/components/site/reviews";
import { maps } from "@/lib/restaurant";

const AUTO_ADVANCE_MS = 5000;
const SWIPE_MIN_PX = 40;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function FiveGuysWall() {
  const { lang } = useI18n();
  const isPt = lang === "pt";

  const reviews = SITE_REVIEWS;
  const count = reviews.length;
  const reducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Auto-advance: one timer per slide, cleared on change, pause, or unmount.
  // só começa a rodar quando a secção aparece no ecrã (assim a primeira avaliação também se lê)
  const boxRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Respeita a preferência de movimento reduzido: apenas navegação manual.
  useEffect(() => {
    if (count < 2 || paused || reducedMotion || !inView) return;
    const id = window.setTimeout(() => {
      setIndex((i) => (i + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(id);
  }, [index, count, paused, reducedMotion, inView]);

  const onTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start === null || count < 2) return;
    const dx = (e.changedTouches[0]?.clientX ?? start) - start;
    if (dx <= -SWIPE_MIN_PX) setIndex((i) => (i + 1) % count);
    else if (dx >= SWIPE_MIN_PX) setIndex((i) => (i - 1 + count) % count);
  };

  return (
    <section
      id="avaliacoes"
      ref={boxRef}
      className="av-section relative overflow-hidden py-10 sm:py-12 [content-visibility:auto] [contain-intrinsic-size:420px]"
    >
      <div className="absolute inset-x-0 top-0">
        <CheckeredRibbon height="h-1 sm:h-3" />
      </div>

      <div className="av-content relative z-10 mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h2 className="av-title font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl">
            {isPt ? "As nossas avaliações no Google" : "Our Google reviews"}
          </h2>

          <div className="av-plate mt-6 flex items-center gap-3 px-5 py-3">
            <div className="av-stars flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="size-4 sm:size-5" fill="currentColor" stroke="none" />
              ))}
            </div>
            <div className="av-plate-text flex flex-col items-start pl-3">
              <span className="av-score font-display text-2xl leading-none sm:text-3xl">4.9 / 5.0</span>
              <span className="av-caption mt-1">{GOOGLE_REVIEW_COUNT} {isPt ? "avaliações no Google" : "Google reviews"}</span>
            </div>
          </div>

          <div
            className="av-card mt-6 w-full px-5 py-6 sm:px-8 sm:py-7"
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setPaused(true); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setPaused(false); }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div className="av-slides">
              {reviews.map((review, i) => {
                const active = i === index;
                return (
                  <figure
                    key={review.id}
                    className={`av-slide flex flex-col items-center${active ? " is-active" : ""}`}
                    aria-hidden={!active}
                  >
                    <div className="av-slide-stars flex" aria-hidden="true">
                      {[...Array(5)].map((_, s) => (
                        <Star key={s} className="size-3.5" fill="currentColor" stroke="none" />
                      ))}
                    </div>
                    <blockquote className="av-quote mt-3">
                      <p>{reviewText(review, isPt)}</p>
                    </blockquote>
                    <figcaption className="av-author mt-4">
                      — {review.author}, {reviewSource(review, isPt)}
                    </figcaption>
                  </figure>
                );
              })}
            </div>

            {count > 1 && (
              <div className="av-dots mt-6 flex items-center justify-center gap-2">
                {reviews.map((review, i) => (
                  <button
                    key={review.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={isPt ? `Avaliação ${i + 1} de ${count}` : `Review ${i + 1} of ${count}`}
                    aria-current={i === index ? "true" : undefined}
                    className={`av-dot${i === index ? " is-active" : ""}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="av-links mt-5 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <a
              href={GOOGLE_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="av-link inline-flex items-center gap-1.5"
            >
              {isPt ? "Ler avaliações" : "Read reviews"}
              <ExternalLink className="size-3.5" />
            </a>
            <a
              href={maps.writeReview}
              target="_blank"
              rel="noopener noreferrer"
              className="av-link inline-flex items-center gap-1.5"
            >
              {isPt ? "Deixar uma avaliação" : "Leave a review"}
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
