import { useI18n } from "@/lib/i18n";
import { getCategoryAnchor } from "@/lib/restaurant";
import { scrollToElement } from "@/lib/scroll";

/**
 * "A casa": as fotografias verdadeiras do espaço e de quem está ao balcão.
 * Vem logo depois do início, quando o durum já abriu no céu: é aqui que começa a história.
 * Sem texto inventado sobre o dono; só legendas do que se vê.
 */
const PHOTOS = [
  { src: "/images/real/real-fachada.webp", pt: "A porta", en: "The door", altPt: "Entrada do Best Kebab & Pizza na Rua de São Roque da Lameira 2346, Campanhã", altEn: "Best Kebab & Pizza entrance at Rua de São Roque da Lameira 2346, Campanhã" },
  { src: "/images/optimized/04_dono_restaurante.webp", pt: "Ao balcão", en: "Behind the counter", altPt: "Ao balcão do Best Kebab & Pizza, em Campanhã", altEn: "Behind the counter at Best Kebab & Pizza, Campanhã" },
  { src: "/images/real/real-doner-montagem.webp", pt: "Feito ao balcão", en: "Made at the counter", altPt: "Döner a ser montado ao balcão, com salada fresca", altEn: "Döner being assembled at the counter with fresh salad" },
  { src: "/images/real/real-doner-4x5.webp", pt: "O döner", en: "The döner", altPt: "Döner com carne e molho branco no Best Kebab & Pizza", altEn: "Döner with meat and white sauce at Best Kebab & Pizza" },
  { src: "/images/optimized/02_interior_sala.webp", pt: "A sala", en: "The dining room", altPt: "Sala do Best Kebab & Pizza com paredes de pedra", altEn: "Best Kebab & Pizza dining room with stone walls" },
  { src: "/images/optimized/03_interior_balcao.webp", pt: "O balcão", en: "The counter", altPt: "Balcão e vitrine de bebidas do Best Kebab & Pizza", altEn: "Counter and drinks fridge at Best Kebab & Pizza" },
  { src: "/images/real/real-doner-menu.webp", pt: "À mesa", en: "At the table", altPt: "Döner com batatas fritas servido à mesa no Best Kebab & Pizza", altEn: "Döner with fries served at Best Kebab & Pizza" },
  { src: "/images/real/real-falafel.webp", pt: "Falafel", en: "Falafel", altPt: "Falafel com molho de iogurte no Best Kebab & Pizza", altEn: "Falafel with yoghurt sauce at Best Kebab & Pizza" },
];

export function ACasa() {
  const { lang } = useI18n();
  const isPt = lang === "pt";
  return (
    <section id="casa" aria-labelledby="casa-title" className="px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <h2 id="casa-title" className="font-display text-4xl uppercase leading-none text-white sm:text-6xl">
          {isPt ? "A casa" : "The place"}
        </h2>
        <p className="mt-2 text-sm font-medium text-cream/85">
          Rua de São Roque da Lameira 2346 · Campanhã, Porto
        </p>
        <div className="casa-rail -mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:gap-4 sm:overflow-visible sm:px-0">
          {PHOTOS.map((p, i) => (
            <figure key={p.src} className="casa-card w-[72%] shrink-0 snap-start sm:w-auto">
              <img
                src={p.src}
                alt={isPt ? p.altPt : p.altEn}
                width={1122}
                height={1402}
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption>{isPt ? p.pt : p.en}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-10 border-t-2 border-cream/15 pt-6">
          <h3 className="font-display text-2xl uppercase leading-none text-white sm:text-3xl">
            {isPt ? "Também há" : "Also on the menu"}
          </h3>
          <ul className="mt-4 grid gap-x-10 gap-y-2 text-base font-medium text-cream/90 sm:grid-cols-2">
            {[
              { id: "pasta", label: isPt ? "Massas & Asiático" : "Pasta & Asian" },
              { id: "burgers", label: isPt ? "Hambúrgueres" : "Burgers" },
              { id: "indian", label: isPt ? "Pratos indianos" : "Indian dishes" },
            ].map(({ id, label }) => (
              <li key={id} className="border-b border-cream/10">
                <a href={`#${getCategoryAnchor(id)}`} onClick={(e) => {
                  e.preventDefault();
                  const mobile = window.matchMedia("(max-width: 767px)").matches;
                  window.dispatchEvent(new CustomEvent("select-menu-category", { detail: { categoryId: id, navigate: mobile } }));
                  if (!mobile) scrollToElement("menu-quick", 128);
                }} className="flex min-h-11 items-center justify-between gap-4 py-1 underline underline-offset-4">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm font-medium text-cream/80">
            {isPt ? "Liga 920 163 613, encomenda e levanta na loja." : "Call 920 163 613, order ahead and pick up in store."}
          </p>
        </div>
      </div>
    </section>
  );
}
