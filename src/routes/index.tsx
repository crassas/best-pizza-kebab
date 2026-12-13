import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ActionBar } from "@/components/site/action-bar";
import { BoltNotice } from "@/components/site/bolt-notice";
import { Featured } from "@/components/site/featured";
import { FiveGuysWall } from "@/components/site/five-guys-wall";
import { FamilyAds } from "@/components/site/family-ads";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Hero } from "@/components/site/hero";
import { Hyperlocal } from "@/components/site/hyperlocal";
import { JsonLd } from "@/components/site/json-ld";
import { Location } from "@/components/site/location";
import { MenuSection } from "@/components/site/menu-section";
import { MenuStrip } from "@/components/site/menu-strip";
import { DurumFilm } from "@/components/site/durum-film";
import { ACasa } from "@/components/site/a-casa";
import { OrderDrawer } from "@/components/site/order-drawer";
import { ScrollProgress } from "@/components/site/scroll-progress";
import { trackEvent } from "@/lib/analytics";
import { useI18n } from "@/lib/i18n";
import { copy } from "@/lib/restaurant";
import { scrollToElement } from "@/lib/scroll";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { lang, t } = useI18n();

  useEffect(() => {
    trackEvent("page_view", {
      lang,
      referrer: document.referrer || undefined,
    });
    // One page view per page load; language changes are tracked separately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <JsonLd />
      <a href="#menu-quick" onClick={(e) => { e.preventDefault(); scrollToElement("menu-quick", 128); }} className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-red focus:px-4 focus:py-2 focus:text-white">
        {t(copy.skip)}
      </a>
      <DurumFilm />
      <ScrollProgress />
      <Header />
      <MenuStrip />
      <main className="pb-16 md:pb-0 bg-brand-black">
        <Hero /><ACasa /><FamilyAds /><MenuSection /><BoltNotice /><Featured /><Location /><Hyperlocal /><FiveGuysWall />
      </main>
      <Footer /><ActionBar /><OrderDrawer />
    </>
  );
}
