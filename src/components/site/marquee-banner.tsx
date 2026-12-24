import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { restaurant } from "@/lib/restaurant";
import { useRestaurantData } from "@/lib/restaurant-context";

interface MarqueeBannerProps {
  variant?: "red" | "white" | "yellow" | "dark";
  speed?: "normal" | "fast" | "reverse";
  className?: string;
  isTopBanner?: boolean;
}

export function MarqueeBanner({
  variant = "red",
  speed = "normal",
  className = "",
  isTopBanner = false,
}: MarqueeBannerProps) {
  const { lang } = useI18n();
  const { settings, activePromotions } = useRestaurantData();
  const isPt = lang === "pt";
  const [paused, setPaused] = useState(false);

  // A faixa da casa existe sem promoção, mas o dono mantém o interruptor.
  if (!isTopBanner || settings.tickerActive === false) return null;

  const promoPhrases = (activePromotions || [])
    .filter((promotion) => promotion.locations.includes("ticker"))
    .map((promotion) =>
      isPt
        ? `${promotion.messagePt.toUpperCase()}`
        : `${promotion.messageEn.toUpperCase()}`,
    );

  const customMessages = (settings.tickerMessages || [])
    .filter((message) => message.active)
    .map((message) => (isPt ? message.textPt : message.textEn));

  const defaults = isPt
    ? [
        "🥙 DONER KEBAB • DURUM • FALAFEL",
        "OPÇÕES HALAL",
        "🍕 PIZZAS • HAMBÚRGUERES • FRANGO & SNACKS",
        "🍝 MASSAS • COMIDA INDIANA • PRATOS ASIÁTICOS",
        "🍽️ PRATOS DE KEBAB • FALAFEL",
        "🍟 BATATAS • EXTRAS • BEBIDAS",
        "TAKEAWAY • BOLT FOOD • UBER EATS",
        "📍 SÃO ROQUE DA LAMEIRA 2346",
        `📞 ${settings.deliveryLinks.phoneDisplay || restaurant.phoneDisplay}`,
      ]
    : [
        "🥙 DONER KEBAB • DURUM • FALAFEL",
        "HALAL OPTIONS",
        "🍕 PIZZA • BURGERS • CHICKEN & SNACKS",
        "🍝 PASTA • INDIAN DISHES • ASIAN DISHES",
        "🍽️ KEBAB PLATES • FALAFEL",
        "🍟 FRIES • EXTRAS • DRINKS",
        "TAKEAWAY • BOLT FOOD • UBER EATS",
        "📍 SÃO ROQUE DA LAMEIRA 2346",
        `📞 ${settings.deliveryLinks.phoneDisplay || restaurant.phoneDisplay}`,
      ];

  const slogan = isPt ? "Este super kebab tem o poder de te salvar da fome." : "This super kebab has the power to save you from hunger.";
  const isSlogan = (phrase: string) => phrase.trim().toLowerCase() === slogan.toLowerCase();
  // Sem promoção ativa, não reativar antigas ofertas da faixa predefinida.
  const promotionalMessages = promoPhrases.length
    ? [...promoPhrases, ...(customMessages.length ? customMessages : defaults)]
    : [];
  const phrases = settings.isOnlineOrderingPaused
    ? [isPt ? settings.pausedNoticePt : settings.pausedNoticeEn]
    : [slogan, ...promotionalMessages.filter((phrase) => !isSlogan(phrase))];
  const renderPhrase = (phrase: string) => isSlogan(phrase) ? (
    <span className="font-sans font-bold normal-case tracking-normal">
      {isPt ? "Este " : "This "}<strong className="inline-block rounded-[3px] bg-brand-black px-1.5 py-px font-black text-brand-yellow-light shadow-[1px_1px_0_rgba(54,34,10,0.28)]">super kebab</strong>{isPt ? " tem o poder de te salvar da fome." : " has the power to save you from hunger."}
    </span>
  ) : phrase;
  const bg = {
    red: "bg-brand-red text-brand-black border-y border-black/40 font-extrabold tracking-wider",
    white: "bg-white text-brand-red border-y-2 border-brand-red font-extrabold tracking-wider",
    yellow: "bg-brand-yellow text-black border-y-2 border-black font-extrabold",
    dark: "bg-brand-black text-white border-y-2 border-brand-red font-bold",
  }[variant];
  const anim = {
    normal: "animate-marquee",
    fast: "animate-marquee-fast",
    reverse: "animate-marquee-reverse",
  }[speed];

  return (
    <div data-house-banner className={`relative w-full overflow-hidden ${bg} ${className}`}>
      {/* Uma leitura estática em modo de movimento reduzido, sem texto cortado. */}
      <div className={`hidden motion-reduce:block px-3 py-1 text-center text-xs sm:text-sm leading-5 ${phrases.length > 1 ? "overflow-x-auto whitespace-nowrap" : ""}`} tabIndex={phrases.length > 1 ? 0 : undefined}>
        {phrases.map((phrase, index) => <span key={index} className="inline">{index > 0 && " · "}{renderPhrase(phrase)}</span>)}
      </div>
      <div className="relative flex min-h-8 items-center motion-reduce:hidden">
        <p className="sr-only">{phrases.join(" · ")}</p>
        <div className="min-w-0 flex-1 overflow-hidden" aria-hidden="true">
          <div data-banner-track className={anim} style={{ animationPlayState: paused ? "paused" : "running" }}>
            {[0, 1].map((copyIndex) => (
              <div key={copyIndex} className="flex min-w-[100vw] shrink-0 items-center justify-around gap-8 px-3">
                {(phrases.length === 1 ? [phrases[0], phrases[0]] : phrases).map((phrase, index) => (
                  <span key={index} className="flex shrink-0 items-center gap-6 text-[13px] sm:text-sm font-display tracking-wider uppercase whitespace-nowrap">
                    {renderPhrase(phrase)}
                    <span className="inline-block size-1.5 rotate-45 bg-current opacity-65" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <button type="button" className="flex min-h-8 w-8 shrink-0 items-center justify-center border-l border-black/25 bg-transparent text-brand-black focus-visible:outline-black" onClick={() => setPaused(!paused)} aria-label={isPt ? (paused ? "Retomar faixa" : "Pausar faixa") : (paused ? "Resume banner" : "Pause banner")}>
          {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

export function CheckeredRibbon({ height = "h-1 sm:h-4" }: { height?: string }) {
  // Visual suave: a faixa aos quadrados sai; a função fica para não partir os imports.
  if (height) return null;
  return (
    <div
      className={`w-full ${height} checker-red-white border-y border-black/80 shadow-xs`}
      aria-hidden="true"
    />
  );
}
