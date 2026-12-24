import { useState } from "react";
import { analyticsConsentGranted, setAnalyticsConsent, trackEvent } from "@/lib/analytics";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ExternalLink,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Wordmark } from "@/components/site/logo";
import { MarqueeBanner, CheckeredRibbon } from "@/components/site/marquee-banner";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { useI18n } from "@/lib/i18n";
import { copy, restaurant } from "@/lib/restaurant";
import { useRestaurantData } from "@/lib/restaurant-context";
import { scrollToElement } from "@/lib/scroll";

export function Footer() {
  const { lang, t } = useI18n();
  const { settings } = useRestaurantData();
  const isPt = lang === "pt";
  const currentYear = new Date().getFullYear();
  const [analyticsAllowed, setAnalyticsAllowed] = useState(() => analyticsConsentGranted());
  const changeAnalytics = () => {
    const next = !analyticsAllowed;
    setAnalyticsConsent(next);
    setAnalyticsAllowed(next);
  };
  const links = settings.deliveryLinks;

  const phoneDisplay = links.phoneDisplay || restaurant.phoneDisplay;
  const phoneTel = links.phoneTel || restaurant.phoneTel;
  const address =
    links.address ||
    `${restaurant.address.street}, ${restaurant.address.postalCode} ${restaurant.address.locality}`;
  const whatsapp = links.whatsapp || restaurant.whatsapp;
  const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    isPt
      ? "Olá! Gostaria de obter informações sobre o Best Kebab & Pizza."
      : "Hello! I'd like some information about Best Kebab & Pizza.",
  )}`;

  const handleAnchor = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const isMenu = targetId === "menu-quick";
    if (isMenu) trackEvent("menu_view", { from: "footer_order" });
    scrollToElement(targetId, isMenu ? (window.matchMedia("(max-width: 767px)").matches ? 60 : 128) : 80);
  };

  return (
    <footer className="site-footer text-cream pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-8 [content-visibility:auto] [contain-intrinsic-size:900px]">
      <MarqueeBanner variant="yellow" speed="reverse" />
      <CheckeredRibbon height="h-1.5 sm:h-3" />

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12">
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="footer-card relative overflow-hidden p-5 sm:p-7 lg:col-span-5">
            <div className="relative">
              <Wordmark compact lazy />
              <p className="mt-5 max-w-md font-display text-3xl sm:text-4xl uppercase leading-none text-white">
                {isPt ? "Kebab, pizza e muito mais." : "Kebab, pizza and much more."}
              </p>
              <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-white/75">
                {settings.isOnlineOrderingPaused
                  ? (isPt
                    ? "São Roque da Lameira, Campanhã, Porto. Consulta o menu e confirma a reabertura antes de encomendar."
                    : "São Roque da Lameira, Campanhã, Porto. Browse the menu and confirm reopening before ordering.")
                  : (isPt
                    ? "São Roque da Lameira, Campanhã, Porto. Consulta o menu, monta o pedido e envia-o para confirmação."
                    : "São Roque da Lameira, Campanhã, Porto. Explore the menu, build your order and send it for confirmation.")}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <span className="footer-selo">
                  <ShieldCheck className="size-3.5" />
                  {isPt ? "Opções Halal" : "Halal Options"}
                </span>
                <span className="footer-selo">{lang === "pt" ? "4,9 no Google" : "4.9 on Google"}</span>
              </div>
            </div>
          </section>

          <section className="footer-card p-5 sm:p-6 lg:col-span-7">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <h2 className="footer-heading font-display">
                  {isPt ? "NAVEGAÇÃO" : "NAVIGATION"}
                </h2>
                <nav className="footer-nav mt-3" aria-label={isPt ? "Navegação do rodapé" : "Footer navigation"}>
                  {[
                    { id: "menu", label: t(copy.navMenu) },
                    { id: "destaques", label: isPt ? "Mais pedidos" : "Top sellers" },
                    { id: settings.isOnlineOrderingPaused ? "estado-encerramento" : "menu-quick", label: settings.isOnlineOrderingPaused ? (isPt ? "Pedidos pausados" : "Orders paused") : (isPt ? "Fazer pedido" : "Place order") },
                    { id: "avaliacoes", label: t(copy.navReviews) },
                    { id: "local", label: isPt ? "Localização" : "Location" },
                  ].map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => handleAnchor(e, item.id)}
                      className="footer-navlink group"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </a>
                  ))}
                </nav>
                <nav className="footer-nav mt-3" aria-label={isPt ? "Páginas do menu" : "Menu pages"}>
                  {[
                    { href: "/kebab-porto/", label: isPt ? "Kebab no Porto" : "Kebab in Porto" },
                    { href: "/pizza-campanha/", label: isPt ? "Pizza em Campanhã" : "Pizza in Campanhã" },
                    { href: "/menus-family-campanha/", label: isPt ? "Menus family em Campanhã" : "Family menus in Campanhã" },
                    { href: "/takeaway-campanha/", label: isPt ? "Takeaway em Campanhã" : "Takeaway in Campanhã" },
                    { href: "/kebab-sao-roque-lameira/", label: isPt ? "Kebab em São Roque da Lameira" : "Kebab in São Roque da Lameira" },
                  ].map((item) => (
                    <a key={item.href} href={item.href} className="footer-navlink group">
                      <span>{item.label}</span>
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </a>
                  ))}
                </nav>
              </div>

              <div>
                <h2 className="footer-heading font-display">
                  {isPt ? "CONTACTO & ENTREGAS" : "CONTACT & DELIVERY"}
                </h2>

                <div className="mt-3">
                  <div className="footer-row flex items-start gap-3">
                    <span className="footer-iconbox">
                      <MapPin className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="footer-label block text-[10px] font-bold uppercase tracking-wider">
                        {isPt ? "Morada" : "Address"}
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold leading-snug text-white">
                        {address}
                      </span>
                    </span>
                  </div>

                  <a href={`tel:${phoneTel}`} onClick={() => trackEvent("phone_click", { from: "footer" })} className="footer-row flex items-center gap-3">
                    <span className="footer-iconbox">
                      <Phone className="size-4" />
                    </span>
                    <span>
                      <span className="footer-label block text-[10px] font-bold uppercase tracking-wider">
                        {isPt ? "Telefone" : "Phone"}
                      </span>
                      <span className="font-display text-xl tracking-wide text-white">{phoneDisplay}</span>
                    </span>
                  </a>
                </div>

                <div className="mt-3">
                  <a
                    href={waUrl}
                    onClick={() => trackEvent("whatsapp_inquiry_click", { from: "footer", topic: "general", lang })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-pill footer-wa"
                  >
                    <WhatsAppIcon size="xs" />
                    WhatsApp
                  </a>
                </div>

                {!settings.isOnlineOrderingPaused && (links.bolt || links.uber) && (
                  <div className="footer-pills mt-2">
                    {links.bolt && (
                      <a
                        href={links.bolt}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-pill footer-bolt"
                      >
                        Bolt Food
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                    {links.uber && (
                      <a
                        href={links.uber}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-pill footer-uber"
                      >
                        Uber Eats
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="footer-legal mt-7 flex flex-col gap-3 pt-5 text-[11px] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {restaurant.name}. {isPt ? "Todos os direitos reservados." : "All rights reserved."}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>{isPt ? "Preços com IVA incluído à taxa legal em vigor." : "All prices include VAT."}</p>
            <a href="/privacidade/" className="underline underline-offset-4 hover:text-brand-yellow">{isPt ? "Privacidade" : "Privacy"}</a>
            <a href="/termos/" className="underline underline-offset-4 hover:text-brand-yellow">{isPt ? "Termos" : "Terms"}</a>
            <button type="button" onClick={changeAnalytics} aria-pressed={analyticsAllowed} className="underline underline-offset-4 hover:text-brand-yellow">{isPt ? `Estatísticas: ${analyticsAllowed ? "ativas" : "desativadas"}` : `Analytics: ${analyticsAllowed ? "on" : "off"}`}</button>
            <Link
              to="/manage"
              className="footer-owner inline-flex items-center gap-1 transition-colors hover:text-brand-yellow"
              title="Acesso Reservado ao Proprietário"
            >
              <Lock className="size-3" />
              <span>{isPt ? "Área Reservada" : "Owner Login"}</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
