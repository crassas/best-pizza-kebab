import { useEffect, useRef } from "react";

/**
 * Camada de fundo (far): o céu e o durum a desembrulhar-se, guiados pelo scroll ("comes isto e estás no céu").
 * Desce → o papel abre; sobe → volta a fechar. Frames WebP com transparência num único ficheiro
 * (formato: uint32 n · uint32[n+1] offsets · frames; versão vertical no telemóvel), carregado depois da página estar pronta
 * e descodificado a pedido, com poucos frames em memória. Entre dois frames faz-se mistura,
 * para o movimento ficar contínuo mesmo com 55 imagens.
 */
const MOBILE = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
const SRC = MOBILE ? "/film/durum-m.bin" : "/film/durum-d.bin";
const POSTER = MOBILE ? "/film/durum-m-0.webp" : "/film/durum-d-0.webp";
const CACHE = 14;

export function DurumFilm() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    const box = wrap.current;
    if (!cv || !box) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let data: Uint8Array<ArrayBuffer> | null = null;
    let offs: number[] = [];
    let n = 0;
    const bitmaps = new Map<number, ImageBitmap>();
    const pending = new Set<number>();
    let t = 0; // posição atual em frames (com casas decimais)
    let last = performance.now();
    let raf = 0;
    let drawn = "";
    let alive = true;

    const poster = new Image();
    poster.src = POSTER;
    poster.onload = () => {
      if (!bitmaps.size) {
        cv.width = poster.naturalWidth;
        cv.height = poster.naturalHeight;
        ctx.drawImage(poster, 0, 0);
      }
    };

    const decode = (i: number) => {
      if (!data || i < 0 || i >= n || bitmaps.has(i) || pending.has(i) || pending.size > 6) return;
      pending.add(i);
      const blob = new Blob([data.subarray(offs[i], offs[i + 1])], { type: "image/webp" });
      createImageBitmap(blob)
        .then((bm) => {
          pending.delete(i);
          if (!alive) return bm.close();
          bitmaps.set(i, bm);
          if (bitmaps.size > CACHE) {
            // expulsa o frame mais longe da posição atual (o primeiro e o último ficam sempre)
            let far = -1;
            let dist = -1;
            for (const k of bitmaps.keys()) {
              if (k === 0 || k === n - 1) continue;
              const d = Math.abs(k - t);
              if (d > dist) { dist = d; far = k; }
            }
            if (far >= 0) { bitmaps.get(far)?.close(); bitmaps.delete(far); }
          }
          drawn = "";
        })
        .catch(() => pending.delete(i));
    };

    const nearest = (i: number) => {
      if (bitmaps.has(i)) return bitmaps.get(i)!;
      for (let d = 1; d < n; d++) {
        if (bitmaps.has(i - d)) return bitmaps.get(i - d)!;
        if (bitmaps.has(i + d)) return bitmaps.get(i + d)!;
      }
      return null;
    };

    const target = () => {
      // o papel começa a abrir logo no primeiro toque de scroll (ainda com o título à vista)
      // e fica aberto ao fim de ~1,5 ecrãs; curva rápida no início, suave no fim
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 1.5)));
      const eased = 1 - Math.pow(1 - p, 1.7);
      return eased * (n - 1);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // profundidade: a camada de fundo mexe-se devagar (far) e respira
      const sy = window.scrollY;
      box.style.setProperty("--far-y", `${(-sy * 0.06).toFixed(1)}px`);
      box.style.setProperty("--float", `${(Math.sin(now / 1400) * 6).toFixed(2)}px`);
      if (!n) return;
      const goal = target();
      if (reduce) t = goal;
      else t += (goal - t) * (1 - Math.exp(-dt * 10));
      box.style.setProperty("--open", (t / (n - 1)).toFixed(3));
      const i = Math.floor(t);
      const f = t - i;
      for (let k = -2; k <= 4; k++) decode(i + Math.sign(goal - t || 1) * k);
      const a = nearest(i);
      const b = f > 0.02 ? nearest(Math.min(n - 1, i + 1)) : null;
      const key = `${i}:${f.toFixed(2)}:${bitmaps.size}`;
      if (!a || key === drawn) return;
      drawn = key;
      if (cv.width !== a.width) { cv.width = a.width; cv.height = a.height; }
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.globalAlpha = 1;
      ctx.drawImage(a, 0, 0);
      if (b && b !== a) { ctx.globalAlpha = f; ctx.drawImage(b, 0, 0); ctx.globalAlpha = 1; }
    };
    raf = requestAnimationFrame(frame);

    // só carrega o filme quando a página já está pronta, para não pesar na abertura
    const start = () => {
      fetch(SRC)
        .then((r) => r.arrayBuffer())
        .then((buf) => {
          if (!alive) return;
          const dv = new DataView(buf);
          n = dv.getUint32(0, true);
          offs = Array.from({ length: n + 1 }, (_, k) => dv.getUint32(4 + k * 4, true));
          if (offs[n] !== buf.byteLength) { n = 0; return; }
          data = new Uint8Array(buf);
          decode(0);
          decode(n - 1);
          t = reduce ? target() : 0;
        })
        .catch(() => {});
    };
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const later = () => {
      if (idle) idle(start, { timeout: 1500 });
      else setTimeout(start, 600);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      bitmaps.forEach((bm) => bm.close());
      bitmaps.clear();
    };
  }, []);

  return (
    <div ref={wrap} className="durum-film" aria-hidden="true">
      <canvas ref={canvas} className="durum-canvas" />
    </div>
  );
}
