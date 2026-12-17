/** Сервис для получения данных репозиториев из GitHub API */

import { validateRepos, type RepoInfo } from "../types/repo";
import { APP_CONFIG } from "../config/settings";

const CACHE_KEY = "github-repos-cache";

interface CachedData {
  repos: RepoInfo[];
  fetchedAt: string;
}

/** Получить репозитории из GitHub API с кэшированием */
export async function fetchReposFromGitHub(): Promise<RepoInfo[]> {
  const cache = getCache();

  // Если есть свежий кэш — вернуть его
  if (cache && isCacheValid(cache.fetchedAt)) {
    console.log("[github] Returning cached data");
    return cache.repos;
  }

  try {
    const url = `${APP_CONFIG.apiEndpoint}/users/${APP_CONFIG.githubUsername}/repos?per_page=${APP_CONFIG.maxRepos}&sort=updated&type=owner`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": APP_CONFIG.userAgent,
        "Accept": "application/vnd.github.v3+json",
      },
    });

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
    }

    const raw = await response.json();

    // Преобразуем данные GitHub в наш формат
    const repos: RepoInfo[] = raw.map((repo: Record<string, unknown>) => ({
      name: String(repo.name ?? ""),
      lang: repo.language ? String(repo.language) : null,
      stars: typeof repo.stargazers_count === "number" ? repo.stargazers_count : 0,
      desc: repo.description ? String(repo.description) : null,
      created: repo.created_at ? new Date(repo.created_at as string).toISOString().split("T")[0] : "",
      url: String(repo.html_url ?? ""),
    }));

    const validated = validateRepos(repos);
    setCache(validated);
    console.log(`[github] Fetched ${validated.length} repos from GitHub API`);
    return validated;
  } catch (error) {
    console.warn("[github] Fetch failed, using fallback data:", error);
    // При ошибке — вернуть кэш или пустой массив
    if (cache) {
      console.log("[github] Returning stale cache");
      return cache.repos;
    }
    return [];
  }
}

/** Проверка валидности кэша (5 минут) */
function isCacheValid(fetchedAt: string): boolean {
  const now = Date.now();
  const fetched = new Date(fetchedAt).getTime();
  return now - fetched < APP_CONFIG.autoRefreshIntervalMs;
}

/** Получить данные из localStorage */
function getCache(): CachedData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Сохранить данные в localStorage */
function setCache(repos: RepoInfo[]): void {
  try {
    const data: CachedData = {
      repos,
      fetchedAt: new Date().toISOString(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("[github] Failed to cache data:", e);
  }
}

/** Очистить кэш */
export function clearCache(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
    console.log("[github] Cache cleared");
  } catch (e) {
    console.warn("[github] Failed to clear cache:", e);
  }
}
