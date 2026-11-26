import { useEffect, useCallback } from "react";
import { useSearchParams } from "react-router";
import { SearchParams } from "@/features/search/types";
import { filtersToUrl, urlToFilters } from "../utils/url";
import { API_PARAM } from "@/context/api-environment";

export function useUrlFilters(initialFilters: SearchParams) {
  const [searchParams, setSearchParams] = useSearchParams();

  console.log(searchParams);
  
  // Initialize filters from URL or default values
  const initializeFilters = useCallback(() => {
    const urlFilters = urlToFilters(searchParams);
    return Object.keys(urlFilters).length > 0 ? urlFilters : initialFilters;
  }, [searchParams, initialFilters]);

  // Replace filter params, keeping the API environment param
  const setFilterParams = useCallback(
    (urlString: string, options?: { replace?: boolean }) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(urlString);
        const api = prev.get(API_PARAM);
        if (api) next.set(API_PARAM, api);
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
