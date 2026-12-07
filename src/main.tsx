import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { DapukProvider } from "@/context/DapukContext";
import { QueryProvider } from "@/app/providers/QueryProvider";
import { AppRouter } from "@/app/router/AppRouter";
import { Toaster } from "@/components/shared/Toaster";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <QueryProvider>
          <AuthProvider>
            <DapukProvider>
              <AppRouter />
              <Toaster />
            </DapukProvider>
          </AuthProvider>
        </QueryProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("[PWA] Gagal mendaftarkan service worker:", err);
    });
  });
}
