import "@fontsource-variable/archivo/wdth.css"; // width axis, needed for the stamps and wide headlines
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { initPi } from "./lib/pi";
import { DB_KEY, forgetCache } from "./api/mock/db";

// Start the on-phone console once, in development only
if (import.meta.env.DEV && !("eruda" in window))
  import("eruda").then((e) => e.default.init());

const queryClient = new QueryClient();

// Demo mode: when another tab changes the demo (say @ada sends an offer), refresh this tab's screens
if (import.meta.env.VITE_USE_MOCKS === "true") {
  window.addEventListener("storage", (e) => {
    if (e.key !== DB_KEY) return;
    forgetCache();
    queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "me" });
  });
}

initPi();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
