// Partes comunes a todas las páginas: enlaces de contacto, página activa en el menú y menú móvil.
import { scroller } from "./ios-scroll.js";
import "./reserva.js";
import { WHATSAPP, CANAL, TEL, MAPS, INSTAGRAM, TIKTOK } from "./data.js";

const LINKS = { whatsapp: WHATSAPP, canal: CANAL, tel: TEL, maps: MAPS, instagram: INSTAGRAM, tiktok: TIKTOK };
document.querySelectorAll("[data-href]").forEach((a) => { if (LINKS[a.dataset.href]) a.href = LINKS[a.dataset.href]; });

const here = location.pathname.split("/").pop().replace(/^index\.html$/, "") || "./";
document.querySelectorAll(".hero-nav a, .menu-overlay a, .footer-nav a").forEach((a) => {
  if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
});

const toggle = document.querySelector(".menu-toggle"), menu = document.querySelector(".menu-overlay");
if (toggle && menu) {
  const set = (open) => {
    menu.classList.toggle("is-open", open);
    menu.inert = !open;
    document.documentElement.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector("span").textContent = open ? "Cerrar" : "Menú";
    window.__lenis?.[open ? "stop" : "start"]();
  };
  menu.inert = true;
  toggle.addEventListener("click", () => set(!menu.classList.contains("is-open")));
  addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
}

// Halos de neón: cada uno son 5 capas animadas de 60vmax (más una trama con mix-blend-mode).
// Con 6 secciones con halo, el iPhone acababa sin memoria gráfica al llegar al final y el
// navegador cerraba la página («No se puede abrir esta página»). Solo existen los que están
// cerca de la pantalla; se observa la sección que los contiene porque el halo apagado no mide nada.
const halos = document.querySelectorAll(".neon-gradient");
if (halos.length && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.__halo.classList.toggle("is-idle", !e.isIntersecting)), { root: scroller, rootMargin: "50% 0px" });
  halos.forEach((h) => { const host = h.parentElement; host.__halo = h; h.classList.add("is-idle"); io.observe(host); });
}

// Lo mismo con las secciones de la portada que tienen muchas capas (el arco de 15 fotos, las
// tarjetas apiladas): lejos de la pantalla se ocultan y el navegador libera su memoria gráfica.
// El margen de una pantalla entera deja tiempo para volver a pintarlas antes de que se vean.
const heavy = document.querySelectorAll(".screen2, .advantages, .about-brand");
if (heavy.length && "IntersectionObserver" in window) {
  const io2 = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-far", !e.isIntersecting)), { root: scroller, rootMargin: "100% 0px" });
  heavy.forEach((s) => io2.observe(s));
}
