import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Price, formatEuro } from "@/components/site/price";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowLeft, ArrowRight, Check, CupSoda, Leaf, Plus, Search, Soup, UtensilsCrossed, Wine, X } from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { useI18n } from "@/lib/i18n";
import { useRestaurantData } from "@/lib/restaurant-context";
import {
  ALLERGEN_IDS,
  ALLERGEN_LABELS,
  getCategoryAnchor,
  menu,
  type MenuCategory,
  type MenuItem,
} from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { scrollToElement } from "@/lib/scroll";

const CATEGORY_IMAGES: Partial<Record<string, string>> = {
  kebabs: "/images/optimized/06_kebab_batatas-thumb.webp",
  burgers: "/images/uploaded/hmm_burger.webp",
  chicken: "/images/uploaded/palitos_de_frango_com_fritas_e_refrigerante.webp",
  dishes: "/images/optimized/07_kebab_prato_agua-thumb.webp",
  indian: "/images/uploaded/samosa_simple.jpg",
  pasta: "/images/categories/massas-asiatico.webp",
  drinks: "/images/categories/bebidas.webp",
  beers: "/images/categories/cervejas-vinhos.webp",
  pizza: "/images/optimized/05_pizza-thumb.webp",
  pizzas: "/images/optimized/05_pizza-thumb.webp",
  extras: "/images/uploaded/samosa_snack.jpg",
};

const CATEGORY_FALLBACK_ICONS = {
  pasta: Soup,
  drinks: CupSoda,
  beers: Wine,
} as const;

const visibleMenu = menu.filter((c) => c.items.length > 0);

function optimizedMenuImage(src?: string) {
  if (!src) return undefined;
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith("/images/optimized/") || src.startsWith("/images/menu-optimized/") || src.startsWith("/images/real/")) return src;
  if (src.startsWith("/images/uploaded/")) {
    const relative = src.slice("/images/uploaded/".length).replace(/\.[^.]+$/, ".webp");
    return `/images/menu-optimized/uploaded/${relative}`;
  }
  if (src.startsWith("/food/")) {
    const relative = src.slice("/food/".length).replace(/\.[^.]+$/, ".webp");
    return `/images/menu-optimized/food/${relative}`;
  }
  return src;
}

// Entrada da grelha de categorias: as tiles sobem em sequência quando a secção entra no ecrã.
const categoryGridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
const categoryTileVariants: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

export function MenuSection() {
  const { lang, t } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const isPt = lang === "pt";
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const categoriesNavRef = useRef<HTMLDivElement | null>(null);
  const overviewRef = useRef<HTMLDivElement | null>(null);
  const overviewPosition = useRef(0);
  const lastCategory = useRef<string | null>(null);
  const [navigation, setNavigation] = useState<{ categoryId: string; returnTo: string | null; dishId?: string } | null>(null);
  const reduceMotion = useReducedMotion();

  const clearSearch = useCallback(() => {
    setSearch("");
  }, []);

  const handleSelect = useCallback((categoryId: string, navigate = true, dishId?: string) => {
    const returnTo = lastCategory.current;
    if (categoryId !== "all") {
      if (overviewRef.current) overviewPosition.current = overviewRef.current.scrollLeft;
      lastCategory.current = categoryId;
    }
    clearSearch();
    if (categoryId === "all") setVegOnly(false);
    setSelectedCategory(categoryId);
    if (navigate) setNavigation({ categoryId, returnTo, dishId });
    else setNavigation(null);
  }, [clearSearch]);

  // One native transition after React has mounted the chosen panel.
  useEffect(() => {
    if (!navigation) return;
    const frame = requestAnimationFrame(() => {
      const strip = document.querySelector<HTMLElement>(".menu-strip");
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      const offset = mobile ? Math.max(60, (strip?.getBoundingClientRect().height ?? 46) + 12) : 128;
      if (navigation.dishId) {
        const card = document.getElementById(`dish-${navigation.dishId}`);
        if (card) {
          card.querySelector<HTMLElement>("h4")?.focus({ preventScroll: true });
          // One native operation also positions the horizontal rail on mobile.
          card.scrollIntoView({ block: "start", inline: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        }
        return;
      }
      if (navigation.categoryId === "all") {
        if (overviewRef.current) overviewRef.current.scrollLeft = overviewPosition.current;
        const tile = navigation.returnTo && Array.from(overviewRef.current?.querySelectorAll<HTMLButtonElement>("[data-menu-category]") ?? []).find((button) => button.dataset.menuCategory === navigation.returnTo);
        tile && tile.focus({ preventScroll: true });
        scrollToElement("menu-quick", offset);
      } else {
        const panel = document.getElementById(getCategoryAnchor(navigation.categoryId));
        panel?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
        scrollToElement("menu-selection", offset);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [navigation]);

  useEffect(() => {
    const scrollToCategory = (catId: string, navigate = false) => {
      if (!catId || catId === "all" || catId === "menu-categories" || catId === "menu-quick") return handleSelect("all", Boolean(catId) && navigate);
      const clean = catId.startsWith("menu-") ? catId.slice(5) : catId;
      const matched = clean === "pizzas" ? "pizza" : clean;
      if (visibleMenu.some((c) => c.id === matched)) {
        setVegOnly(false);
        handleSelect(matched, navigate);
      }
    };
    const selectDish = (dishId: string) => {
      const category = visibleMenu.find((c) => c.items.some((item) => item.id === dishId));
      if (!category) return;
      setVegOnly(false);
      handleSelect(category.id, true, dishId);
    };
    const customDish = (e: Event) => {
      const detail = (e as CustomEvent<unknown>).detail;
      if (typeof detail === "string") selectDish(detail);
    };
    const custom = (e: Event) => {
      const detail = (e as CustomEvent<string | { categoryId: string; navigate: boolean }>).detail;
      if (typeof detail === "string") scrollToCategory(detail);
      else if (detail && typeof detail.categoryId === "string") scrollToCategory(detail.categoryId, detail.navigate);
    };
    const hash = () => {
      const id = window.location.hash.slice(1);
      if (id.startsWith("dish-")) {
        selectDish(id.slice(5));
        return;
      }
      if (id === "alergenios") {
        const panel = document.getElementById(id);
        if (panel instanceof HTMLDetailsElement) panel.open = true;
      }
      scrollToCategory(id, true);
    };
    window.addEventListener("select-menu-category", custom);
    window.addEventListener("select-menu-dish", customDish);
    window.addEventListener("hashchange", hash);
    const initialHash = window.location.hash ? window.setTimeout(hash, 100) : undefined;
    return () => {
      window.removeEventListener("select-menu-category", custom);
      window.removeEventListener("select-menu-dish", customDish);
      window.removeEventListener("hashchange", hash);
      if (initialHash !== undefined) window.clearTimeout(initialHash);
    };
  }, [handleSelect]);

  useEffect(() => {
    const scroller = categoriesNavRef.current;
    const chip = chipRefs.current[selectedCategory];
    if (!scroller || !chip) return;
    const left = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? "auto" : "smooth" });
  }, [selectedCategory, reduceMotion]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result: MenuCategory[] = [];
    for (const cat of visibleMenu) {
      const catMatches = q ? cat.label.pt.toLowerCase().includes(q) || cat.label.en.toLowerCase().includes(q) : false;
      const items = cat.items.filter((item) => {
        if (vegOnly && !item.vegetarian) return false;
        if (!q || catMatches) return true;
        return item.name.pt.toLowerCase().includes(q) || item.name.en.toLowerCase().includes(q) || (item.description?.pt.toLowerCase() ?? "").includes(q) || (item.description?.en.toLowerCase() ?? "").includes(q);
      });
      if (items.length) result.push({ ...cat, items });
    }
    return result;
  }, [search, vegOnly]);

  const filtered = Boolean(search.trim() || vegOnly);
  const showCategoryOverview = selectedCategory === "all" && !filtered;
  const displayedCategories = search.trim() || (filtered && selectedCategory === "all") ? filteredMenu : selectedCategory === "all" ? [] : filteredMenu.filter((c) => c.id === selectedCategory);

  return (
    <section id="menu" onKeyDown={(e) => { if (e.key === "Escape" && selectedCategory !== "all" && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); handleSelect("all"); } }} className="relative scroll-mt-[calc(4rem+env(safe-area-inset-top))] border-t-4 border-black bg-brand-black text-cream">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
                <h2 className="font-display text-4xl sm:text-6xl uppercase tracking-tight text-white leading-none">{isPt ? "Kebab no Porto, pizza em Campanhã" : "Kebab in Porto, pizza in Campanhã"}</h2>
        <p className="mt-2 text-sm sm:text-base text-muted max-w-2xl">{isPt ? "Escolhe a categoria e vais direto aos pratos. Logo abaixo tens a pesquisa, o filtro vegetariano e os alergénios." : "Pick a category and go straight to the dishes. Search, the vegetarian filter and allergens are right below."}</p>
      </div>

      <div id="menu-quick" className="scroll-mt-[calc(8rem+env(safe-area-inset-top))]">
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <h3 className="font-display text-3xl uppercase text-white sm:text-4xl">{isPt ? "Menu rápido" : "Quick menu"}</h3>
            <span className="hidden rounded-full border-2 border-black bg-surface px-3 py-1 text-[10px] font-black uppercase text-muted sm:inline-flex">{visibleMenu.reduce((sum, category) => sum + category.items.length, 0)} {isPt ? "itens" : "items"}</span>
          </div>
        </div>
        <div id="menu-categories" className="hidden relative z-20 mt-3 border-y-2 border-black bg-surface/95 md:block md:sticky md:top-[calc(5rem+env(safe-area-inset-top))] md:z-30 md:backdrop-blur-md"><div className="mx-auto max-w-7xl"><div ref={categoriesNavRef} className="no-scrollbar flex touch-pan-x gap-2 overflow-x-auto px-4 py-2.5 sm:px-6"><button type="button" ref={(el)=>{chipRefs.current.all=el}} onClick={()=>handleSelect("all")} className={cn("relative z-10 h-10 shrink-0 rounded-md border-2 border-black px-4 text-xs sm:text-sm font-black uppercase tracking-wider transition-all shadow-xs", selectedCategory === "all" && !filtered ? "bg-brand-red text-white shadow-fastfood-red" : "bg-surface text-muted hover:text-white hover:bg-raised")}>{isPt ? "TODAS AS CATEGORIAS" : "ALL CATEGORIES"}</button>{visibleMenu.map((category)=><button key={category.id} type="button" ref={(el)=>{chipRefs.current[category.id]=el}} onClick={()=>handleSelect(category.id)} className={cn("relative z-10 h-10 shrink-0 rounded-md border-2 border-black px-4 text-xs sm:text-sm font-black uppercase tracking-wider transition-all shadow-xs", selectedCategory===category.id && !filtered ? "bg-brand-yellow text-black shadow-fastfood-yellow" : "bg-surface text-muted hover:text-white hover:bg-raised")}>{t(category.label)}</button>)}</div></div></div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="menu-tools flex items-center gap-2 sm:gap-3">
          <div className="relative z-20 min-w-0 flex-1 sm:max-w-sm pointer-events-auto"><Search className="pointer-events-none absolute left-3 top-1/2 z-30 -translate-y-1/2 size-5 text-muted"/><input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={search} onChange={(e)=>setSearch(e.currentTarget.value)} onFocus={(e)=>e.currentTarget.select()} placeholder={isPt ? "Pesquisar kebab, pizza..." : "Search kebab, pizza..."} aria-label={isPt ? "Pesquisar no menu" : "Search the menu"} className="relative z-20 h-12 w-full touch-manipulation rounded-md border-2 border-black bg-surface pl-10 pr-10 text-base font-bold text-white placeholder:text-muted focus:border-brand-yellow focus:outline-none [&::-webkit-search-cancel-button]:appearance-none" style={{ color: "#ffffff", WebkitTextFillColor: "#ffffff", caretColor: "#ffc72c" }}/>{search && <button type="button" onClick={clearSearch} aria-label={isPt ? "Limpar pesquisa" : "Clear search"} className="absolute right-3 top-1/2 z-30 -translate-y-1/2 text-muted hover:text-white"><X className="size-4"/></button>}</div>
          <button type="button" onClick={()=>setVegOnly(!vegOnly)} aria-pressed={vegOnly} className={cn("veg-toggle flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-md border-2 border-black px-3.5 text-xs font-black uppercase tracking-wider transition-all", vegOnly ? "bg-brand-red text-white shadow-fastfood-red" : "bg-surface hover:bg-surface-card text-muted hover:text-white shadow-xs")}><Leaf className="size-4 text-bolt" aria-hidden="true"/><span className="sm:hidden">Veg</span><span className="hidden sm:inline">{isPt ? "Vegetariano" : "Vegetarian"}</span></button>
        </div>
      </div>

      <div id="menu-selection" className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6 sm:pt-5 sm:pb-12">
        {selectedCategory !== "all" && !search.trim() && <div className="mb-4 flex justify-center"><button type="button" onClick={()=>handleSelect("all")} className="back-cats inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-bold text-brand-yellow"><ArrowLeft className="size-4" aria-hidden="true"/>{isPt ? "Todas as categorias" : "All categories"}</button></div>}
        <div>
          {showCategoryOverview ? (
            <div>
              <motion.div
                ref={overviewRef}
                className="cat-rail grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3"
                variants={categoryGridVariants}
                initial={reduceMotion ? false : "hidden"}
                whileInView="show"
                viewport={{ once: true, amount: 0.15 }}
              >
                {visibleMenu.map((category) => {
                  const image = optimizedMenuImage(CATEGORY_IMAGES[category.id]);
                const FallbackIcon = CATEGORY_FALLBACK_ICONS[category.id as keyof typeof CATEGORY_FALLBACK_ICONS] ?? UtensilsCrossed;
                  return (
                    <motion.div key={category.id} variants={categoryTileVariants}>
                    <button
                      type="button"
                      data-menu-category={category.id}
                      aria-label={t(category.label)}
                      onClick={() => handleSelect(category.id)}
                      className="group relative h-full min-h-[104px] w-full overflow-hidden rounded-xl border-3 border-black bg-surface-card text-left shadow-fastfood sm:min-h-28"
                    >
                      {image ? (
                        <img
                          src={image}
                          alt=""
                          aria-hidden="true"
                          width={640}
                          height={360}
                          loading="lazy"
                          decoding="async"
                          fetchPriority="low"
                          className="absolute inset-0 h-full w-full object-cover opacity-60 brightness-105 saturate-110 contrast-105 transition-all duration-500 group-hover:scale-105 group-hover:brightness-110"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-end bg-gradient-to-br from-surface-card via-raised to-brand-black pr-8"
                        >
                          <FallbackIcon className="size-20 text-brand-yellow/55" strokeWidth={1.4} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/10" />
                      <div className="relative z-10 flex h-full min-h-[104px] items-end justify-between gap-2 p-3 sm:min-h-28 sm:items-center sm:gap-3 sm:p-4">
                        <div className="min-w-0">
                          <h4 className="font-display text-xl uppercase leading-none text-white sm:text-2xl [overflow-wrap:normal] [word-break:keep-all] [hyphens:none]">
                            {t(category.label)}
                          </h4>
                          <p className="mt-1 text-[11px] font-bold text-brand-yellow">
                            {category.items.length} {isPt ? "opções" : "options"}
                          </p>
                        </div>
                        <ArrowRight className="size-5 shrink-0 text-brand-yellow transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                    </motion.div>
                  );
                })}
              </motion.div>
            </div>
          ) : displayedCategories.length ? (
            <div className="space-y-12">
              {displayedCategories.map((category) => {
                const items = category.items;
                const image = optimizedMenuImage(CATEGORY_IMAGES[category.id]);
                  const FallbackIcon = CATEGORY_FALLBACK_ICONS[category.id as keyof typeof CATEGORY_FALLBACK_ICONS] ?? UtensilsCrossed;
                return (
                  <div key={category.id} id={getCategoryAnchor(category.id)} style={image ? { "--category-card-photo": `url("${image}")` } as CSSProperties : undefined} className="cat-panel flat-m rounded-2xl bg-surface-card p-4 sm:p-7 overflow-hidden [content-visibility:auto] [contain-intrinsic-size:700px]">
                    <div className="hidden sm:block checker-red-white sm:h-3 w-full border-b-2 border-black sm:-mt-7 sm:-mx-7 mb-6 sm:w-[calc(100%+3.5rem)]"/>
                    <div className="cat-head flex items-center gap-4 pb-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="size-14 shrink-0 rounded-xl overflow-hidden bg-black/30">
                          {image ? <img src={image} alt={isPt ? `${t(category.label)} — Best Kebab & Pizza em Campanhã, Porto` : `${t(category.label)} — Best Kebab & Pizza in Campanhã, Porto`} width={112} height={112} loading="lazy" decoding="async" fetchPriority="low" className="size-full object-cover"/> : <div aria-hidden="true" className="flex size-full items-center justify-center bg-raised"><FallbackIcon className="size-7 text-brand-yellow" strokeWidth={1.6}/></div>}
                        </div>
                        <div>
                                                    <h3 tabIndex={-1} className="font-display text-2xl sm:text-4xl uppercase tracking-wider text-white leading-none">{t(category.label)}</h3>
                          <p className="mt-1.5 text-xs font-semibold text-muted">{category.items.length} {isPt?"opções":"options"}{category.intro&&<> · <span className="text-brand-yellow">{t(category.intro)}</span></>}</p>
                        </div>
                      </div>
                    </div>
                    <DishRail categoryId={category.id} items={items} isPt={isPt} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mx-auto max-w-md py-16 text-center">
              <p className="font-display text-2xl uppercase text-white">{isPt?"Nenhum artigo encontrado":"No items found"}</p>
              <button type="button" onClick={()=>{clearSearch();setVegOnly(false);setSelectedCategory("all")}} className="mt-4 inline-flex items-center gap-1.5 rounded-md border-2 border-black bg-brand-red px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-fastfood"><X className="size-4"/>{isPt?"Limpar Filtros":"Clear Filters"}</button>
            </div>
          )}
        </div>

        <details id="alergenios" tabIndex={-1} className="mt-7 rounded-lg border-2 border-line bg-surface-card p-4 text-sm text-cream/85">
          <summary className="min-h-11 cursor-pointer py-2 font-bold text-brand-yellow">
            {isPt ? "Informação sobre alergénios" : "Allergen information"}
          </summary>
          <p className="mt-3 max-w-4xl text-sm sm:text-base leading-relaxed text-cream/90">
            {isPt
              ? "Indicamos apenas alergénios que são diretamente identificáveis nos ingredientes publicados. Receitas, molhos e fornecedores podem mudar. Se tem uma alergia ou intolerância, confirme sempre com o restaurante antes de encomendar."
              : "We only show allergens directly identifiable from the published ingredients. Recipes, sauces and suppliers can change. If you have an allergy or intolerance, always confirm with the restaurant before ordering."}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ALLERGEN_IDS.map((id) => (
              <span key={id} className="rounded-full border border-line bg-brand-black px-2.5 py-1 text-xs font-medium text-cream">
                {t(ALLERGEN_LABELS[id])}
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-cream/85">
            {isPt
              ? "A lista acima corresponde aos 14 grupos de alergénios de declaração obrigatória na UE. A informação específica de cada artigo deve ser confirmada quando não estiver identificada no cartão."
              : "The list above reflects the 14 allergen groups requiring declaration in the EU. Item-specific information should be confirmed whenever it is not identified on the product card."}
          </p>
        </details>
      </div>
    </section>
  );
}

function DishRail({ categoryId, items, isPt }: { categoryId: string; items: MenuItem[]; isPt: boolean }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = items.length;
  const railId = `menu-dishes-${categoryId}`;
  const syncPosition = useCallback(() => {
    const rail = railRef.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth + 1) { setActive(0); return; }
    const start = rail.getBoundingClientRect().left + (parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0);
    let closest = 0, distance = Infinity;
    Array.from(rail.children).forEach((card, i) => {
      const d = Math.abs(card.getBoundingClientRect().left - start);
      if (d < distance) { closest = i; distance = d; }
    });
    setActive(closest);
  }, []);
  useEffect(() => {
    syncPosition();
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(syncPosition);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [count, syncPosition]);
  const move = (delta: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const target = rail.children[Math.max(0, Math.min(count - 1, active + delta))];
    if (!target) return;
    const padding = parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0;
    const left = rail.scrollLeft + target.getBoundingClientRect().left - rail.getBoundingClientRect().left - padding;
    rail.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return <>
    {count > 1 && <div className="dish-rail-controls sm:hidden">
      <button type="button" aria-controls={railId} aria-label={isPt ? "Prato anterior" : "Previous dish"} disabled={active <= 0} onClick={() => move(-1)}><ArrowLeft size={18} aria-hidden="true" /></button>
      <div className="dish-rail-position"><span className="dish-rail-count" aria-live="polite">{Math.min(active + 1, count)} / {count}</span><span>{isPt ? "Desliza para explorar" : "Swipe to explore"}</span></div>
      <button type="button" aria-controls={railId} aria-label={isPt ? "Prato seguinte" : "Next dish"} disabled={active >= count - 1} onClick={() => move(1)}><ArrowRight size={18} aria-hidden="true" /></button>
    </div>}
    <div id={railId} ref={railRef} onScroll={syncPosition} className="dish-rail -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 pb-2 no-scrollbar sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">{items.map((item)=><div key={item.id} className="w-[84%] shrink-0 snap-start sm:w-auto [&>div]:h-full"><FastFoodItemCard item={item}/></div>)}</div>
  </>;
}

function FastFoodItemCard({ item }: { item: MenuItem }) {
  const { lang, t } = useI18n();
  const { addItem } = useCartStore();
  const { isDishAvailable, getDishPrice, getDishSizePrice, getDishName, getDishDescription, getDishImage, settings } = useRestaurantData();
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0);
  const [addedAnimation, setAddedAnimation] = useState(false);
  const isPt = lang === "pt";
  const isAvailable = isDishAvailable(item.id);
  const customImg = optimizedMenuImage(getDishImage(item.id, item.image));
  const dynamicName = getDishName(item.id, item.name);
  const dynamicDesc = getDishDescription(item.id, item.description);
  const hasSizes = Boolean(item.sizes?.length);
  const activeSize = hasSizes && item.sizes ? item.sizes[selectedSizeIndex] : null;
  const rawPrice = activeSize?.price ?? item.price ?? 0;
  const currentPrice = activeSize ? (getDishSizePrice(item.id, activeSize.id, rawPrice) ?? rawPrice) : (getDishPrice(item.id, rawPrice) ?? rawPrice);
  const handleAddToCart = () => { if (!isAvailable || settings.isOnlineOrderingPaused) return; addItem({id:item.id,name:dynamicName[lang],sizeName:activeSize?t(activeSize.label):undefined,price:currentPrice}); setAddedAnimation(true); setTimeout(()=>setAddedAnimation(false),1200); trackEvent("add_to_cart",{item:item.id,price:currentPrice}); };
  return <div id={`dish-${item.id}`} style={customImg ? { "--dish-card-photo": `url("${customImg}")` } as CSSProperties : undefined} className={cn("scroll-mt-28 flex flex-col justify-between rounded-lg border-3 border-black bg-surface p-4 shadow-fastfood transition-all",isAvailable?"hover:border-brand-yellow hover:bg-raised":"opacity-75 border-brand-red/40 bg-surface/80")}><div>{customImg&&<div className="cine-photo dish-photo -mx-4 -mt-4 mb-1 aspect-[5/4] overflow-hidden"><img src={customImg} alt={dynamicName[lang]} width={640} height={512} loading="lazy" decoding="async" fetchPriority="low" className="h-full w-full object-cover"/></div>}<div className="flex items-start justify-between gap-2"><h4 tabIndex={-1} className="font-display text-xl uppercase tracking-wide text-white leading-tight">{dynamicName[lang]}</h4><div className="flex items-center gap-1 shrink-0">{!isAvailable?<span className="badge-stamp bg-brand-red text-white border-black px-1.5 py-0.5 text-[10px] font-black uppercase">{isPt?"Esgotado":"Sold Out"}</span>:item.vegetarian?<span className="badge-stamp bg-bolt text-black border-black px-1.5 py-0.5 text-[10px]"><Leaf className="size-2.5 mr-0.5"/>Veg</span>:null}</div></div>{dynamicDesc&&<p className="mt-1 text-xs text-cream/70 leading-relaxed font-medium">{dynamicDesc[lang]}</p>}{item.servedWith&&<p className="mt-1 text-[11px] font-black text-brand-yellow">+ {t(item.servedWith)}</p>}{item.knownAllergens?.length ? <p className="mt-2 text-sm leading-relaxed text-cream/90"><strong className="text-cream/80">{isPt?"Alergénios identificados":"Identified allergens"}:</strong> {item.knownAllergens.map((id)=>t(ALLERGEN_LABELS[id])).join(", ")}. {isPt?"Confirme outros alergénios e contaminação cruzada com o restaurante.":"Confirm other allergens and cross-contact with the restaurant."}</p> : <p className="mt-2 text-sm leading-relaxed text-cream/90">{isPt?"Alergénios: confirme com o restaurante antes de encomendar.":"Allergens: confirm with the restaurant before ordering."}</p>}{hasSizes&&item.sizes&&<div className="mt-3 flex gap-1.5">{item.sizes.map((size,idx)=>{const sizePrice=getDishSizePrice(item.id,size.id,size.price??0)??size.price??0;return <button key={size.id} type="button" onClick={()=>setSelectedSizeIndex(idx)} className={cn("flex-1 rounded border-2 py-1 text-[11px] font-black uppercase",selectedSizeIndex===idx?"border-black bg-brand-yellow text-black shadow-xs":"border-black/60 bg-surface-card text-muted hover:text-white")}>{t(size.label)}: {sizePrice>0?`${formatEuro(sizePrice)} €`:""}</button>})}</div>}</div><div className="mt-4 pt-3 border-t-2 border-line flex items-center justify-between gap-2"><div className="badge-stamp bg-brand-red text-white px-2.5 py-1 text-xl leading-none">{currentPrice>0?<Price value={currentPrice}/>:null}</div>{isAvailable?<button type="button" disabled={settings.isOnlineOrderingPaused} onClick={handleAddToCart} className={cn("flex items-center gap-1.5 rounded-md border-2 border-black px-3.5 py-1.5 text-xs font-black uppercase tracking-wider disabled:opacity-50",addedAnimation?"bg-bolt text-black":"bg-brand-yellow text-black shadow-fastfood-yellow")}>{addedAnimation?<><Check className="size-3.5"/>{isPt?"Adicionado!":"Added!"}</>:<><Plus className="size-3.5"/>{isPt?"Adicionar":"Add"}<span className="hidden sm:inline">{isPt?" ao pedido":" to order"}</span></>}</button>:<span className="text-xs font-black uppercase text-brand-red">{isPt?"Indisponível hoje":"Unavailable today"}</span>}</div></div>;
}
