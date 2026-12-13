import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

/**
 * Faixa fina com o nome da casa (como a da carta do Frágil): no telemóvel desce por baixo do topo
 * enquanto se está dentro do menu e volta a subir quando se sai dele.
 */
export function MenuStrip() {
  const { lang } = useI18n();
  const [on, setOn] = useState(false);
  const [top, setTop] = useState(64);
  const tick = useRef(false);

  useEffect(() => {
    const check = () => {
      tick.current = false;
      const menu = document.getElementById("menu");
      const header = document.querySelector("header");
      if (!menu) return;
      const h = header ? Math.round(header.getBoundingClientRect().height) : 64;
      setTop(h);
      const r = menu.getBoundingClientRect();
      setOn(r.top < h + 40 && r.bottom > window.innerHeight * 0.4);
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
    };
  }, []);

  return (
    <div className={`menu-strip md:hidden${on ? " on" : ""}`} style={{ top }} aria-hidden={!on}>
      <img src="/images/hero-logo.webp" alt="" width={34} height={34} />
      <div className="ms-txt">
        <span className="ms-t">Best Kebab &amp; Pizza</span>
        <span className="ms-by">{lang === "pt" ? "O menu · São Roque, Campanhã" : "The menu · São Roque, Campanhã"}</span>
      </div>
    </div>
  );
}
