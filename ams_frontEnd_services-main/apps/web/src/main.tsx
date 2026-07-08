
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import React from "react";

import { createRoot } from "react-dom/client";

import { BrowserRouter } from "react-router-dom";

import { Toaster } from "sonner";

import { App } from "./app/App";

import { AuthProvider } from "./app/auth/AuthProvider";

import "./styles.css";

/* ====================================================== */
/* QUERY CLIENT */
/* ====================================================== */

const queryClient =
  new QueryClient({

    defaultOptions: {

      queries: {

        retry: 1,

        // A short freshness window is what stops the request storm: with
        // staleTime:0 + refetchOnMount every remount/re-observation of a
        // query fired a fresh network request, and gcTime:0 discarded the
        // cache the instant a query lost observers, so nothing could be
        // served without hitting the network. 30s dedupes the burst of
        // remounts on data-heavy pages down to one request per endpoint.
        staleTime: 30_000,

        gcTime: 5 * 60_000,

        refetchOnWindowFocus:
          false,

        refetchOnReconnect:
          true,

        // Respect staleTime on mount instead of always refetching — a
        // remount within the 30s window now reuses cache.
        refetchOnMount: true,

        networkMode:
          "online",
      },

      mutations: {

        retry: 0,

        networkMode:
          "online",
      },
    },
  });

/* ====================================================== */
/* ROOT */
/* ====================================================== */

const rootElement =
  document.getElementById(
    "root"
  );

if (!rootElement) {

  throw new Error(
    "Root element not found"
  );
}

createRoot(
  rootElement
).render(

  <QueryClientProvider
    client={queryClient}
  >

    <BrowserRouter>

      <AuthProvider>

        <App />

        <Toaster
          richColors
          closeButton
          position="top-right"
        />

      </AuthProvider>

    </BrowserRouter>

  </QueryClientProvider>
);
