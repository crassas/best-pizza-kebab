import { ExternalLink, Navigation, ShieldCheck } from "lucide-react";
import { HoursBlock } from "@/components/site/hours";
import { CheckeredRibbon } from "@/components/site/marquee-banner";
import { useI18n } from "@/lib/i18n";
import { maps, restaurant } from "@/lib/restaurant";
import { useRestaurantData } from "@/lib/restaurant-context";
import { trackEvent } from "@/lib/analytics";

export function Location() {
  const { lang } = useI18n();
  const { settings } = useRestaurantData();
  const isPt = lang === "pt";
  const links = settings.deliveryLinks;
  const address =
    links.address ||
    `${restaurant.address.street}, ${restaurant.address.postalCode} ${restaurant.address.locality}`;
  const mapUrl = links.googleMaps || maps.directions;

  return (
    <section
      id="local"
      className="local-section scroll-mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden text-cream [content-visibility:auto] [contain-intrinsic-size:520px]"
    >
      <CheckeredRibbon height="h-1.5 sm:h-3" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="local-glass relative overflow-hidden p-5 sm:p-7">
            <h2 className="local-title font-display text-4xl uppercase leading-[0.92] tracking-tight sm:text-5xl">
              {isPt ? "Agora vê o caminho." : "Now check the route."}
            </h2>

            <p className="local-lede mt-3 max-w-2xl text-sm font-medium leading-relaxed sm:text-base">
              {isPt
                ? "Estamos na Rua de São Roque da Lameira 2346, no eixo São Roque–Cartes, perto do Parque de São Roque e de São Rock Climbing. As linhas STCP 401, 700, 800, 801, 806, 7M e 9M servem esta zona; confirma eventuais alterações de percurso na STCP."
                : "We are at Rua de São Roque da Lameira 2346, on the São Roque–Cartes axis, near Parque de São Roque and São Rock Climbing. STCP lines 401, 700, 800, 801, 806, 7M and 9M serve this area; check STCP for temporary route changes."}
            </p>

            <div className="local-address mt-5 p-4">
              <p className="local-kicker text-[11px]">
                {isPt ? "MORADA" : "ADDRESS"}
              </p>
              <p className="mt-1.5 font-display text-2xl uppercase tracking-wide text-[#FFF4DC]">
                {address}
              </p>
              <div className="local-selo mt-3 text-[11px]">
                <ShieldCheck className="size-3.5" />
                {isPt ? "Opções Halal" : "Halal Options"}
              </div>
              <p className="local-places mt-3 text-xs leading-relaxed">
                {isPt ? (
                  <>Parque de São Roque · Cartes · Falcão · Corujeira · <a href="/kebab-sao-roque-lameira/" className="underline underline-offset-2">Guia hiperlocal de São Roque</a></>
                ) : (
                  <>Parque de São Roque · Cartes · Falcão · Corujeira · <a href="/kebab-sao-roque-lameira/" className="underline underline-offset-2">São Roque local guide</a></>
                )}
              </p>
            </div>

            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("directions_click", { from: "post_order_single_cta" })}
              className="as-link local-maps mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-black uppercase tracking-wider"
            >
              <Navigation className="size-4" />
              {isPt ? "Ver caminho no Google Maps" : "Open route in Google Maps"}
              <ExternalLink className="size-4" />
            </a>
          </article>

          <article id="horario" className="local-glass p-5 sm:p-6" tabIndex={-1}>
            <HoursBlock />
          </article>
        </div>
      </div>
    </section>
  );
}
