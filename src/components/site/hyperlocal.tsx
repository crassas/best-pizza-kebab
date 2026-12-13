import { MapPin, Navigation, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { maps } from "@/lib/restaurant";
import { localAreas, localFaq, nearbyLocalAnchors } from "@/lib/local-seo";
import { trackEvent } from "@/lib/analytics";

export function Hyperlocal() {
  const { lang } = useI18n();
  const isPt = lang === "pt";

  return (
    <section
      id="zona"
      className="zona-fusao text-ink [content-visibility:auto] [contain-intrinsic-size:760px]"
      aria-labelledby="zona-title"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-7 lg:grid-cols-[0.82fr_1.18fr]">
          <div className="zona-glass zona-intro">
            <h2 id="zona-title" className="font-display text-4xl uppercase leading-[0.94] tracking-tight sm:text-5xl">
              {isPt ? "Kebab e pizza mesmo na tua zona." : "Kebab and pizza right in your area."}
            </h2>

            <p className="mt-4 max-w-xl text-sm font-semibold leading-relaxed sm:text-base">
              {isPt
                ? "Estamos na Rua de São Roque da Lameira 2346. Para quem pesquisa perto de São Roque, Cartes, Falcão, Cerco ou Corujeira, esta é a referência local do Best Kebab & Pizza em Campanhã."
                : "We are at Rua de São Roque da Lameira 2346. For anyone searching around São Roque, Cartes, Falcão, Cerco or Corujeira, this is the local Best Kebab & Pizza reference in Campanhã."}
            </p>

            <div className="zona-chips mt-5" aria-label={isPt ? "Zonas próximas" : "Nearby areas"}>
              {localAreas.map((area) => (
                <span key={area} className="zona-chip">
                  {area}
                </span>
              ))}
            </div>

            <div className="zona-links mt-5">
              <a
                href={maps.directions}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("directions_click", { from: "hyperlocal" })}
                className="as-link zona-link"
              >
                <Navigation className="size-4" />
                {isPt ? "Traçar rota até São Roque" : "Get directions to São Roque"}
              </a>
              <a href="/kebab-porto/" className="as-link zona-link">
                <Search className="size-4" />
                {isPt ? "Kebab no Porto: guia" : "Kebab in Porto: guide"}
              </a>
              <a href="/pizza-campanha/" className="as-link zona-link">
                <Search className="size-4" />
                {isPt ? "Pizza em Campanhã" : "Pizza in Campanhã"}
              </a>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {nearbyLocalAnchors.map((anchor) => (
              <article key={anchor.name} className="zona-glass zona-place">
                <h3 className="font-display text-2xl uppercase leading-none">{anchor.name}</h3>
                <p className="mt-2 text-sm font-medium leading-relaxed">{anchor.detail[lang]}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="zona-faq mt-9">
          <div className="zona-glass zona-faq-head mb-4">
            <MapPin className="size-5" />
            <h2 className="font-display text-3xl uppercase">
              {isPt ? "Respostas rápidas sobre a zona" : "Quick local answers"}
            </h2>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {localFaq.map((item) => (
              <article key={item.question.pt} className="zona-glass zona-faq-card">
                <h3 className="text-sm font-black leading-snug">{item.question[lang]}</h3>
                <p className="mt-2 text-sm font-medium leading-relaxed">{item.answer[lang]}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
