import { useState } from "react";
import { Price, formatEuro } from "@/components/site/price";
import {
  Phone,
  MapPin,
  UtensilsCrossed,
  Flame,
  Star,
  ShoppingBag,
  ArrowRight,
  ArrowDown,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from "motion/react";
import { SITE_REVIEWS } from "@/components/site/reviews";
import { useCartStore } from "@/lib/cart-store";
import { useI18n } from "@/lib/i18n";
import { ALL_DISHES, restaurant } from "@/lib/restaurant";
import { getManagedLiveStatus, useRestaurantData } from "@/lib/restaurant-context";
import { scrollToElement } from "@/lib/scroll";
import { trackEvent } from "@/lib/analytics";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { getInquiryWhatsAppUrl, type InquiryTopic } from "@/lib/whatsapp-inquiry";

type SignatureDish = { id: string; tag: string; image: string; sizeId?: string };

const SIGNATURE_DISHES: SignatureDish[] = [
  { id: "durum", tag: "DURUM KEBAB", image: "/images/uploaded/durum_kebab.png" },
  { id: "special-kebab", tag: "PIZZA", image: "/images/optimized/05_pizza.webp", sizeId: "small" },
  { id: "doner-mix-box", tag: "DONER MIX BOX", image: "/images/menu-optimized/uploaded/doner_box.webp" },
  { id: "crispy-chicken-burger", tag: "BURGER", image: "/images/menu-optimized/food/burger.webp" },
  { id: "doner-falafel", tag: "FALAFEL", image: "/images/real/real-falafel.webp" },
];

const QUICK_QUESTIONS: { topic: InquiryTopic; pt: string; en: string }[] = [
  { topic: "burgers", pt: "Têm burgers?", en: "Got burgers?" },
  { topic: "kebab", pt: "O que leva o kebab?", en: "What's in the kebab?" },
  { topic: "takeaway", pt: "Posso encomendar?", en: "Can I order pickup?" },
];

export function Hero() {
  const { lang, t } = useI18n();
  const { addItem, setOpen } = useCartStore();
  const cartCount = useCartStore((s) => s.items.reduce((n, item) => n + item.quantity, 0));
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  // Fundo de pontos com parallax suave: dá profundidade sem competir com o conteúdo.
  const dotsY = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const {
    settings,
    getDishPrice,
    getDishSizePrice,
    getDishName,
    getDishDescription,
    getDishImage,
    isDishAvailable,
  } = useRestaurantData();
  const [activeIndex, setActiveIndex] = useState(0);
  const isPt = lang === "pt";
  const live = getManagedLiveStatus(settings.openingHours);
  const links = settings.deliveryLinks;
  const quickDish = ALL_DISHES.find((item) => item.id === "durum");
  const quickPrice = quickDish && isDishAvailable(quickDish.id)
    ? getDishPrice(quickDish.id, quickDish.price)
    : null;
  const showQuickDish = quickDish && quickPrice !== null && quickPrice > 0;

  const signature = SIGNATURE_DISHES[activeIndex];
  const dish = ALL_DISHES.find((item) => item.id === signature.id) ?? ALL_DISHES[0];
  const size = signature.sizeId
    ? dish?.sizes?.find((item) => item.id === signature.sizeId)
    : undefined;
  const price = dish
    ? size
      ? getDishSizePrice(dish.id, size.id, size.price)
      : getDishPrice(dish.id, dish.price)
    : null;
  const name = dish ? getDishName(dish.id, dish.name) : { pt: signature.tag, en: signature.tag };
  const description = dish ? getDishDescription(dish.id, dish.description) : undefined;
  const image = dish ? getDishImage(dish.id, signature.image) || signature.image : signature.image;
  const available = dish ? isDishAvailable(dish.id) : false;

  const addActive = () => {
    if (!dish || !available || settings.isOnlineOrderingPaused || price === null) return;
    addItem({
      id: dish.id,
      name: name[lang],
      sizeName: size ? t(size.label) : undefined,
      price,
    });
    trackEvent("add_to_cart", { item: dish.id, from: "hero_showcase", price });
  };

  return (
    <section
      id="topo"
      className="hero-champagne relative overflow-hidden border-b-4 border-black bg-brand-black text-cream"
    >
      <motion.div
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: dotsY }}
        className="absolute -inset-y-24 inset-x-0 bg-diner-dots opacity-40 pointer-events-none"
      />
      <div className="hero-shell relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:py-16">
        <p className="hero-meta mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-cream/80">
          <a href="#horario" className="hero-status inline-flex items-center" aria-label={`${t(live.label)} · ${isPt ? "Ver horário" : "View opening hours"}`}>
            <span className={`mr-2 inline-block size-2 rounded-full ${live.isOpen ? "bg-bolt" : "bg-red-500"}`} />
            <span className="hero-locality">Campanhã · </span>{t(live.label)}
          </a>
          <span aria-hidden="true" className="text-cream/30">·</span>
          <a href="#avaliacoes" className="hero-rating inline-flex items-center"><Star className="mr-1 size-3.5 fill-brand-red text-brand-red" />{isPt ? "4,9 · 184 críticas no Google" : "4.9 · 184 Google reviews"}</a>
          <span aria-hidden="true" className="text-cream/30">·</span>
          <span className="hero-halal inline-flex items-center"><ShieldCheck className="mr-1 size-3.5 text-brand-yellow" />Halal</span>
        </p>

        <div className="hero-grid grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="hero-copy lg:col-span-6 flex flex-col items-start">
            <h1 className="hero-title font-display uppercase">
              BEST KEBAB
              <br />
              <span className="hero-title-accent inline-block">
                &amp; PIZZA
              </span>
            </h1>
            <a href="#casa" className="hero-journey" aria-label={isPt ? "Continuar para A casa" : "Continue to The place"}>
              <span className="hero-journey-cue"><ArrowDown className="size-4 shrink-0" aria-hidden="true" />{isPt ? "Explorar a casa" : "Explore the place"}</span>
            </a>
            <p className="hero-lead mt-5 max-w-xl text-lg sm:text-xl font-medium text-cream/90 leading-snug">
              {isPt
                ? "Kebab com carne assada no espeto, vegetais e molho. Porções generosas, doner, durum, falafel e pizzas na Rua de São Roque da Lameira 2346, Campanhã, Porto."
                : "Kebab with spit-roasted meat, vegetables and sauce. Generous portions, doner, durum, falafel and pizza at Rua de São Roque da Lameira 2346, Campanhã, Porto."}
            </p>
            <div className="hero-primary w-full max-w-xl">
              <p className="hero-why md:hidden">{isPt ? "Carne no espeto. Porções generosas." : "Spit-roasted meat. Generous portions."}</p>
              <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <a
                  href="#menu-quick"
                  onClick={(e) => {
                    e.preventDefault();
                    trackEvent("menu_view", { from: "hero_cta" });
                    scrollToElement("menu-quick", 128);
                  }}
                  className="flex items-center justify-center gap-2 rounded-full bg-brand-red px-6 py-3 [&>svg]:-translate-y-px text-base sm:text-lg font-bold tracking-wide text-white shadow-fastfood hover:bg-brand-red-dark"
                >
                  <UtensilsCrossed className="size-5" />
                  {isPt ? "Ver o menu e pedir" : "See the menu and order"}
                </a>
                {(settings.isOnlineOrderingPaused || cartCount > 0) && <button
                  type="button"
                  disabled={settings.isOnlineOrderingPaused}
                  onClick={() => {
                    trackEvent("cart_open", { from: "hero" });
                    setOpen(true);
                  }}
                  className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-md border-3 border-black bg-white px-6 py-3.5 text-base sm:text-lg font-extrabold uppercase tracking-wider text-black shadow-fastfood hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="size-5 text-brand-red" />
                  {settings.isOnlineOrderingPaused
                    ? (isPt ? "Pedidos pausados" : "Orders paused")
                    : cartCount > 0
                      ? (isPt ? `Ver pedido (${cartCount})` : `View order (${cartCount})`)
                      : (isPt ? "Ver pedido" : "View order")}
                </button>}
              </div>
              <nav className="hero-shortcuts" aria-label={isPt ? "Atalhos do menu" : "Menu shortcuts"}>
                {showQuickDish ? (
                  <a className="hero-quick-price" href="#dish-durum" onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                    event.preventDefault();
                    trackEvent("dish_view", { itemId: quickDish.id, from: "hero_quick_price" });
                    window.dispatchEvent(new CustomEvent("select-menu-dish", { detail: quickDish.id }));
                  }}>
                    {getDishName(quickDish.id, quickDish.name)[lang]} · {formatEuro(quickPrice)} € <ArrowDown className="size-3.5" aria-hidden="true" />
                  </a>
                ) : <a href="#especialidades">{isPt ? "Especialidades" : "Specialties"} <ArrowDown className="size-3.5" aria-hidden="true" /></a>}
                <a href="#alergenios" onClick={() => {
                  const panel = document.getElementById("alergenios");
                  if (panel instanceof HTMLDetailsElement) panel.open = true;
                }}>{isPt ? "Alergénios" : "Allergens"} <ArrowDown className="size-3.5" aria-hidden="true" /></a>
              </nav>
            </div>
            <motion.div
              className="hero-actions mt-3 w-full max-w-xl"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="mt-5 text-base font-bold text-cream">
                {isPt ? "Liga, encomenda e levanta na loja — ou passa cá e come aqui." : "Call, order ahead and pick up in store — or just walk in."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a href={`tel:${links.phoneTel || restaurant.phoneTel}`} onClick={() => trackEvent("phone_click", { from: "hero_pickup" })} className="inline-flex items-center gap-2 rounded-full border-2 border-cream/40 px-5 py-2.5 text-base font-bold text-white hover:border-brand-yellow">
                  <Phone className="size-4 text-brand-yellow" />
                  {links.phoneDisplay || restaurant.phoneDisplay}
                </a>
                <a href="https://www.google.com/maps/dir/?api=1&destination=Rua%20de%20S%C3%A3o%20Roque%20da%20Lameira%202346%2C%204350-307%20Porto%2C%20Portugal&destination_place_id=ChIJZwseeQBlJA0RFqu3nPEOAvg" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("directions_click", { from: "hero_pickup" })} className="inline-flex items-center gap-2 rounded-full border-2 border-cream/40 px-5 py-2.5 text-base font-bold text-white hover:border-brand-yellow">
                  <MapPin className="size-4 text-brand-yellow" />
                  {isPt ? "Como chegar" : "Get directions"}
                </a>
              </div>

              {!settings.isOnlineOrderingPaused && (links.bolt || links.uber) && (
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  {links.bolt && (
                    <a
                      href={links.bolt}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("bolt_food_click", { from: "hero_cta" })}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-cream/80 underline decoration-bolt decoration-2 underline-offset-4 hover:text-white"
                    >
                      <span>
                        <span>Bolt Food</span>
                        <small className="text-xs font-black text-bolt">{isPt ? "-30% desde 12 €" : "-30% over €12"}</small>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-bolt" />
                    </a>
                  )}
                  {links.uber && (
                    <a
                      href={links.uber}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("uber_eats_click", { from: "hero_cta" })}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-cream/80 underline decoration-uber decoration-2 underline-offset-4 hover:text-white"
                    >
                      <span>
                        <span>Uber Eats</span>
                        <small className="text-xs font-bold text-cream/60">{isPt ? "Entrega" : "Delivery"}</small>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-uber" />
                    </a>
                  )}
                </div>
              )}

              <figure className="mt-5 flex items-start gap-3 border-l-4 border-brand-yellow pl-3">
                <div className="flex shrink-0 gap-0.5 pt-0.5" aria-label="5/5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className="size-3.5 fill-brand-yellow text-brand-yellow" aria-hidden="true" />
                  ))}
                </div>
                <blockquote className="min-w-0 text-sm leading-snug text-cream/85">
                  <p>&ldquo;{lang === "pt" ? SITE_REVIEWS[1].text : SITE_REVIEWS[1].textEn}&rdquo;</p>
                  <figcaption className="mt-1 text-xs font-bold text-cream/75">— <a href="https://www.google.com/maps/search/?api=1&query=Best%20Kebab%20%26%20Pizza%20Porto&query_place_id=ChIJZwseeQBlJA0RFqu3nPEOAvg" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">{SITE_REVIEWS[1].author}, Google</a></figcaption>
                </blockquote>
              </figure>
            </motion.div>

          </div>

          <div id="especialidades" className="hero-showcase lg:col-span-6" tabIndex={-1}>
            <div className="hero-showcase-panel relative overflow-hidden rounded-xl border-4 border-black bg-surface-card p-4 sm:p-6 shadow-fastfood">
              <div className="mb-4 flex items-center justify-between border-b-2 border-black pb-3">
                <span className="flex items-center gap-2 font-display text-xl uppercase tracking-wider text-white">
                  <Flame className="size-5 text-brand-red" />
                  {isPt ? "Especialidades" : "Specialties"}
                </span>
                <span className="badge-stamp bg-brand-red px-2 py-0.5 text-[11px] text-white">
                  {signature.tag}
                </span>
              </div>
              <div className="cine-soft relative aspect-[16/10] w-full overflow-hidden rounded-2xl">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={signature.id}
                    src={image}
                    alt={name[lang]}
                    width={960}
                    height={720}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="h-full w-full object-cover"
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  />
                </AnimatePresence>
                <div className="absolute left-3 top-3 badge-stamp bg-white px-2.5 py-1 text-[11px] text-brand-red">
                  {isPt ? "DESTAQUE DO MENU" : "MENU PICK"} 
                </div>
                <div className="absolute right-3 top-3 rounded-md border-3 border-black bg-brand-red px-3.5 py-1.5 shadow-fastfood">
                  <span className="font-display text-2xl sm:text-3xl font-black text-white">
                    {price !== null ? <Price value={price} /> : "—"}
                  </span>
                </div>
              </div>
              <h3 className="mt-4 font-display text-2xl sm:text-3xl uppercase tracking-wide text-white">
                {name[lang]}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-muted">{description?.[lang] || ""}</p>
              <button
                type="button"
                onClick={addActive}
                disabled={!available || settings.isOnlineOrderingPaused || price === null}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border-2 border-black bg-brand-red py-3 text-sm font-black uppercase tracking-wider text-white shadow-fastfood hover:bg-brand-red-dark disabled:opacity-50"
              >
                <ShoppingBag className="size-4" />
                {!available
                  ? isPt
                    ? "Esgotado"
                    : "Sold Out"
                  : settings.isOnlineOrderingPaused
                    ? isPt
                      ? "Pedidos Pausados"
                      : "Orders Paused"
                    : `${isPt ? "Adicionar ao Pedido" : "Add to Order"} (${price !== null ? `${formatEuro(price)} €` : "—"})`}
              </button>
              <div className="mt-5 border-t-2 border-line pt-4">
                <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-muted">
                  {isPt ? "Escolha uma especialidade:" : "Choose a specialty:"}
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {SIGNATURE_DISHES.map((item, index) => (
                    <button
                      key={`${item.id}-${item.sizeId || "base"}`}
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      className={`relative aspect-square overflow-hidden rounded border-2 ${activeIndex === index ? "border-brand-red ring-2 ring-brand-red scale-105" : "border-black/60 opacity-60 hover:opacity-100"}`}
                      aria-label={item.tag}
                      aria-pressed={activeIndex === index}
                    >
                      <img src={item.image} alt={`${item.tag} — Best Kebab & Pizza Porto`} width={160} height={160} loading="lazy" decoding="async" fetchPriority="low" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
