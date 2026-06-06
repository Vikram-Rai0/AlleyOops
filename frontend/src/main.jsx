import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { ErrorBoundary } from "./components/ErrorBoundary";
import App from "./App.jsx";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      // Admin uses sockets for live updates; avoid refetch storms on tab focus.
      refetchOnWindowFocus: false,
    },
  },
});
// At the top of src/main.jsx, before ReactDOM.createRoot(...)
const loader = document.getElementById("app-loader");
if (loader) {
  loader.style.transition = "opacity 0.3s ease";
  loader.style.opacity = "0";
  setTimeout(() => loader.remove(), 300);
}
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
              style: { fontFamily: "'Barlow',sans-serif", fontSize: 14 },
              duration: 3500,
            }}
          />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);