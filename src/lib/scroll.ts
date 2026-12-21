/**
 * Smoothly scroll to an element, respecting the sticky header's requested offset.
 * Issue one native scroll request so the scroll-driven film follows continuously.
 */
export function scrollToElement(id: string, offset = 110) {
  if (typeof window === "undefined") return false;
  const cleanId = id.startsWith("#") ? id.slice(1) : id;
  const element = document.getElementById(cleanId);
  if (!element) {
    setTimeout(() => {
      const el = document.getElementById(cleanId);
      if (el) performScroll(el, offset);
    }, 60);
    return false;
  }
  performScroll(element, offset);
  return true;
}

function performScroll(element: HTMLElement, offset: number) {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  try {
    window.scrollTo({
      top: Math.max(0, element.getBoundingClientRect().top + window.scrollY - offset),
      behavior,
    });
  } catch {
    element.scrollIntoView({ behavior, block: "start" });
  }
}
