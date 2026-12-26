import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { ApiError } from "./api/client";
import App from "./App";
import "./index.css";
import { USER_KEY } from "./lib/useUser";

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      // the login has ended, so go back to the login page
      if (error instanceof ApiError && error.status === 401)
        queryClient.setQueryData(USER_KEY, null);
    },
  }),
  defaultOptions: {
    // ask for new data every 10 seconds, so new leads appear by themselves
    queries: { refetchInterval: 10_000, retry: 1 },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
