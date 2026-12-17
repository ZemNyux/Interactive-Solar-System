/** Конфигурация приложения — все настройки в одном месте */

export const APP_CONFIG = {
  /** GitHub API: имя пользователя / org */
  githubUsername: "ZemNyux",

  /** GitHub API: максимальное кол-во репозиториев при fetch (по умолчанию 100) */
  maxRepos: 100,

  /** Интервал автообновления данных (мс). 0 = отключено. По умолчанию 5 минут */
  autoRefreshIntervalMs: 5 * 60 * 1000,

  /** Базовый порт dev-сервера Vite */
  vitePort: 3000,

  /** Минимальный и максимальный зум камеры */
  zoomMin: 0.35,
  zoomMax: 4.5,

  /** Скорость автообновления (мс) для UI-индикатора "последнее обновление" */
  lastUpdatedLabelIntervalMs: 1000 * 60, // каждую минуту

  /** GitHub API endpoint */
  apiEndpoint: "https://api.github.com",

  /** User-agent для GitHub API (обязательно для v3 API) */
  userAgent: "Interactive-Solar-System",
} as const;

export type AppConfig = typeof APP_CONFIG;
