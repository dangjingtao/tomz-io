import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import { isWeChatBrowser, unregisterSitePwa } from "./utils/wechat-pwa";
import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/500.css";
import "@fontsource/public-sans/600.css";
import "@fontsource/public-sans/700.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import App from "./App";
import ContentTimeMetaPortal from "./components/ContentTimeMetaPortal";
import WorksExperience from "./features/works/WorksExperience";
import "./features/bookshelf/emergence-life";
import "./claude.theme.css";
import "./apple.theme.css";
import "./Supabase.theme.css";
import "./tailwind.css";
import "./styles.css";
import "./styles/site-header.css";
import "./styles/pwa-update.css";
import "./styles/search-overlay.css";
import "./styles/not-found.css";
import "./styles/about-page.css";
import "./homepage.css";
import "./homepage-focus.css";
import "./blog-list.css";
import "./markdown.css";
import "./blog-detail.css";
import "./weekly.css";
import "./weekly-index.css";
import "./weekly-cover.css";
import "./weekly-shell.css";
import "./features/works/works-experience.css";
import "./features/works/works-sprite.css";
import "./features/works/works-route-fixes.css";

const themeKey = "mira-color-theme";
const defaultTheme = "claude";
const savedTheme =
  typeof window !== "undefined" ? window.localStorage.getItem(themeKey) : null;
const initialTheme =
  savedTheme === "claude" || savedTheme === "apple" || savedTheme === "supabase"
    ? savedTheme
    : defaultTheme;

// Keep the deployment root aligned with BrowserRouter's basename. GitHub Pages
// mounts the app at /tomz-io/; stripping that final slash makes the basename
// fail to match and React renders an empty shell.
const buildBase = import.meta.env.BASE_URL;
const normalizedBuildBase = buildBase === "/" ? "/" : buildBase.replace(/\/+$/, "");
const currentRoutePath =
  normalizedBuildBase !== "/" &&
  window.location.pathname.startsWith(`${normalizedBuildBase}/`)
    ? window.location.pathname.slice(normalizedBuildBase.length)
    : window.location.pathname;

if (/^\/about\/origin\/?$/.test(currentRoutePath)) {
  // Existing installed PWAs may still be controlled by an older service worker
  // that serves the SPA shell before Cloudflare can return the new 301.
  window.location.replace("https://mira.tomz.io/about/origin/");
}

if (normalizedBuildBase !== "/" && window.location.pathname === normalizedBuildBase) {
  window.history.replaceState(
    null,
    "",
    `${normalizedBuildBase}/${window.location.search}${window.location.hash}`,
  );
} else {
  const isDeploymentRoot =
    window.location.pathname === "/" ||
    (normalizedBuildBase !== "/" && window.location.pathname === `${normalizedBuildBase}/`);

  if (!isDeploymentRoot && window.location.pathname.endsWith("/")) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname.replace(/\/+$/, "")}${window.location.search}${window.location.hash}`,
    );
  }
}

document.documentElement.dataset.theme = initialTheme;

const pwaDisabled = import.meta.env.VITE_DISABLE_PWA === "1";
if (pwaDisabled || isWeChatBrowser(navigator.userAgent)) {
  // Preview builds and WeChat use normal browser navigation; retire an old
  // Workbox registration if the browser permits access to it.
  if ("serviceWorker" in navigator) {
    const worker = navigator.serviceWorker;
    const wasControlled = Boolean(worker.controller);
    const scopeUrl = new URL(buildBase, window.location.origin).href;

    void unregisterSitePwa(
      worker,
      scopeUrl,
      "caches" in window ? window.caches : undefined,
    ).then((unregistered) => {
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
    });
  }
} else {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      window.dispatchEvent(new Event("mira:pwa-update-available"));
    },
  });

  window.addEventListener("mira:pwa-update-confirmed", () => {
    void updateSW();
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={buildBase}>
      <App />
      <ContentTimeMetaPortal />
      <WorksExperience />
    </BrowserRouter>
  </React.StrictMode>,
);
