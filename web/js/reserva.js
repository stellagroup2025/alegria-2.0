// Botón «Reservar» siempre visible y ventana con el formulario de reserva. Todo botón de reserva de
// la web abre esta ventana en vez de ir directo a WhatsApp: así el mensaje llega siempre con nombre,
// teléfono, día, hora, cuántos sois y el plan. Se guarda una copia en la base (registrar_reserva,
// la misma que el formulario de Celebraciones) y se abre WhatsApp con el mensaje listo.
import { HOURS, SUPABASE, wa } from "./data.js";

const PLANES = ["Cantar y bailar", "Un cumpleaños", "Una despedida", "Viejoteca", "Noche de DJ", "Otra cosa"];
// plan elegido según el botón que se pulse (las experiencias de la web)
const PLAN_DE = { viejoteca: "Viejoteca", dj: "Noche de DJ", karaoke: "Cantar y bailar", salsa: "Cantar y bailar", cumple: "Un cumpleaños" };
const HORAS = ["20:00 – 22:00", "22:00 – 00:00", "A partir de las 00:00"];
const MIS = "mis_datos";
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const fab = document.createElement("button");
fab.type = "button";
fab.className = "fab-reserva";
fab.innerHTML = 'Reservar <span aria-hidden="true">→</span>';

const box = document.createElement("div");
box.className = "rsv";
box.inert = true;
box.innerHTML = `
  <div class="rsv-bg" data-close></div>
  <div class="rsv-panel" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="rsv-title">
    <button class="rsv-close" type="button" data-close aria-label="Cerrar">×</button>
    <form class="form rsv-form" novalidate>
      <h2 class="neon-small" id="rsv-title">Reserva tu sitio</h2>
      <p class="rsv-lead is-wide">Rellénalo y se abre WhatsApp con tu reserva lista: solo tienes que darle a enviar.</p>
      <div class="field"><label for="r-nombre">Tu nombre</label><input id="r-nombre" name="nombre" required autocomplete="name" autocapitalize="words" maxlength="80"></div>
      <div class="field"><label for="r-telefono">Tu WhatsApp</label><input id="r-telefono" name="telefono" type="tel" required autocomplete="tel" inputmode="tel" placeholder="612 345 678"></div>
      <div class="field"><label for="r-fecha">Día</label><input id="r-fecha" name="fecha" type="date" required></div>
      <div class="field"><label for="r-hora">Hora de llegada</label><select id="r-hora" name="hora" required><option value="">Elige la hora</option>${HORAS.map((h) => `<option>${h}</option>`).join("")}</select></div>
      <div class="field"><label for="r-personas">Cuántos sois</label><input id="r-personas" name="personas" type="number" min="1" max="80" required inputmode="numeric" placeholder="4"></div>
      <div class="field"><label for="r-plan">Qué plan</label><select id="r-plan" name="plan" required><option value="">Elige el plan</option>${PLANES.map((p) => `<option>${p}</option>`).join("")}</select></div>
      <div class="field is-wide"><label for="r-mensaje">Algo más (opcional)</label><textarea id="r-mensaje" name="mensaje" maxlength="1000" placeholder="Si traéis tarta, canciones que no pueden faltar, alguna sorpresa…"></textarea></div>
      <label class="form-check is-wide"><input type="checkbox" name="privacidad" required><span>He leído la <a href="privacidad#reservas">política de privacidad</a> y acepto que Alegría 2.0 guarde mi reserva para gestionarla.</span></label>
      <label class="form-check is-wide"><input type="checkbox" name="promos"><span><b>Avisadme de fiestas y promociones</b> por WhatsApp. Te das de baja cuando quieras.</span></label>
      <p class="form-error is-wide" role="alert"></p>
      <div class="form-actions">
        <button class="btn is-solid" type="submit">Enviar por WhatsApp <span aria-hidden="true">→</span></button>
        <p class="form-note">Guardamos una copia de tu reserva para no perderla.</p>
      </div>
    </form>
  </div>`;

document.body.append(fab, box);
const form = box.querySelector("form"), err = box.querySelector(".form-error"), $f = (n) => form.elements[n];
let back = null;

function open(plan) {
  const today = new Date();
  $f("fecha").min = iso(today);
  $f("fecha").max = iso(new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()));
  if (plan && PLANES.includes(plan)) $f("plan").value = plan;
  let mis = null; try { mis = JSON.parse(localStorage.getItem(MIS) || "null"); } catch {}
  if (mis) { if (!$f("nombre").value && mis.nombre) $f("nombre").value = mis.nombre; if (!$f("telefono").value && mis.telefono) $f("telefono").value = mis.telefono; }
  err.textContent = "";
  back = document.activeElement;
  box.inert = false;
  box.classList.add("is-open");
  document.documentElement.classList.add("rsv-open");
  window.__lenis?.stop();
  box.querySelector(".rsv-panel").scrollTop = 0;
  box.querySelector(".rsv-panel").focus({ preventScroll: true }); // sin abrir el teclado del móvil
}
function close() {
  if (!box.classList.contains("is-open")) return;
  box.classList.remove("is-open");
  box.inert = true;
  document.documentElement.classList.remove("rsv-open");
  window.__lenis?.start();
  back?.focus?.({ preventScroll: true });
}

fab.addEventListener("click", () => open());

// El botón fijo nunca tapa otro botón o enlace: si hay uno debajo (o pegado), se aparta (se desvanece)
// hasta que la página sigue y queda libre. Solo cuenta lo que se ve de verdad en esa zona
// (elementsFromPoint respeta recortes y capas). Las fotos grandes que se pueden pulsar (galería,
// tarjetas) no cuentan: el botón puede quedar sobre una esquina de foto, como cualquier botón flotante.
const CLICKABLE = "a, button, input, select, textarea, label, [role='button']";
function covering() {
  const f = fab.getBoundingClientRect(), m = 10;
  for (const c of document.querySelectorAll(CLICKABLE)) {
    if (fab.contains(c) || box.contains(c) || c.closest(".site-header, .menu-overlay")) continue;
    const b = c.getBoundingClientRect();
    if (!b.width || !b.height || (b.width > 300 && b.height > 200)) continue;
    const x1 = Math.max(f.left - m, b.left), x2 = Math.min(f.right + m, b.right), y1 = Math.max(f.top - m, b.top), y2 = Math.min(f.bottom + m, b.bottom);
    if (x2 <= x1 || y2 <= y1) continue;
    const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    if (document.elementsFromPoint(x, y).some((el) => c.contains(el))) return true;
  }
  return false;
}
// se comprueba al hacer scroll (como mucho cada 80 ms) y durante 1 s después, mientras se asientan
// las animaciones; y cada 400 ms por los carruseles que se mueven solos
let busyUntil = 0, last = 0, queued = false;
const check = (t) => {
  queued = false;
  if (t - last >= 80) { last = t; fab.classList.toggle("is-away", !box.classList.contains("is-open") && covering()); }
  if (t < busyUntil) { queued = true; requestAnimationFrame(check); }
};
const later = () => { busyUntil = performance.now() + 1000; if (!queued) { queued = true; requestAnimationFrame(check); } };
addEventListener("scroll", later, { passive: true, capture: true }); // ventana y contenedor de iPhone
addEventListener("resize", later);
setInterval(() => { if (!queued) { queued = true; requestAnimationFrame((t) => { last = 0; check(t); }); } }, 400);
later();
box.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

// Cualquier botón de reserva de la web abre el formulario (los enlaces se rellenan con WhatsApp en
// otros scripts; aquí se intercepta el clic antes de que el navegador lo siga).
document.addEventListener("click", (e) => {
  const a = e.target.closest('[data-href="whatsapp"], .detail-cta, .night .btn, [data-reserva]');
  if (!a || box.contains(a)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const id = a.closest(".night")?.id || document.querySelector(".intro-pin")?.dataset.noche;
  open(a.dataset.reserva || PLAN_DE[id]);
}, true);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(form);
  const fail = (msg, name) => { err.textContent = msg; $f(name).focus(); };
  if (String(f.get("nombre")).trim().length < 2) return fail("Escribe tu nombre.", "nombre");
  if (String(f.get("telefono")).replace(/\D/g, "").length < 9) return fail("Revisa tu WhatsApp: tiene que tener al menos 9 cifras.", "telefono");
  const fecha = String(f.get("fecha"));
  if (!fecha) return fail("Elige el día.", "fecha");
  if (fecha < $f("fecha").min) return fail("Ese día ya ha pasado: elige otro.", "fecha");
  const dia = new Date(fecha + "T12:00");
  if (!HOURS[dia.getDay()][1]) return fail(`Los ${HOURS[dia.getDay()][0].toLowerCase()} está cerrado: elige otro día.`, "fecha");
  if (!f.get("hora")) return fail("Elige la hora de llegada.", "hora");
  const personas = Number(f.get("personas"));
  if (!(personas >= 1 && personas <= 80)) return fail("Dinos cuántos sois (de 1 a 80).", "personas");
  if (!f.get("plan")) return fail("Elige el plan.", "plan");
  if (f.get("privacidad") !== "on") { err.textContent = "Marca la casilla de privacidad para poder enviar la reserva."; form.querySelector('[name="privacidad"]').focus(); return; }
  err.textContent = "";
  const nombre = String(f.get("nombre")).trim(), mensaje = String(f.get("mensaje") || "").trim();
  // copia en nuestra base, en segundo plano (keepalive) para que WhatsApp se abra al instante
  try {
    fetch(`${SUPABASE.url}/rest/v1/rpc/registrar_reserva`, {
      method: "POST", keepalive: true,
      headers: { apikey: SUPABASE.key, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_negocio: SUPABASE.negocio, p_nombre: nombre, p_telefono: f.get("telefono"), p_email: null,
        p_tipo: f.get("plan"), p_fecha: fecha, p_hora: f.get("hora"), p_personas: personas,
        p_mensaje: mensaje || null, p_acepta_privacidad: true, p_acepta_promos: f.get("promos") === "on",
      }),
    }).catch(() => {});
  } catch {}
  try { const mis = JSON.parse(localStorage.getItem(MIS) || "null") || {}; localStorage.setItem(MIS, JSON.stringify({ ...mis, nombre, telefono: f.get("telefono") })); } catch {}
  const text = [
    `¡Hola Alegría 2.0! Quiero reservar.`,
    `🙋 Nombre: ${nombre}`,
    `📱 WhatsApp: ${String(f.get("telefono")).trim()}`,
    `📅 Día: ${dia.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}`,
    `🕘 Llegada: ${f.get("hora")}`,
    `👥 Somos ${personas}`,
    `🎉 Plan: ${f.get("plan")}`,
    mensaje && `📝 ${mensaje}`,
  ].filter(Boolean).join("\n");
  window.open(wa(text), "_blank", "noopener");
  close();
});
