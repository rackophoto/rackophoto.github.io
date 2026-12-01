// Page transitions + scroll reveals -----------------------------------------
import { reducedMotion } from "./util.js";

export function initTransitions() {
  const html = document.documentElement;
  const ready = () => requestAnimationFrame(() => html.classList.add("is-ready"));
  if (document.fonts?.ready) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(ready);
  else ready();

  // Back/forward cache: make sure the curtain is lifted.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      html.classList.remove("is-leaving");
      html.classList.add("is-ready");
    }
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("download") || a.getAttribute("href").startsWith("#")) return;
    const dest = new URL(a.href, location.href);
    if (dest.origin !== location.origin || /^(mailto|tel):/.test(a.href)) return;
    if (dest.pathname === location.pathname && dest.hash) return;
    if (reducedMotion()) return;
    e.preventDefault();
    html.classList.add("is-leaving");
    setTimeout(() => (location.href = dest.href), 420);
  });

  try { sessionStorage.setItem("rp-visited", "1"); } catch {}
}

let io;
export function reveal(root = document) {
  const els = root.querySelectorAll(".reveal:not(.is-in), .reveal-img:not(.is-in)");
  if (reducedMotion() || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  io ||= new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        const go = () => el.classList.add("is-in");
        const img = el.classList.contains("reveal-img") ? el.querySelector("img") : null;
        // long, staggered delays are only for the opening sequence; later reveals are quick
        const delay = performance.now() < 3500 ? +(el.dataset.delay || 0) : Math.min(+(el.dataset.delay || 0), 120);
        // wait for the photo to decode so it appears whole, but never longer than 1.2s
        const decoded = img && img.decode ? Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
        decoded.then(() => setTimeout(go, delay));
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.01 }
  );
  els.forEach((el) => io.observe(el));
}

/** Gentle depth on scroll for elements with data-depth (desktop only). */
export function depthScroll(items) {
  if (reducedMotion() || !items.length) return () => {};
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    for (const el of items) el.style.transform = `translate3d(0, ${(-y * +el.dataset.depth).toFixed(2)}px, 0)`;
    ticking = false;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  update();
  return () => window.removeEventListener("scroll", onScroll);
}
