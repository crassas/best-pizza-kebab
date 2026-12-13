import { cn } from "@/lib/utils";

/**
 * Preço com o símbolo do euro alinhado ao topo dos algarismos.
 * O Bebas Neue não tem um € próprio; o símbolo vem da letra do texto (Figtree),
 * mais pequeno e encostado à altura das maiúsculas, como nos menus de balcão.
 * Aceita números (4.5 → "4,50") e textos antigos ("15€", "DESDE 7,50€", "FROM €7.50").
 */
export function formatEuro(value: number) {
  return value.toFixed(2).replace(".", ",");
}

export function Price({ value, className }: { value: number | string | null | undefined; className?: string }) {
  if (value === null || value === undefined || value === "") return null;
  let prefix = "";
  let amount: string;
  if (typeof value === "number") {
    amount = formatEuro(value);
  } else {
    const match = value.match(/^(.*?)\s*€?\s*(\d+(?:[.,]\d{1,2})?)\s*€?\s*$/);
    if (!match) return <span className={className}>{value}</span>;
    prefix = match[1].trim();
    amount = match[2].replace(".", ",");
  }
  return (
    <span className={cn("price", className)}>
      {prefix && <span className="price-pre">{prefix.toLowerCase()}</span>}
      <span className="price-num">{amount}</span>
      <span className="price-cur">€</span>
    </span>
  );
}
