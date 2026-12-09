import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { shouldReloadForStaleChunk, isStaleChunkError } from "./lib/chunkRecovery";

// Guard: prevent SW registration in iframe/preview contexts
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if (isPreviewHost || isInIframe) {
  navigator.serviceWorker?.getRegistrations().then((registrations) => {
    registrations.forEach((r) => r.unregister());
  });
} else {
  // Register SW asynchronously to avoid render-blocking
  import("virtual:pwa-register").then(({ registerSW }) => {
    registerSW({ immediate: true });
  }).catch(() => {});
}

// Recover from stale lazy chunks after a new deploy: reload at most once per minute.
const recoverFromStaleChunk = () => {
  if (shouldReloadForStaleChunk(sessionStorage)) window.location.reload();
};
window.addEventListener("vite:preloadError", (e) => {
  e.preventDefault();
  recoverFromStaleChunk();
});
window.addEventListener("unhandledrejection", (e) => {
  if (isStaleChunkError(e.reason)) {
    e.preventDefault();
    recoverFromStaleChunk();
  }
});

createRoot(document.getElementById("root")!).render(<App />);
