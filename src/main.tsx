import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "./auth/AuthProvider";
import App from "./App";
import "./styles.css";
import { appHoeheBeobachten } from "./lib/appHoehe";

appHoeheBeobachten();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);

/* Service Worker (public/sw.js): schneller Start und Spielen ohne Netz. Nur im fertigen Build –
   beim Entwickeln (vite) würde er alte Dateien festhalten. Fehler sind egal: die App läuft auch ohne. */
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* z. B. privates Fenster */ });
  });
}
