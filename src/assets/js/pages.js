// ABOUT / CONTACT --------------------------------------------------------------
import { DATA, h, picture, watchImages, esc } from "./util.js";
import { reveal } from "./motion.js";

const paragraphs = (t = "") => t.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
const igLabel = (s) => s.igHandle || (s.ig ? "@" + s.ig.replace(/\/+$/, "").split("/").pop() : "");

export function initAbout() {
  const host = document.querySelector("[data-about]");
  if (!host) return;
  const s = DATA.site || {};
  const [first, ...rest] = (s.name || "").split(" ");
  host.innerHTML = `
    <p class="a-label mono reveal">About</p>
    <h1 class="a-name display reveal"><span>${esc(first || "")}</span>${rest.length ? `<span>${esc(rest.join(" "))}</span>` : ""}</h1>
    ${DATA.portrait ? `<figure class="a-portrait"><div class="ph reveal-img">${picture(DATA.portrait, "(max-width:719px) 85vw, 25vw", { alt: `Portrait of ${s.name}` })}</div></figure>` : ""}
    <div class="a-role mono reveal">
      <span class="label">Role</span><b>${esc(s.role || "")}</b>
      <span class="label" style="margin-top:12px">Based in</span><b>${esc(s.location || "")}</b>
    </div>
    <div class="a-bio reveal">${paragraphs(s.bio)}</div>
    <div class="a-links reveal">
      ${s.ig ? `<a class="text-link" href="${esc(s.ig)}" target="_blank" rel="noopener" data-cursor="OPEN">Instagram ${esc(igLabel(s))} ↗</a>` : s.demo ? `<span class="a-note mono">Instagram — add your link in the CMS</span>` : ""}
      <a class="text-link" href="${document.querySelector('[data-nav="contact"]').getAttribute("href")}" data-cursor="GO">Contact →</a>
    </div>`;
  watchImages(host);
  reveal(document);
}

export function initContact() {
  const host = document.querySelector("[data-contact]");
  if (!host) return;
  const s = DATA.site || {};
  host.innerHTML = `
    <p class="a-label mono reveal">Contact</p>
    <h1 class="c-title display reveal">Write<br>to me</h1>
    <p class="c-lead reveal">${esc(s.contact || "")}</p>
    <dl class="c-items reveal">
      <div class="c-item"><dt class="mono">Email</dt><dd>${
        s.email
          ? `<a class="c-mail text-link" href="mailto:${esc(s.email)}" data-cursor="WRITE">${esc(s.email)}</a>`
          : `<span class="mono label">${s.demo ? "Not set yet — add your email address in the CMS (Site settings)." : "—"}</span>`
      }</dd></div>
      <div class="c-item"><dt class="mono">Instagram</dt><dd>${
        s.ig
          ? `<a class="c-mail text-link" href="${esc(s.ig)}" target="_blank" rel="noopener" data-cursor="OPEN">${esc(igLabel(s))}</a>`
          : `<span class="mono label">${s.demo ? "Not set yet — add your Instagram link in the CMS." : "—"}</span>`
      }</dd></div>
      <div class="c-item"><dt class="mono">Based in</dt><dd class="mono" style="font-size:13px">${esc(s.location || "")}</dd></div>
    </dl>`;
  reveal(document);
}
