export interface RepoInfo {
  name: string;
  lang: string | null;
  stars: number;
  desc: string | null;
  created: string;
  url: string;
}

/**
 * Real snapshot of the public repositories of https://github.com/ZemNyux
 * (fetched from the GitHub API on 2026-12-16).
 */
export const REPOS: RepoInfo[] = [
  { name: "FavoriteFilmsWebAPI", lang: "C#", stars: 2, desc: "ASP.NET Core WEB API список ТОП-10 фильмов", created: "2026-09-16", url: "https://github.com/ZemNyux/FavoriteFilmsWebAPI" },
  { name: "Cplusplus", lang: "C++", stars: 2, desc: "1 lesson", created: "2025-03-13", url: "https://github.com/ZemNyux/Cplusplus" },
  { name: "Nikitabarbados", lang: null, stars: 2, desc: null, created: "2025-10-08", url: "https://github.com/ZemNyux/Nikitabarbados" },
  { name: "FavoriteFilmsMVC", lang: "C#", stars: 2, desc: "ASP.NET Core MVC список ТОП-10 фильмов из базы данных SQL Server.", created: "2026-08-26", url: "https://github.com/ZemNyux/FavoriteFilmsMVC" },
  { name: "PythonWEB", lang: "Python", stars: 2, desc: "PythonBackend.OOP. Web Application Development Using Python", created: "2026-10-15", url: "https://github.com/ZemNyux/PythonWEB" },
  { name: "JS", lang: "CSS", stars: 2, desc: "JavaScript Course", created: "2026-04-30", url: "https://github.com/ZemNyux/JS" },
  { name: "AspNetCoreInjection", lang: "C#", stars: 1, desc: null, created: "2026-10-06", url: "https://github.com/ZemNyux/AspNetCoreInjection" },
  { name: "Console-Project", lang: "C++", stars: 1, desc: null, created: "2025-05-21", url: "https://github.com/ZemNyux/Console-Project" },
  { name: "HTTPS-SMTP-MIME", lang: "C#", stars: 1, desc: null, created: "2026-08-28", url: "https://github.com/ZemNyux/HTTPS-SMTP-MIME" },
  { name: "OOP-C-", lang: "C++", stars: 1, desc: "FULL OOP C++. LETS LEARN!", created: "2025-06-01", url: "https://github.com/ZemNyux/OOP-C-" },
  { name: "React", lang: "JavaScript", stars: 1, desc: "VIte React JS", created: "2026-06-16", url: "https://github.com/ZemNyux/React" },
  { name: "VSC", lang: "Python", stars: 1, desc: "FULL CURS", created: "2026-06-12", url: "https://github.com/ZemNyux/VSC" },
  { name: "SignalRChat", lang: "HTML", stars: 1, desc: "Example chat with signalR", created: "2026-10-06", url: "https://github.com/ZemNyux/SignalRChat" },
  { name: "HTML", lang: "HTML", stars: 1, desc: "My clone repository", created: "2024-12-05", url: "https://github.com/ZemNyux/HTML" },
  { name: "ZemNyux", lang: "Python", stars: 1, desc: "README", created: "2026-08-26", url: "https://github.com/ZemNyux/ZemNyux" },
  { name: "GIT", lang: null, stars: 1, desc: "GIT", created: "2025-05-15", url: "https://github.com/ZemNyux/GIT" },
  { name: "DB", lang: "C#", stars: 1, desc: null, created: "2026-02-15", url: "https://github.com/ZemNyux/DB" },
  { name: "C", lang: "C", stars: 1, desc: "C", created: "2025-10-04", url: "https://github.com/ZemNyux/C" },
  { name: "CSharp", lang: "C#", stars: 1, desc: "FULL COURSES C#", created: "2025-10-08", url: "https://github.com/ZemNyux/CSharp" },
  { name: "Shop", lang: "CSS", stars: 1, desc: null, created: "2026-06-12", url: "https://github.com/ZemNyux/Shop" },
  { name: "CityMorgue", lang: "JavaScript", stars: 1, desc: null, created: "2026-06-22", url: "https://github.com/ZemNyux/CityMorgue" },
  { name: "city-morgue-site", lang: "JavaScript", stars: 1, desc: "City Morgue site", created: "2026-06-22", url: "https://github.com/ZemNyux/city-morgue-site" },
  { name: "ReactProject", lang: "JavaScript", stars: 1, desc: null, created: "2026-07-02", url: "https://github.com/ZemNyux/ReactProject" },
  { name: "Azure", lang: null, stars: 1, desc: "Full Course Cloud Technologies and the Use of Microsoft Azure in Application Development", created: "2025-10-17", url: "https://github.com/ZemNyux/Azure" },
  { name: "ASP.NET-Core", lang: "C#", stars: 1, desc: "FULL CURSES ASP.NET Core Backend", created: "2026-07-16", url: "https://github.com/ZemNyux/ASP.NET-Core" },
  { name: "SignalRChat2.0", lang: "HTML", stars: 1, desc: null, created: "2026-10-06", url: "https://github.com/ZemNyux/SignalRChat2.0" },
  { name: "NetlifyViteReact4", lang: "JavaScript", stars: 0, desc: null, created: "2026-06-18", url: "https://github.com/ZemNyux/NetlifyViteReact4" },
  { name: "Admin", lang: null, stars: 0, desc: null, created: "2025-12-12", url: "https://github.com/ZemNyux/Admin" },
  { name: "CityMorgue3.8", lang: "TypeScript", stars: 0, desc: "Vibecoding", created: "2026-09-04", url: "https://github.com/ZemNyux/CityMorgue3.8" },
  { name: "citymorgue2", lang: "JavaScript", stars: 0, desc: null, created: "2026-06-22", url: "https://github.com/ZemNyux/citymorgue2" },
  { name: "Store", lang: "C#", stars: 0, desc: null, created: "2026-09-12", url: "https://github.com/ZemNyux/Store" },
  { name: "Interactive-Solar-System-Demo", lang: null, stars: 0, desc: "Interactive Solar System demo with animated orbits, play/pause, speed slider and responsive design. Built with HTML5 Canvas + React.", created: "2026-12-16", url: "https://github.com/ZemNyux/Interactive-Solar-System-Demo" },
  { name: "Onetomy", lang: "HTML", stars: 0, desc: null, created: "2026-09-10", url: "https://github.com/ZemNyux/Onetomy" },
  { name: "DrawingChatSignalR", lang: "HTML", stars: 0, desc: null, created: "2026-10-06", url: "https://github.com/ZemNyux/DrawingChatSignalR" },
  { name: "Swagger-UI", lang: "C#", stars: 0, desc: "Swagger-UI.", created: "2026-09-03", url: "https://github.com/ZemNyux/Swagger-UI" },
  { name: "QWEN", lang: "JavaScript", stars: 0, desc: null, created: "2026-07-14", url: "https://github.com/ZemNyux/QWEN" },
  { name: "MVC", lang: null, stars: 0, desc: null, created: "2026-08-18", url: "https://github.com/ZemNyux/MVC" },
  { name: "CheackoutServiceYAKOS", lang: "C#", stars: 0, desc: null, created: "2026-09-12", url: "https://github.com/ZemNyux/CheackoutServiceYAKOS" },
  { name: "JS35", lang: "HTML", stars: 0, desc: null, created: "2026-06-09", url: "https://github.com/ZemNyux/JS35" },
  { name: "ASP.NET-CORE-Cookies", lang: null, stars: 0, desc: null, created: "2026-09-08", url: "https://github.com/ZemNyux/ASP.NET-CORE-Cookies" },
  { name: "Soccer.Pagination", lang: "C#", stars: 0, desc: null, created: "2026-09-19", url: "https://github.com/ZemNyux/Soccer.Pagination" },
  { name: "favorite-films-frontend", lang: "CSS", stars: 0, desc: null, created: "2026-09-16", url: "https://github.com/ZemNyux/favorite-films-frontend" },
  { name: "NewBalanceStoreReact", lang: "JavaScript", stars: 0, desc: null, created: "2026-08-22", url: "https://github.com/ZemNyux/NewBalanceStoreReact" },
  { name: "node-about.me.js", lang: "JavaScript", stars: 0, desc: null, created: "2026-07-14", url: "https://github.com/ZemNyux/node-about.me.js" },
  { name: "StoringPassword", lang: "C#", stars: 0, desc: null, created: "2026-09-08", url: "https://github.com/ZemNyux/StoringPassword" },
  { name: "Asp.Net_Logging", lang: "C#", stars: 0, desc: null, created: "2026-09-22", url: "https://github.com/ZemNyux/Asp.Net_Logging" },
  { name: "city-morgue-z.ai", lang: "JavaScript", stars: 0, desc: "Test New Chinase AI because him is better then Fable5, okey...", created: "2026-08-26", url: "https://github.com/ZemNyux/city-morgue-z.ai" },
  { name: "serverNodeJS", lang: "JavaScript", stars: 0, desc: null, created: "2026-07-07", url: "https://github.com/ZemNyux/serverNodeJS" },
  { name: "vite.react26", lang: "CSS", stars: 0, desc: null, created: "2026-07-06", url: "https://github.com/ZemNyux/vite.react26" },
  { name: "Netlify", lang: "JavaScript", stars: 0, desc: null, created: "2026-06-18", url: "https://github.com/ZemNyux/Netlify" },
  { name: "vite.react6", lang: "CSS", stars: 0, desc: null, created: "2026-06-18", url: "https://github.com/ZemNyux/vite.react6" },
  { name: "RazerPages1", lang: "HTML", stars: 0, desc: null, created: "2026-10-05", url: "https://github.com/ZemNyux/RazerPages1" },
  { name: "AspNetCoreRazor", lang: "HTML", stars: 0, desc: null, created: "2026-10-05", url: "https://github.com/ZemNyux/AspNetCoreRazor" },
  { name: "Entity-Framework-Core", lang: "C#", stars: 0, desc: null, created: "2026-08-28", url: "https://github.com/ZemNyux/Entity-Framework-Core" },
  { name: "Session", lang: "JavaScript", stars: 0, desc: null, created: "2026-09-08", url: "https://github.com/ZemNyux/Session" },
  { name: "Project-technomarket", lang: "JavaScript", stars: 0, desc: null, created: "2026-06-11", url: "https://github.com/ZemNyux/Project-technomarket" },
  { name: "repository-firebase", lang: "C#", stars: 0, desc: "repository-firebase", created: "2026-09-01", url: "https://github.com/ZemNyux/repository-firebase" },
];

/** Official GitHub language colors. */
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
