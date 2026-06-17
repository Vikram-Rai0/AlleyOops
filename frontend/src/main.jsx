import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter , useLocation} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { ErrorBoundary } from "./components/ErrorBoundary";
import App from "./App.jsx";
// main.jsx — import only what exists
import "@fontsource/bebas-neue"; // defaults to 400 ✓
import "@fontsource/dm-sans";
import "./index.css";



const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontFamily: "'DM Sans', system-ui, sans-serif", fontSize: 14 },
            duration: 3500,
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {   // ← add PROD check
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => console.log("[SW] registered", reg.scope))
      .catch((err) => console.error("[SW] registration failed", err));
  });
}