// Inverted circular cursor ------------------------------------------------
// Desktop / fine pointer only. Uses mix-blend-mode: difference (see CSS), so it
// appears white on black and dark on light photographs. Never intercepts clicks.
import { finePointer, reducedMotion } from "./util.js";

export function initCursor() {
  if (!finePointer() || window.matchMedia("(forced-colors: active)").matches) return;

  const ring = document.createElement("div");
  ring.className = "cursor is-hidden";
  ring.setAttribute("aria-hidden", "true");
  ring.innerHTML = '<span class="cursor__label"></span>';
  const dot = document.createElement("div");
  dot.className = "cursor-dot is-hidden";
  dot.setAttribute("aria-hidden", "true");
  document.body.append(ring, dot);
  document.documentElement.classList.add("has-cursor");

  const label = ring.firstElementChild;
  const target = { x: -100, y: -100 };
  const pos = { x: -100, y: -100 };
  let raf = 0;
  let visible = false;
  const lerp = reducedMotion() ? 1 : 0.17;

  const tick = () => {
    pos.x += (target.x - pos.x) * lerp;
    pos.y += (target.y - pos.y) * lerp;
    ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    if (Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.1) raf = requestAnimationFrame(tick);
    else raf = 0;
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX;
      target.y = e.clientY;
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (!visible) {
        visible = true;
        pos.x = target.x;
        pos.y = target.y;
        ring.classList.remove("is-hidden");
        dot.classList.remove("is-hidden");
      }
      if (!raf) raf = requestAnimationFrame(tick);
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => {
    visible = false;
    ring.classList.add("is-hidden");
    dot.classList.add("is-hidden");
  });
  window.addEventListener("blur", () => {
    visible = false;
    ring.classList.add("is-hidden");
    dot.classList.add("is-hidden");
  });

  const SELECTOR = "a, button, [data-cursor], [role='button']";
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest?.(SELECTOR);
    if (!el) return;
    ring.classList.add("is-active");
    label.textContent = el.dataset.cursor || "";
  });
  document.addEventListener("pointerout", (e) => {
    const el = e.target.closest?.(SELECTOR);
    if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    ring.classList.remove("is-active");
  });
  window.addEventListener("pointerdown", () => ring.classList.add("is-down"));
  window.addEventListener("pointerup", () => ring.classList.remove("is-down"));

  // After content changes (e.g. viewer closes) re-evaluate hover state.
  return {
    reset() {
      ring.classList.remove("is-active");
    },
  };
}
