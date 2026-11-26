import { useEffect, useCallback } from "react";
import { useSearchParams } from "react-router";
import { SearchParams } from "@/features/search/types";
import { filtersToUrl, urlToFilters } from "../utils/url";
import { API_PARAM } from "@/context/api-environment";
import { TITLE_PARAM } from "./useSelectedTitle";

export function useUrlFilters(initialFilters: SearchParams) {
  const [searchParams, setSearchParams] = useSearchParams();

  console.log(searchParams);
  
  // Initialize filters from URL or default values
  const initializeFilters = useCallback(() => {
    const urlFilters = urlToFilters(searchParams);
    return Object.keys(urlFilters).length > 0 ? urlFilters : initialFilters;
  }, [searchParams, initialFilters]);

  // Replace filter params, keeping the API environment and open title
  const setFilterParams = useCallback(
    (urlString: string, options?: { replace?: boolean }) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(urlString);
        // Keep params that are not filters
        for (const key of [API_PARAM, TITLE_PARAM]) {
          const value = prev.get(key);
          if (value) next.set(key, value);
        }
        return next;
      }, options);
    },
    [setSearchParams]
  );

  // Update URL when filters change
  const updateFilters = useCallback(
    (newFilters: SearchParams) => {
      setFilterParams(filtersToUrl(newFilters), { replace: true });
    },
    [setFilterParams]
  );

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilterParams("");
  }, [setFilterParams]);

  // Handle browser navigation
  useEffect(() => {
    const handlePopState = () => {
      const urlFilters = urlToFilters(searchParams);
      if (Object.keys(urlFilters).length === 0) {
        updateFilters(initialFilters);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [searchParams, initialFilters, updateFilters]);

  return {
    filters: initializeFilters(),
    updateFilters,
    clearFilters,
  };
}
