// iPhone/iPad: la bajada ocurre dentro de la página (.web-scroll) y la ventana del navegador no se
// mueve. Chrome de iPhone, tras escribir la dirección (teclado abierto), dejaba bajar más allá del
// footer; si la ventana no baja, no puede pasarse. En el resto de dispositivos no cambia nada.
// Se importa antes que nada en main.js y page.js: ScrollTrigger y Lenis tienen que saber desde el
// principio dónde ocurre la bajada.
const ua = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);

export const scroller = ios ? document.createElement("div") : null;

if (scroller) {
  scroller.className = "web-scroll";
  // Todo el contenido entra en el contenedor; los scripts se quedan donde están. Los elementos
  // fijos (cabecera, menú) siguen fijos a la pantalla: el contenedor no tiene transform.
  const kids = [...document.body.childNodes].filter((n) => n.nodeName !== "SCRIPT");
  kids.forEach((n) => scroller.appendChild(n));
  document.body.prepend(scroller);
  document.documentElement.setAttribute("data-ios", "");
  // Un vídeo que se mueve de sitio se pausa: los que iban solos vuelven a empezar.
  scroller.querySelectorAll("video[autoplay]").forEach((v) => v.play?.().catch(() => {}));

  const { ScrollTrigger } = window;
  // pinType "fixed": igual que hasta ahora con la ventana; con "transform" los pines tiemblan en iOS.
  ScrollTrigger.defaults({ scroller, pinType: "fixed" });

  // La ventana no debe moverse nunca. El teclado del iPhone puede desplazarla: al cerrarlo, vuelve.
  const reset = () => {
    const el = document.activeElement;
    if (el instanceof HTMLElement && el.matches("input, textarea, select, [contenteditable]")) return;
    if (window.scrollY !== 0) window.scrollTo(0, 0);
  };
  const later = () => setTimeout(reset, 120);
  document.addEventListener("focusout", later);
  window.visualViewport?.addEventListener("resize", later);
}

// Opciones de Lenis y posición de la bajada, sea en la ventana o en el contenedor.
export const lenisOpts = scroller ? { wrapper: scroller, content: scroller } : {};
export const scrollTop = () => (scroller ? scroller.scrollTop : window.scrollY);
export const toTop = () => { if (scroller) scroller.scrollTop = 0; window.scrollTo(0, 0); };
