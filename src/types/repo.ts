/** Типизированная информация о репозитории с валидацией */

export interface RepoInfo {
  name: string;
  lang: string | null;
  stars: number;
  desc: string | null;
  created: string;
  url: string;
}

/** Валидация одного репозитория */
function validateRepo(repo: unknown): repo is RepoInfo {
  if (!repo || typeof repo !== "object") return false;
  const r = repo as Record<string, unknown>;
  if (typeof r.name !== "string" || !r.name) return false;
  if (r.lang !== null && r.lang !== undefined && typeof r.lang !== "string") return false;
  if (typeof r.stars !== "number" || r.stars < 0) return false;
  if (r.desc !== null && r.desc !== undefined && typeof r.desc !== "string") return false;
  if (typeof r.created !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(String(r.created))) return false;
  if (typeof r.url !== "string" || !r.url.startsWith("http")) return false;
  return true;
}

/** Валидация массива репозиториев — возвращает отфильтрованный список */
export function validateRepos(raw: unknown[]): RepoInfo[] {
  if (!Array.isArray(raw)) return [];
  const validated = raw.filter(validateRepo);
  // dedup by name
  const seen = new Set<string>();
  return validated.filter((r) => {
    if (seen.has(r.name)) return false;
    seen.add(r.name);
    return true;
  });
}

/** Официальные цвета GitHub для языков */
export const LANG_COLORS: Record<string, string> = {
  "C#": "#178600",
  "C++": "#f34b7d",
  "C": "#555555",
  "JavaScript": "#f1e05a",
  "TypeScript": "#3178c6",
  "Python": "#3572A5",
  "HTML": "#e34c26",
  "CSS": "#563d7c",
};

export function langColor(lang: string | null): string {
  return (lang && LANG_COLORS[lang]) || "#8b949e";
}
