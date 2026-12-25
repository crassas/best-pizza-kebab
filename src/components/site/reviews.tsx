import { ArrowUpRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { maps } from "@/lib/restaurant";

// Google Maps, ficha ChIJZwseeQBlJA0RFqu3nPEOAvg, consultada em 24/12/2026.
export const GOOGLE_REVIEW_COUNT = 185;
export const GOOGLE_REVIEWS_URL = "https://www.google.com/maps/search/?api=1&query=Best%20Kebab%20%26%20Pizza%20Porto&query_place_id=ChIJZwseeQBlJA0RFqu3nPEOAvg";

type SiteReview = {
  id: string;
  text: string;
  textEn: string;
  author: string;
  short: string;
  shortEn: string;
  kind: "quote" | "translation" | "summary";
};

// Avaliações reais; Andrii em primeiro, em inglês conforme o original de 25/12/2026.
export const SITE_REVIEWS: SiteReview[] = [
    {
      id: "andrii",
      text: "The best durum in the city! Full of meat, veggies and taste!",
      textEn: "The best durum in the city! Full of meat, veggies and taste!",
      author: "Andrii Veremiienko",
      short: "The best durum in the city!",
      shortEn: "The best durum in the city!",
      kind: "quote",
    },
    {
      id: "cho",
      text: "comemos até ficarmos satisfeitos",
      textEn: "we ate until we were satisfied",
      author: "Cho정현",
      short: "comemos até ficarmos satisfeitos",
      shortEn: "we ate until we were satisfied",
      kind: "translation",
    },
    {
      id: "hugo",
      text: "Comida e atendimento excelentes. O dono é muito gentil e simpático.",
      textEn: "Excellent food and service. The owner is very kind and friendly.",
      author: "Hugo Nicha",
      short: "O dono é muito gentil e simpático.",
      shortEn: "The owner is very kind and friendly.",
      kind: "quote",
    },
    {
      id: "erika",
      text: "Destacou a comida saborosa, o preço justo e o atendimento acolhedor.",
      textEn: "Highlighted tasty food, fair prices and welcoming service.",
      author: "Erika Edwards",
      short: "Comida saborosa, preço justo e atendimento acolhedor.",
      shortEn: "Tasty food, fair prices and welcoming service.",
      kind: "summary",
    },
    {
      id: "kim",
      text: "Elogiou a comida e a simpatia do dono; recomenda a massa com brócolos.",
      textEn: "Praised the food and the owner's kindness; recommends the broccoli pasta.",
      author: "김볼펜",
      short: "Elogiou a comida e a simpatia do dono.",
      shortEn: "Praised the food and the owner's kindness.",
      kind: "summary",
    },
    {
      id: "tetyana",
      text: "Excelente lugar para jantares saborosos e batatas fritas bem temperadas. Atendimento muito simpático, bons preços, ótimo para crianças.",
      textEn: "A great place for tasty dinners and well-seasoned fries. Very friendly service, good prices, great for kids.",
      author: "Tetyana Bilyachenko",
      short: "Atendimento muito simpático, bons preços, ótimo para crianças.",
      shortEn: "Very friendly service, good prices, great for kids.",
      kind: "quote",
    },
];

export function reviewText(review: SiteReview, isPt: boolean, compact = false) {
  const text = compact ? (isPt ? review.short : review.shortEn) : (isPt ? review.text : review.textEn);
  return review.kind === "summary" ? text : `“${text}”`;
}

export function reviewSource(review: SiteReview, isPt: boolean) {
  if (review.kind === "summary") return isPt ? "Google · resumo" : "Google · summary";
  if (review.kind === "translation") return isPt ? "Google · tradução" : "Google · translation";
  return "Google";
}

// Navegação deliberadamente manual: a primeira avaliação não desaparece enquanto se lê.
export function HeroReviews() {
  const { lang } = useI18n();
  const isPt = lang === "pt";
  const [index, setIndex] = useState(0);
  const count = SITE_REVIEWS.length;
  const step = (direction: number) => setIndex(i => (i + direction + count) % count);
  return (
    <section className="hero-review-carousel" aria-label={isPt ? "Avaliações em destaque" : "Featured reviews"} aria-roledescription={isPt ? "carrossel" : "carousel"}>
      <div className="hero-review-slides" aria-live="polite" aria-atomic="true">
        {SITE_REVIEWS.map((review, i) => (
          <div className={`hero-review-copy${i === index ? " is-active" : ""}`} key={review.id} data-review-active={i === index ? "" : undefined} aria-hidden={i !== index}>
            <p className="hero-review-quote">{reviewText(review, isPt, true)}</p>
            <p className="hero-review-byline">
              <span className="hero-review-stars" aria-label={isPt ? "5 de 5 estrelas" : "5 out of 5 stars"}>★★★★★</span>
              <span>{review.author}</span>
              <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" tabIndex={i === index ? undefined : -1}>{reviewSource(review, isPt)}</a>
            </p>
            <span className="sr-only">{isPt ? `Avaliação ${i + 1} de ${count}` : `Review ${i + 1} of ${count}`}</span>
          </div>
        ))}
      </div>
      <div className="hero-review-controls">
        <button type="button" onClick={() => step(-1)} aria-label={isPt ? "Avaliação anterior" : "Previous review"}><ChevronLeft size={16} strokeWidth={1.7} aria-hidden="true" /></button>
        <button type="button" onClick={() => step(1)} aria-label={isPt ? "Próxima avaliação" : "Next review"}><ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" /></button>
      </div>
    </section>
  );
}

export function Reviews() {
  const { t, lang } = useI18n();
  const reviews = SITE_REVIEWS;

  return (
    <section id="avaliacoes" className="scroll-mt-[calc(4rem+env(safe-area-inset-top))] border-t border-line bg-surface px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col">
          <div className="border-l-2 border-orange pl-2 text-xs font-bold uppercase tracking-[0.2em] text-orange">
            {t({ pt: "Avaliações no Google", en: "Google reviews" })}
          </div>
          <h2 className="mt-1 font-display text-2xl text-cream sm:text-3xl">
            {t({ pt: "O que dizem os clientes", en: "What customers say" })}
          </h2>
          <p className="mt-3 max-w-xl text-xs sm:text-sm leading-relaxed text-muted">
            {t({
              pt: "Comida, atendimento e simpatia — algumas opiniões deixadas por quem já passou por cá.",
              en: "Food, service and friendly hospitality — a few comments from people who have already visited us.",
            })}
          </p>

          <div className="mt-6 flex flex-col gap-1 md:mt-8">
            <div className="flex items-center gap-3">
              <span className="text-4xl sm:text-5xl font-display font-bold tracking-tight text-cream">4,9</span>
              <div className="flex flex-col gap-0.5">
                <div className="flex text-orange">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="size-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  {t({ pt: `${GOOGLE_REVIEW_COUNT} avaliações no Google`, en: `${GOOGLE_REVIEW_COUNT} Google reviews` })}
                </p>
              </div>
            </div>
          </div>

          {maps.search && (
            <a
              href={GOOGLE_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-6 inline-flex w-fit items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange transition-colors hover:text-orange-hot md:mt-auto"
            >
              {t({ pt: "Ver todas no Google", en: "View all on Google" })}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="flex flex-col justify-between rounded-xs border border-line bg-bg p-5 sm:p-6"
            >
              <p className="font-serif text-sm sm:text-[15px] italic leading-relaxed text-cream/90">
                {reviewText(review, lang === "pt")}
              </p>
              <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wide text-cream uppercase">{review.author}</p>
                  <p className="text-[11px] font-semibold text-muted">{reviewSource(review, lang === "pt")}</p>
                </div>
                <div className="flex text-orange">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="size-3 fill-current" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
