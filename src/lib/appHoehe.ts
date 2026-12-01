// Home-Bildschirm-App auf iOS 26: Die Höhe für „100 %“, „100lvh“ und „bottom“ fester Elemente ist auf Seiten ohne
// Scrollen zu klein (der Bereich am Home-Balken fehlt) – unten bliebe ein Streifen, die Tab-Leiste säße zu hoch.
// Darum die echte Bildschirmhöhe aus screen (je nach Drehung) als CSS-Wert --app-h setzen und die Klasse
// „app-vollbild“ an <html>; styles.css richtet Spiel-Fenster und Tab-Leiste daran aus. Im Browser passiert nichts.

const istApp = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;

function setze() {
  const html = document.documentElement;
  if (!istApp()) { html.classList.remove("app-vollbild"); return; }
  const lang = Math.max(screen.width, screen.height), kurz = Math.min(screen.width, screen.height);
  const hoch = matchMedia("(orientation: portrait)").matches;
  const h = hoch ? lang : kurz;
  /* nur, wenn die App den ganzen Bildschirm hat (nicht im geteilten Bildschirm auf dem iPad) und iOS zu wenig meldet */
  const breit = innerWidth >= (hoch ? kurz : lang) - 1;
  if (!breit || innerHeight >= h - 1) { html.classList.remove("app-vollbild"); return; }
  html.style.setProperty("--app-h", `${h}px`);
  html.classList.add("app-vollbild");
}

export function appHoeheBeobachten() {
  setze();
  addEventListener("resize", setze);
  addEventListener("orientationchange", () => setTimeout(setze, 300));
}
