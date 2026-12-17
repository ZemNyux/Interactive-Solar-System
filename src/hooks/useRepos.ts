/** Хук для загрузки репозиториев из GitHub API с fallback */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchReposFromGitHub, clearCache as clearGithubCache } from "../services/github";
import { FALLBACK_REPOS, validateRepos, type RepoInfo } from "../data/repos";

/** Преобразует fallback данные в типизированный формат */
function toRepoInfoList(raw: Record<string, unknown>[]): RepoInfo[] {
  return raw.map((r) => ({
    name: String(r.name ?? ""),
    lang: r.lang !== null && r.lang !== undefined ? String(r.lang) : null,
    stars: typeof r.stars === "number" ? r.stars : 0,
    desc: r.desc !== null && r.desc !== undefined ? String(r.desc) : null,
    created: typeof r.created === "string" ? r.created : "",
    url: typeof r.url === "string" ? r.url : "",
  }));
}

export interface UseReposReturn {
  repos: RepoInfo[];
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  refresh: () => Promise<void>;
  clearCache: () => void;
}

/** Хук для управления данными репозиториев */
export function useRepos(): UseReposReturn {
  const [repos, setRepos] = useState<RepoInfo[]>(() => {
    // Сначала — fallback данные (мгновенная отрисовка)
    return validateRepos(toRepoInfoList(FALLBACK_REPOS));
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Ref для отслеживания mount-состояния (чтобы не обновлять state после unmount)
  const mountedRef = useRef(true);

  /** Загрузить данные из GitHub API */
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReposFromGitHub();
      if (mountedRef.current) {
        setRepos(data);
        setLastUpdated(new Date().toLocaleString("ru-RU"));
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      if (mountedRef.current) {
        setError(msg);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  /** Очистить кэш GitHub */
  const clearCache = useCallback(() => {
    clearGithubCache();
    // Перезагрузим fallback
    setRepos(validateRepos(toRepoInfoList(FALLBACK_REPOS)));
    setLastUpdated(null);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    // Загружаем данные из GitHub API при монтировании (неблокирующе)
    refresh();

    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  // Compute language distribution for UI
  useMemo(() => {
    const counts = new Map<string, number>();
    repos.forEach((r) => {
      const l = r.lang ?? "Other";
      counts.set(l, (counts.get(l) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [repos]);

  return { repos, loading, error, lastUpdated, refresh, clearCache };
}
