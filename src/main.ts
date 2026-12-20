import "@fontsource/public-sans/latin-400.css";
import "@fontsource/public-sans/latin-600.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./styles.css";
import "./markdown.css";
import "./home.css";
import "./explore.css";
import "./client/menu";
import { isWeChatBrowser, unregisterSitePwa } from "./utils/wechat-pwa";

// Reading, navigation and the search directory remain in the HTML when a
// deployment retires a lazy chunk or the article reopens without a network.
function unavailable(error: unknown) {
  console.warn("Optional enhancement unavailable", error);
}

if (document.querySelector("[data-search]")) void import("./client/search").catch(unavailable);
if (document.querySelector("[data-sky]")) void import("./client/sky").catch(unavailable);
if (document.querySelector("[data-stars]")) void import("./client/tree").catch(unavailable);
if (document.querySelector("[data-mermaid]")) void import("./client/diagrams").catch(unavailable);
if (document.querySelector("[data-emergence-life-game]"))
  void import("./features/bookshelf/emergence-life").catch(unavailable);

const buildBase = import.meta.env.BASE_URL;
const pwaDisabled = import.meta.env.VITE_DISABLE_PWA === "1";
if (pwaDisabled || isWeChatBrowser(navigator.userAgent)) {
  // Preview builds and WeChat use normal browser navigation; retire an old
  // Workbox registration if the browser permits access to it.
  if ("serviceWorker" in navigator) {
    const worker = navigator.serviceWorker;
    const wasControlled = Boolean(worker.controller);
    const scopeUrl = new URL(buildBase, window.location.origin).href;

    void unregisterSitePwa(worker, scopeUrl, "caches" in window ? window.caches : undefined).then(
      (unregistered) => {
        if (!unregistered || !wasControlled) return;
        try {
          // Unregistering takes effect on the next navigation. Reload once so
          // an already controlled page can leave the stale worker behind.
          const reloadKey = pwaDisabled ? "tomz:preview-pwa-retired" : "tomz:wechat-pwa-retired";
          if (window.sessionStorage.getItem(reloadKey) === "1") return;
          window.sessionStorage.setItem(reloadKey, "1");
          window.location.reload();
        } catch {
          // Restricted WebView storage must never prevent normal page rendering.
        }
      },
    );
  }
} else if ("serviceWorker" in navigator && import.meta.env.PROD) {
  const register = () => void import("./client/pwa").catch(unavailable);
  if (!navigator.onLine) window.addEventListener("online", register, { once: true });
  else if ("requestIdleCallback" in window) requestIdleCallback(register, { timeout: 1800 });
  else setTimeout(register, 0);
}

const artwork = document.querySelector<HTMLImageElement>("[data-comic-cover]");
if (artwork) {
  // Use the historic local thumbnail when the independent R2 host is unavailable.
  const fallback = () => {
    artwork.removeAttribute("srcset");
    artwork.removeAttribute("sizes");
    artwork.alt = "《余光·上》实验版封面缩略图";
    artwork.classList.add("thumbnail");
  };
  if (artwork.complete && !artwork.naturalWidth) fallback();
  else artwork.addEventListener("error", fallback, { once: true });
}

const comic = document.querySelector<HTMLButtonElement>("[data-comic]");
if (comic && "HTMLDialogElement" in window) {
  comic.hidden = false;
  comic.addEventListener("click", async () => {
    try {
      const { openReader } = await import("./features/works/open");
      openReader(comic);
    } catch {
      comic.textContent = "画册未能载入，点击重试或逐页浏览";
    }
  });
}
