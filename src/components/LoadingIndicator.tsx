import type { CSSProperties } from "react";

interface LoadingIndicatorProps {
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  onRefresh: () => void;
  onClearCache: () => void;
}

/** UI-индикатор загрузки данных из GitHub API */
export function LoadingIndicator({ loading, error, lastUpdated, onRefresh, onClearCache }: LoadingIndicatorProps) {
  if (!loading && !error && !lastUpdated) return null;

  return (
    <div className="hud hud-status">
      {loading && <span className="status-loading">⟳ Syncing with GitHub...</span>}
      {error && (
        <>
          <span className="status-error" style={{ "--chip-color": "#f85149" } as CSSProperties}>
            ⚠ {error}
          </span>
          <button className="btn btn-sm" onClick={onRefresh} title="Retry fetch">
            Retry
          </button>
        </>
      )}
      {lastUpdated && (
        <>
          <span className="status-updated">✓ Updated: {lastUpdated}</span>
          <button className="btn btn-sm" onClick={onClearCache} title="Clear cache and reload fallback">
            Clear Cache
          </button>
        </>
      )}
    </div>
  );
}
