import "@fontsource-variable/archivo/wdth.css"; // width axis, needed for the stamps and wide headlines
import "@fontsource/martian-mono/400.css";
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { initPi } from "./lib/pi";

// Start the on-phone console once, in development only
if (import.meta.env.DEV && !("eruda" in window))
  import("eruda").then((e) => e.default.init());

const queryClient = new QueryClient();

initPi();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
