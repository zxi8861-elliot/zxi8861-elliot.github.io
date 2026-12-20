import { StrictMode } from "react";
import { startOpening } from "./opening";

// Keep the full app stylesheet out of the initial render-blocking path.
const appLoaded = startOpening();
void Promise.all([import("react-dom/client"), import("./App")]).then(([{ createRoot }, { default: App }]) => {
  appLoaded?.();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}, () => {
  // Reload the current URL, including deep links, with a fresh module graph.
  document.getElementById("hsin-opening")?.dispatchEvent(new Event("finish"));
  document.getElementById("hsin-retry")?.removeAttribute("hidden");
});
