import { Minus, Phone, Plus, Send, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { restaurant } from "@/lib/restaurant";
import { Price, formatEuro } from "@/components/site/price";
import { trackEvent } from "@/lib/analytics";
import { useCartStore } from "@/lib/cart-store";
import { useI18n } from "@/lib/i18n";
import { useRestaurantData } from "@/lib/restaurant-context";

export function OrderDrawer() {
  const { lang } = useI18n();
  const { settings, isDishAvailable } = useRestaurantData();
  const { items, isOpen, setOpen, updateQuantity, removeItem, clearCart, totalPrice } = useCartStore();
  const [pickupDelay, setPickupDelay] = useState("");
  const orderReference = useMemo(() => globalThis.crypto?.randomUUID?.() ?? "", [items, pickupDelay]);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(true);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    restoreFocus.current = true;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      if (restoreFocus.current) requestAnimationFrame(() => {
        if (previous?.isConnected && previous !== document.body) previous.focus({ preventScroll: true });
        else document.querySelector<HTMLElement>(".action-calha button:not([disabled])")?.focus({ preventScroll: true });
      });
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isPt = lang === "pt";
  const total = totalPrice();
  const unavailableItems = items.filter((item) => !isDishAvailable(item.id));
  const number = (settings.deliveryLinks.whatsapp || restaurant.whatsapp).replace(/\D/g, "");
  const phoneTel = settings.deliveryLinks.phoneTel || restaurant.phoneTel;
  const phoneDisplay = settings.deliveryLinks.phoneDisplay || restaurant.phoneDisplay;
  const canSend = Boolean(items.length) && !settings.isOnlineOrderingPaused && unavailableItems.length === 0 && Boolean(number);

  const draftUrl = () => {
    const lines = items.map(
      (item) =>
        `• ${item.quantity}x ${item.name}${item.sizeName ? ` (${item.sizeName})` : ""} — ${(item.price * item.quantity).toFixed(2)}€`,
    );
    const intro = isPt
      ? "Olá! Gostaria de enviar este pedido para confirmação:"
      : "Hello! I would like to send this order for confirmation:";
    const note = isPt
      ? "O pedido fica sujeito a confirmação do restaurante."
      : "The order is subject to restaurant confirmation.";
    const pickup = pickupDelay
      ? (isPt ? `Recolha pretendida: daqui a ${pickupDelay} minutos (a confirmar).` : `Requested pickup: in ${pickupDelay} minutes (to be confirmed).`)
      : (isPt ? "Recolha: assim que estiver pronto (a confirmar)." : "Pickup: as soon as ready (to be confirmed).");
    const reference = orderReference ? `\nRef: ${orderReference}` : "";
    const text = `${intro}\n\n${lines.join("\n")}\n\nTotal: ${total.toFixed(2)}€\n${pickup}${reference}\n\n${note}`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  };

  const trackHandoff = () => {
    // A reference is shared with the WhatsApp draft. Neither this request nor a click proves a sale.
    if (orderReference) {
      void fetch("/api/order-intent", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        keepalive: true,
        body: JSON.stringify({
          id: orderReference,
          pickupDelayMinutes: pickupDelay ? Number(pickupDelay) : null,
          items: items.map(item => ({productId:item.id, variantId:item.sizeId ?? "", quantity:item.quantity})),
        }),
      }).catch(() => { /* WhatsApp and telephone remain usable if logging fails. */ });
    }
    // This is an attempt to open a draft, not proof it reached the restaurant.
    trackEvent("order_send_whatsapp", {
      lang,
      item_count: items.reduce((sum, item) => sum + item.quantity, 0),
      distinct_items: items.length,
      total,
    });

  };

  const goToMenu = () => {
    restoreFocus.current = false;
    setOpen(false);
    window.dispatchEvent(new CustomEvent("select-menu-category", { detail: { categoryId: "all", navigate: true } }));
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#menu-selection [data-menu-category]")?.focus({ preventScroll: true }));
  };

  return (
    <div className="fixed inset-0 z-70 flex justify-end bg-black/70" onClick={() => setOpen(false)}>
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-drawer-title"
        className="h-full w-full max-w-md bg-brand-black border-l-4 border-black flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.preventDefault(); setOpen(false); return; }
          if (e.key !== "Tab") return;
          const controls = Array.from(panelRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex='0']") ?? []);
          const first = controls[0], last = controls[controls.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }}
      >
        <div className="flex items-center justify-between border-b-2 border-line p-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="size-5 text-brand-yellow" />
            <h2 id="order-drawer-title" className="font-display text-2xl uppercase">{isPt ? "O meu pedido" : "My order"}</h2>
          </div>
          <button ref={closeRef} type="button" className="flex min-h-11 min-w-11 items-center justify-center" onClick={() => setOpen(false)} aria-label={isPt ? "Fechar pedido" : "Close order"}>
            <X />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!items.length ? (
            <div className="space-y-3">
              <p className="text-muted">{isPt ? "O teu pedido está vazio." : "Your order is empty."}</p>
              <button type="button" onClick={goToMenu} className="rounded-md border-2 border-black bg-brand-yellow px-4 py-2 font-bold text-black">
                {isPt ? "Ver menu" : "View menu"}
              </button>
            </div>
          ) : (
            items.map((item) => {
              const available = isDishAvailable(item.id);
              return (
                <div
                  key={`${item.id}-${item.sizeId ?? item.sizeName ?? ""}`}
                  className={`rounded-xl border-2 bg-surface-card p-3 shadow-fastfood ${available ? "border-black" : "border-brand-red"}`}
                >
                  <div className="flex justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-white">{item.name}</strong>
                        {!available && (
                          <span className="rounded bg-brand-red px-1.5 py-0.5 text-[10px] font-black uppercase text-white">
                            {isPt ? "Esgotado" : "Sold out"}
                          </span>
                        )}
                      </div>
                      {item.sizeName && <div className="text-xs text-muted">{item.sizeName}</div>}
                      <div className="font-bold text-brand-yellow">{formatEuro(item.price)} €</div>
                    </div>
                    <button type="button" onClick={() => {
                      closeRef.current?.focus({ preventScroll: true });
                      removeItem(item.id, item.sizeId ?? item.sizeName);
                    }} aria-label={isPt ? `Remover ${item.name}` : `Remove ${item.name}`}>
                      <Trash2 className="size-4 text-brand-red" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (item.quantity <= 1) closeRef.current?.focus({ preventScroll: true });
                        updateQuantity(item.id, item.quantity - 1, item.sizeId ?? item.sizeName);
                      }}
                      type="button"
                      aria-label={isPt ? `Diminuir quantidade de ${item.name}` : `Decrease quantity of ${item.name}`}
                      className="size-11 rounded-md border border-line"
                    >
                      <Minus className="mx-auto size-3" />
                    </button>
                    <span className="min-w-6 text-center font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1, item.sizeId ?? item.sizeName)}
                      type="button"
                      aria-label={isPt ? `Aumentar quantidade de ${item.name}` : `Increase quantity of ${item.name}`}
                      className="size-11 rounded-md border border-line"
                    >
                      <Plus className="mx-auto size-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
          {items.length > 0 && (
            <div className="rounded-xl border border-line bg-surface-card p-3 space-y-2">
              <label htmlFor="pickup-time" className="block font-bold text-white">{isPt ? "Quando queres levantar o pedido?" : "When would you like to pick up?"}</label>
              <select id="pickup-time" value={pickupDelay} onChange={(e) => setPickupDelay(e.target.value)}
                className="w-full min-h-11 rounded-md border border-line bg-brand-black px-2 text-white">
                <option value="">{isPt ? "Assim que estiver pronto" : "As soon as ready"}</option>
                {[15,30,45,60,90].map(minutes => <option key={minutes} value={minutes}>{isPt ? `Daqui a ${minutes} minutos` : `In ${minutes} minutes`}</option>)}
              </select>
              <p className="text-xs leading-relaxed text-cream/80">{isPt ? "A hora é um pedido, não uma marcação garantida. O restaurante confirma a disponibilidade pelo WhatsApp. Os artigos e a referência ajudam a identificar o pedido." : "This is a preferred time, not a guaranteed booking. The restaurant confirms availability by WhatsApp. Items and reference help identify your order."}</p>
            </div>
          )}
        </div>

        <div className="border-t-2 border-line p-4 space-y-3">
          <div className="flex justify-between font-display text-2xl">
            <span>Total</span>
            <Price value={total} />
          </div>

          {settings.isOnlineOrderingPaused && (
            <div className="rounded-lg border border-brand-red bg-brand-red/10 p-3 text-sm text-white">
              {isPt ? settings.pausedNoticePt : settings.pausedNoticeEn}
            </div>
          )}

          {unavailableItems.length > 0 && (
            <div className="rounded-lg border border-brand-red bg-brand-red/10 p-3 text-sm text-white">
              {isPt
                ? "Um ou mais artigos ficaram esgotados. Retira-os do pedido antes de enviar."
                : "One or more items are now sold out. Remove them before sending the order."}
            </div>
          )}

          <div className="rounded-lg border-2 border-line bg-surface-card p-3 text-xs leading-relaxed text-cream/80">
            {isPt
              ? "Confere os artigos e o total. Abre a mensagem no WhatsApp e toca em Enviar nessa aplicação."
              : "Check the items and total. Open the message in WhatsApp and tap Send there."}
          </div>

          {canSend ? (
            <a href={draftUrl()} target="_blank" rel="noopener noreferrer" onClick={trackHandoff}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-3 border-black bg-brand-red py-3 font-display text-xl font-black uppercase text-white shadow-fastfood">
              <Send className="size-5 text-brand-yellow" aria-hidden="true" />
              {isPt ? "Continuar no WhatsApp" : "Continue in WhatsApp"}
            </a>
          ) : (
            <button type="button" disabled className="flex w-full items-center justify-center gap-2 rounded-xl border-3 border-black bg-brand-red py-3 font-display text-xl font-black uppercase text-white shadow-fastfood opacity-40">
              <Send className="size-5 text-brand-yellow" aria-hidden="true" />
              {isPt ? "Continuar no WhatsApp" : "Continue in WhatsApp"}
            </button>
          )}

          <p className="text-[11px] leading-relaxed text-muted">
            {isPt
              ? "O pedido só fica confirmado quando o restaurante responder. O valor apresentado é para recolha na loja."
              : "Your order is only confirmed when the restaurant replies. The displayed total is for in-store pickup."}
          </p>

          <a href={`tel:${phoneTel}`} onClick={() => trackEvent("phone_click", { from: "order_review" })} className="flex min-h-11 items-center justify-center gap-2 text-sm font-bold text-brand-yellow underline">
            <Phone className="size-4" aria-hidden="true" />{isPt ? "Preferes ligar?" : "Prefer to call?"} {phoneDisplay}
          </a>
          {items.length > 0 && (
            <div className="flex flex-col gap-2">
            <button type="button" onClick={() => setOpen(false)} className="w-full min-h-10 text-sm font-bold text-white">{isPt ? "Continuar a escolher" : "Keep choosing"}</button>
            <button type="button" onClick={clearCart} className="w-full text-xs text-muted hover:text-white">
              {isPt ? "Limpar pedido" : "Clear order"}
            </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

