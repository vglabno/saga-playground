import { useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";

// Query param holding the title shown in the details dialog, so it can be shared.
export const TITLE_PARAM = "title";

export function useSelectedTitle() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const slug = searchParams.get(TITLE_PARAM) || undefined;

  // Opening adds a history entry, so the browser's back button closes it
  const open = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set(TITLE_PARAM, next);
          return params;
        },
        { state: { titleDialog: true } }
      );
    },
    [setSearchParams]
  );

  const close = useCallback(() => {
    if ((location.state as { titleDialog?: boolean } | null)?.titleDialog) {
      navigate(-1);
      return;
    }
    // Opened from a shared link: just drop the param
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.delete(TITLE_PARAM);
        return params;
      },
      { replace: true }
    );
  }, [location.state, navigate, setSearchParams]);

  return { slug, open, close };
}
