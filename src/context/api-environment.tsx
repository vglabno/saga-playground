import React, { createContext, useCallback, useContext } from "react";
import { useSearchParams } from "react-router";
import { APIEnvironment, API_URLS } from "@/config/api";

// Query param holding the API environment, so shared links keep it.
// Absent = production, "beta" = beta, "custom" = custom without URL yet,
// anything else = custom API URL.
export const API_PARAM = "api";

interface APIEnvironmentContextType {
  environment: APIEnvironment;
  setEnvironment: (env: APIEnvironment) => void;
  customUrl: string;
  setCustomUrl: (url: string) => void;
  baseUrl: string;
}

const APIEnvironmentContext = createContext<APIEnvironmentContextType | undefined>(undefined);

function parseApiParam(value: string | null): { environment: APIEnvironment; customUrl: string } {
  if (!value || value === "production") return { environment: "production", customUrl: "" };
  if (value === "beta") return { environment: "beta", customUrl: "" };
  if (value === "custom") return { environment: "custom", customUrl: "" };
  return { environment: "custom", customUrl: value };
}

export function APIEnvironmentProvider({ children }: { children: React.ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { environment, customUrl } = parseApiParam(searchParams.get(API_PARAM));

  const setApiParam = useCallback(
    (value: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(API_PARAM, value);
          else next.delete(API_PARAM);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setEnvironment = useCallback(
    (env: APIEnvironment) => {
      if (env === "production") setApiParam(null);
      else if (env === "beta") setApiParam("beta");
      else setApiParam(customUrl || "custom");
    },
    [setApiParam, customUrl]
  );

  const setCustomUrl = useCallback(
    (url: string) => setApiParam(url || "custom"),
    [setApiParam]
  );

  const baseUrl = environment === "custom" ? customUrl : API_URLS[environment];

  const value = {
    environment,
    setEnvironment,
    customUrl,
    setCustomUrl,
    baseUrl,
  };

  return (
    <APIEnvironmentContext.Provider value={value}>
      {children}
    </APIEnvironmentContext.Provider>
  );
}

export function useAPIEnvironment() {
  const context = useContext(APIEnvironmentContext);
  if (context === undefined) {
    throw new Error("useAPIEnvironment must be used within an APIEnvironmentProvider");
  }
  return context;
}
