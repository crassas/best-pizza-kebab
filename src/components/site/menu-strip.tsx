import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

/**
 * Faixa fina com o nome da casa (inspirada na carta do Frágil). No telemóvel desce por baixo do topo
 * assim que o nome grande do início sai do ecrã, e diz em que parte do site a pessoa está,
 * para nunca perder a noção do sítio. Volta a subir quando se regressa ao início.
 */
const SECTIONS: { id: string; pt: string; en: string }[] = [
  { id: "casa", pt: "A casa", en: "The place" },
  { id: "family-menus", pt: "Menus family", en: "Family menus" },
  { id: "menu", pt: "O menu", en: "The menu" },
  { id: "encomenda", pt: "Entrega e descontos", en: "Delivery and deals" },
  { id: "destaques", pt: "Os mais pedidos", en: "Most ordered" },
  { id: "local", pt: "Onde estamos", en: "Where we are" },
  { id: "zona", pt: "Na tua zona", en: "In your area" },
  { id: "avaliacoes", pt: "Avaliações", en: "Reviews" },
];

export function MenuStrip() {
  const { lang } = useI18n();
  const [on, setOn] = useState(false);
  const [top, setTop] = useState(64);
  const [where, setWhere] = useState<string>("");
  const tick = useRef(false);

  useEffect(() => {
    const check = () => {
      tick.current = false;
      const header = document.querySelector("header");
      const h = header ? Math.round(header.getBoundingClientRect().height) : 64;
      setTop(h);
      const title = document.querySelector("#topo h1");
      const titleGone = title ? title.getBoundingClientRect().bottom < h : window.scrollY > 300;
      setOn(titleGone);
      // no telemóvel, a faixa substitui o topo: o topo grande sobe e esconde-se enquanto a faixa está visível
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      document.documentElement.classList.toggle("strip-on", titleGone && mobile);
      const line = h + 90;
      let current = "";
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) current = s.id;
      }
      if (!current) {
        const foot = document.querySelector("footer");
        if (foot && foot.getBoundingClientRect().top <= line) current = "footer";
      }
      setWhere(current);
    };
    const onScroll = () => {
      if (!tick.current) {
        tick.current = true;
        requestAnimationFrame(check);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.documentElement.classList.remove("strip-on");
    };
  }, []);

  const isPt = lang === "pt";
  const sec = SECTIONS.find((s) => s.id === where);
  const label = sec ? (isPt ? sec.pt : sec.en) : where === "footer" ? (isPt ? "Contactos" : "Contact") : isPt ? "Especialidades" : "Specialties";

  return (
    <div className={`menu-strip md:hidden${on ? " on" : ""}`} style={{ top: on ? 0 : top }} aria-hidden={!on}>
      <img src="/images/hero-logo.webp" alt="" width={34} height={34} />
      <div className="ms-txt">
        <span className="ms-t">Best Kebab &amp; Pizza</span>
        <span className="ms-by" key={label}>{label} · São Roque, Campanhã</span>
      </div>
    </div>
  );
}
