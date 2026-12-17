import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { langColor, type RepoInfo } from "./data/repos";
import { useRepos } from "./hooks/useRepos";
import { LoadingIndicator } from "./components/LoadingIndicator";

/* ============================== Types ============================== */

type NodeKind = "center" | "hub" | "repo";

interface WebNode {
  id: string;
  kind: NodeKind;
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  pinned: boolean;
  lang?: string | null;
  repo?: RepoInfo;
}

interface WebLink {
  a: WebNode;
  b: WebNode;
  rest: number;
  strength: number;
}

interface Camera {
  x: number;
  y: number;
  zoom: number;
}

/* ============================== Particle System ============================== */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
}

/* ============================== Graph ============================== */

function buildGraph(repos: RepoInfo[]): { nodes: WebNode[]; links: WebLink[] } {
  const nodes: WebNode[] = [];
  const links: WebLink[] = [];

  const center: WebNode = {
    id: "center",
    kind: "center",
    label: "@ZemNyux",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 30,
    color: "#58a6ff",
    phase: Math.random() * Math.PI * 2,
    pinned: true,
  };
  nodes.push(center);

  // Language "branch" hubs
  const langs = Array.from(new Set(repos.map((r) => r.lang ?? "Other")));
  const hubs = new Map<string, WebNode>();
  langs.forEach((lang, i) => {
    const count = repos.filter((r) => (r.lang ?? "Other") === lang).length;
    const angle = (i / langs.length) * Math.PI * 2;
    const hub: WebNode = {
      id: `hub:${lang}`,
      kind: "hub",
      label: lang,
      x: Math.cos(angle) * 260,
      y: Math.sin(angle) * 260,
      vx: 0,
      vy: 0,
      r: Math.min(24, 13 + count * 0.9),
      color: langColor(lang === "Other" ? null : lang),
      phase: Math.random() * Math.PI * 2,
      pinned: false,
      lang,
    };
    nodes.push(hub);
    hubs.set(lang, hub);
    links.push({ a: center, b: hub, rest: 240, strength: 0.012 });
  });

  // Repository nodes hanging on their language hub
  repos.forEach((repo, i) => {
    const lang = repo.lang ?? "Other";
    const hub = hubs.get(lang)!;
    const angle = (i / repos.length) * Math.PI * 2 * 3.7;
    const node: WebNode = {
      id: `repo:${repo.name}`,
      kind: "repo",
      label: repo.name,
      x: hub.x + Math.cos(angle) * (90 + Math.random() * 60),
      y: hub.y + Math.sin(angle) * (90 + Math.random() * 60),
      vx: 0,
      vy: 0,
      r: Math.min(14, 6 + repo.stars * 1.6),
      color: langColor(repo.lang),
      phase: Math.random() * Math.PI * 2,
      pinned: false,
      lang: repo.lang,
      repo,
    };
    nodes.push(node);
    links.push({ a: hub, b: node, rest: 95, strength: 0.02 });
  });

  return { nodes, links };
}

/* ============================== Component ============================== */

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  /* ---------- fetch repos data ---------- */
  const { repos, loading, error, lastUpdated, refresh, clearCache } = useRepos();

  const graph = useMemo(() => buildGraph(repos), [repos]);
  const nodesRef = useRef<WebNode[]>(graph.nodes);
  const linksRef = useRef<WebLink[]>(graph.links);

  const camRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const camTargetRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const pausedRef = useRef(false);
  const hoverRef = useRef<WebNode | null>(null);
  const dragNodeRef = useRef<WebNode | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const downInfoRef = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null);
  const searchRef = useRef("");
  const activeLangRef = useRef<string | null>(null);
  const selectedNodeRef = useRef<WebNode | null>(null);

  /* ---------- particle system ---------- */
  const particlesRef = useRef<Particle[]>([]);
  const MAX_PARTICLES = 600;

  /* ---------- energy flow particles ---------- */
  interface FlowParticle {
    t: number;
    speed: number;
    linkIdx: number;
    size: number;
    alpha: number;
  }
  const flowsRef = useRef<FlowParticle[]>([]);

  function spawnParticles(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      if (particlesRef.current.length >= MAX_PARTICLES) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.5 + 0.3;
      particlesRef.current.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: Math.random() * 2 + 1,
        size: Math.random() * 3 + 1,
        color,
        alpha: 1,
      });
    }
  }

  const [selected, setSelected] = useState<WebNode | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeLang, setActiveLang] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);

  const langs = useMemo(() => {
    const counts = new Map<string, number>();
    repos.forEach((r) => {
      const l = r.lang ?? "Other";
      counts.set(l, (counts.get(l) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [repos]);

  const totalStars = useMemo(() => repos.reduce((s, r) => s + r.stars, 0), [repos]);

  /* ---------- coordinate helpers ---------- */

  const worldToScreen = useCallback((wx: number, wy: number, cam: Camera, cw: number, ch: number) => {
    return { sx: (wx - cam.x) * cam.zoom + cw / 2, sy: (wy - cam.y) * cam.zoom + ch / 2 };
  }, []);

  const screenToWorld = useCallback((sx: number, sy: number, cam: Camera, cw: number, ch: number) => {
    return { wx: (sx - cw / 2) / cam.zoom + cam.x, wy: (sy - ch / 2) / cam.zoom + cam.y };
  }, []);

  const nodeAt = useCallback(
    (sx: number, sy: number, cw: number, ch: number): WebNode | null => {
      const cam = camRef.current;
      const ns = nodesRef.current;
      for (let i = ns.length - 1; i >= 0; i--) {
        const n = ns[i];
        const p = worldToScreen(n.x, n.y, cam, cw, ch);
        const rr = Math.max(n.r * cam.zoom, 10) + 5;
        const dx = sx - p.sx;
        const dy = sy - p.sy;
        if (dx * dx + dy * dy <= rr * rr) return n;
      }
      return null;
    },
    [worldToScreen]
  );

  /* ---------- main animation loop ---------- */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let cw = 0;
    let ch = 0;

    // Enhanced starfield with parallax + depth layers
    const stars = Array.from({ length: 320 }, () => ({
      x: Math.random() * 2400,
      y: Math.random() * 1600,
      size: Math.random() * 2.2 + 0.2,
      depth: Math.random() * 0.5 + 0.03,
      tw: Math.random() * 2.5 + 0.4,
      ph: Math.random() * Math.PI * 2,
    }));

    // Background nebula clouds (world-space)
    const nebulaClouds = Array.from({ length: 8 }, () => ({
      x: Math.random() * 1600 - 400,
      y: Math.random() * 1200 - 300,
      r: Math.random() * 350 + 150,
      color: ["#1a3a6e", "#3a1a6e", "#1a6e4a", "#6e3a1a", "#1a5a6e"][Math.floor(Math.random() * 5)],
      depth: Math.random() * 0.3 + 0.05,
      phase: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = canvas.clientWidth;
      ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const isHighlighted = (n: WebNode): boolean => {
      const q = searchRef.current.trim().toLowerCase();
      if (q && n.label.toLowerCase().includes(q)) return true;
      const lang = activeLangRef.current;
      if (lang) {
        if (n.kind === "hub") return n.lang === lang;
        if (n.kind === "repo") return (n.lang ?? "Other") === lang;
        return true;
      }
      return false;
    };

    const connectedToHover = (link: WebLink, h: WebNode | null): boolean =>
      !!h && (link.a === h || link.b === h);

    // Energy flow particles along links (flowsRef is declared at top level)

    const step = (dt: number) => {
      const ns = nodesRef.current;
      const ls = linksRef.current;
      const t = performance.now() / 1000;

      // repulsion
      for (let i = 0; i < ns.length; i++) {
        const a = ns[i];
        for (let j = i + 1; j < ns.length; j++) {
          const b = ns[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 40000 || d2 < 1) continue;
          const d = Math.sqrt(d2);
          let f = (2600 / d2) * (a.kind === "repo" && b.kind === "repo" ? 0.6 : 1);
          if (f > 3) f = 3;
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          if (!a.pinned) { a.vx += fx; a.vy += fy; }
          if (!b.pinned) { b.vx -= fx; b.vy -= fy; }
        }
      }

      // springs
      for (const l of ls) {
        const dx = l.b.x - l.a.x;
        const dy = l.b.y - l.a.y;
        const d = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const f = (d - l.rest) * l.strength;
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        if (!l.a.pinned) { l.a.vx += fx; l.a.vy += fy; }
        if (!l.b.pinned) { l.b.vx -= fx; l.b.vy -= fy; }
      }

      // Gravity: center pulls everything gently (realistic orbital feel)
      for (const n of ns) {
        if (n.pinned || n.kind === "center") continue;
        const dx = 0 - n.x;
        const dy = 0 - n.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 1) {
          const gravForce = 80 / (dist + 50); // soft gravity falloff
          n.vx += (dx / dist) * gravForce * dt * 60;
          n.vy += (dy / dist) * gravForce * dt * 60;
        }
      }

      // integrate + keep the web alive
      for (const n of ns) {
        if (n.pinned) { n.vx = 0; n.vy = 0; continue; }

        // organic drift with turbulence
        n.vx += Math.sin(t * 0.7 + n.phase) * 0.05;
        n.vy += Math.cos(t * 0.6 + n.phase * 1.3) * 0.05;

        // soft pull toward origin (compactness)
        n.vx -= n.x * 0.0004;
        n.vy -= n.y * 0.0004;

        // damping
        n.vx *= 0.86;
        n.vy *= 0.86;

        const sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (sp > 14) { n.vx = (n.vx / sp) * 14; n.vy = (n.vy / sp) * 14; }
        n.x += n.vx * dt * 60;
        n.y += n.vy * dt * 60;
      }

      // Spawn ambient particles around hubs and center
      for (const n of ns) {
        if (n.kind === "repo") continue;
        const sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (sp > 2 || Math.sin(t * 3 + n.phase) > 0.95) {
          spawnParticles(n.x, n.y, 1, n.color);
        }
      }

      // Update energy flows along links
      for (let i = 0; i < ls.length; i++) {
        if (Math.random() < 0.03) {
          flowsRef.current.push({ t: 0, speed: Math.random() * 0.4 + 0.2, linkIdx: i, size: Math.random() * 2 + 1, alpha: 1 });
        }
      }

      // Update flow particles
      const flows = flowsRef.current;
      for (let i = flows.length - 1; i >= 0; i--) {
        flows[i].t += flows[i].speed * dt;
        if (flows[i].t > 1) flows.splice(i, 1);
      }

      // Update particles
      const ps = particlesRef.current;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.life += dt;
        if (p.life >= p.maxLife) { ps.splice(i, 1); continue; }
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.alpha = 1 - (p.life / p.maxLife);
      }

      // Cap particles
      while (ps.length > MAX_PARTICLES) ps.shift();
    };

    const draw = (now: number) => {
      const t = now / 1000;
      const cam = camRef.current;
      const target = camTargetRef.current;

      // smooth camera flight
      cam.x += (target.x - cam.x) * 0.1;
      cam.y += (target.y - cam.y) * 0.1;
      cam.zoom += (target.zoom - cam.zoom) * 0.12;

      ctx.clearRect(0, 0, cw, ch);

      // background gradient
      const bg = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
      bg.addColorStop(0, "#0d1526");
      bg.addColorStop(0.55, "#080c17");
      bg.addColorStop(1, "#05070d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      // nebula clouds (world-space parallax)
      for (const nc of nebulaClouds) {
        const sx = ((nc.x - cam.x * nc.depth * 0.3) % (cw + nc.r * 2)) ;
        const sy = ((nc.y - cam.y * nc.depth * 0.3) % (ch + nc.r * 2));
        // wrap-around nebula rendering
        for (let wx = -1; wx <= 1; wx++) {
          for (let wy = -1; wy <= 1; wy++) {
            const nx = sx + wx * (cw + nc.r * 2);
            const ny = sy + wy * (ch + nc.r * 2);
            const neb = ctx.createRadialGradient(nx, ny, 0, nx, ny, nc.r);
            const pulse = 0.5 + 0.3 * Math.sin(t * 0.4 + nc.phase);
            neb.addColorStop(0, hexA(nc.color, 0.06 * pulse));
            neb.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = neb;
            ctx.fillRect(nx - nc.r, ny - nc.r, nc.r * 2, nc.r * 2);
          }
        }
      }

      // twinkling stars with parallax
      for (const s of stars) {
        const sx = (((s.x - cam.x * s.depth * cam.zoom) % cw) + cw) % cw;
        const sy = (((s.y - cam.y * s.depth * cam.zoom) % ch) + ch) % ch;
        const alpha = 0.25 + 0.75 * Math.abs(Math.sin(t * s.tw + s.ph));
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillStyle = "#cfe4ff";
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const ns = nodesRef.current;
      const ls = linksRef.current;
      const h = hoverRef.current;
      const sel = selectedNodeRef.current;
      const focus = h ?? sel;

      // ─── Links with energy flow effects ───
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i];
        const pa = worldToScreen(l.a.x, l.a.y, cam, cw, ch);
        const pb = worldToScreen(l.b.x, l.b.y, cam, cw, ch);
        const hot = connectedToHover(l, focus);
        const lit = isHighlighted(l.b) || isHighlighted(l.a);

        // base line
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        if (hot) {
          ctx.strokeStyle = "rgba(120,190,255,0.85)";
          ctx.lineWidth = 2 * cam.zoom;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -t * 30;
        } else if (lit) {
          ctx.strokeStyle = l.b.color;
          ctx.globalAlpha = 0.7;
          ctx.lineWidth = 1.6 * cam.zoom;
          ctx.setLineDash([]);
        } else {
          // subtle gradient for base links
          const grad = ctx.createLinearGradient(pa.sx, pa.sy, pb.sx, pb.sy);
          grad.addColorStop(0, hexA(l.a.color, 0.15));
          grad.addColorStop(0.5, hexA("#3b6ea5", 0.25));
          grad.addColorStop(1, hexA(l.b.color, 0.15));
          ctx.strokeStyle = grad;
          ctx.globalAlpha = l.a.kind === "center" ? 0.3 : 0.16;
          ctx.lineWidth = Math.max(1, 1.1 * cam.zoom);
          ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // energy flow particles along this link
        for (const fp of flowsRef.current) {
          if (fp.linkIdx !== i) continue;
          const ft = fp.t;
          const fx = pa.sx + (pb.sx - pa.sx) * ft;
          const fy = pa.sy + (pb.sy - pa.sy) * ft;
          ctx.beginPath();
          ctx.arc(fx, fy, fp.size * cam.zoom, 0, Math.PI * 2);
          ctx.fillStyle = hexA("#79c0ff", fp.alpha * 0.6);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
      }

      // ─── Particles (screen-space) ───
      const ps = particlesRef.current;
      for (const p of ps) {
        const sp = worldToScreen(p.x, p.y, cam, cw, ch);
        ctx.beginPath();
        ctx.arc(sp.sx, sp.sy, p.size * cam.zoom * p.alpha, 0, Math.PI * 2);
        ctx.fillStyle = hexA(p.color, p.alpha * 0.7);
        ctx.fill();
      }

      // ─── Nodes ───
      const order = [...ns].sort((a, b) => {
        const w = (n: WebNode) => (n.kind === "repo" ? 0 : n.kind === "hub" ? 1 : 2);
        return w(a) - w(b);
      });

      for (const n of order) {
        const p = worldToScreen(n.x, n.y, cam, cw, ch);
        const pulse = 1 + 0.09 * Math.sin(t * 2 + n.phase);
        const r = n.r * pulse * cam.zoom;
        const hot = n === focus;
        const lit = isHighlighted(n);
        const isSel = sel?.id === n.id;

        // outer glow (bloom)
        const glowR = r * (hot || isSel ? 4.5 : lit ? 3.2 : 2.4);
        const glow = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, glowR);
        glow.addColorStop(0, hexA(n.color, hot || isSel ? 0.65 : lit ? 0.35 : 0.18));
        glow.addColorStop(0.4, hexA(n.color, (hot || isSel ? 0.2 : lit ? 0.12 : 0.05)));
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2);
        ctx.fill();

        // orbital rings for hubs and center (multiple rotating rings)
        if (n.kind === "hub" || n.kind === "center") {
          const ringCount = n.kind === "center" ? 3 : 2;
          for (let ri = 0; ri < ringCount; ri++) {
            const ringR = r + (8 + ri * 7) * cam.zoom;
            const ringPhase = t * (1.5 + ri * 0.4) + n.phase + ri * Math.PI / 3;
            ctx.beginPath();
            // elliptical orbit for realism
            ctx.ellipse(p.sx, p.sy, ringR, ringR * (0.65 + 0.15 * Math.sin(ringPhase)), ringPhase - Math.PI / 4, 0, Math.PI * 2);
            const ringAlpha = hot ? 0.8 : 0.35;
            ctx.strokeStyle = hexA(n.color, ringAlpha);
            ctx.lineWidth = (1 + ri * 0.3) * cam.zoom;
            ctx.setLineDash([3 + ri * 2, 6 + ri * 4]);
            ctx.lineDashOffset = -t * (18 + ri * 8);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // energy ring — solid rotating glow
          const eRingR = r + 5 * cam.zoom;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, eRingR, 0, Math.PI * 2);
          ctx.strokeStyle = hexA(n.color, hot ? 0.7 : 0.3);
          ctx.lineWidth = 1.2 * cam.zoom;
          ctx.stroke();
        }

        // body (gradient sphere)
        const body = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.3, r * 0.1, p.sx, p.sy, r);
        body.addColorStop(0, lighten(n.color, hot ? 0.55 : 0.25));
        body.addColorStop(0.7, n.color);
        body.addColorStop(1, darken(n.color, 0.3));
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // specular highlight (realistic sphere look)
        const spec = ctx.createRadialGradient(p.sx - r * 0.35, p.sy - r * 0.35, 0, p.sx - r * 0.35, p.sy - r * 0.35, r * 0.6);
        spec.addColorStop(0, "rgba(255,255,255,0.35)");
        spec.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = spec;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // selection ring (pulsing)
        if (isSel) {
          const selPulseR = r + 10 + 3 * Math.sin(t * 3);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, selPulseR, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.lineWidth = 2;
          ctx.stroke();

          // second ring offset
          const selPulseR2 = r + 16 + 4 * Math.sin(t * 3 + Math.PI);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, selPulseR2, 0, Math.PI * 2);
          ctx.strokeStyle = hexA(n.color, 0.5);
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // hover glow ring
        if (hot && !isSel) {
          const hotPulseR = r + 8 + 2 * Math.sin(t * 4);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, hotPulseR, 0, Math.PI * 2);
          ctx.strokeStyle = hexA("#ffffff", 0.6 + 0.3 * Math.sin(t * 5));
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // center avatar text
        if (n.kind === "center") {
          ctx.fillStyle = "#04070d";
          ctx.font = `bold ${Math.max(11, r * 0.62)}px "Segoe UI", system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("ZN", p.sx, p.sy);

          // center pulse ring (big slow)
          const bigPulseR = r + 20 * cam.zoom + 8 * Math.sin(t * 1.5);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, bigPulseR, 0, Math.PI * 2);
          ctx.strokeStyle = hexA("#58a6ff", 0.15 + 0.1 * Math.sin(t * 1.5));
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 12]);
          ctx.lineDashOffset = -t * 15;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // labels
        const showLabel = n.kind !== "repo" || cam.zoom > 1.15 || hot || lit || isSel;
        if (showLabel) {
          ctx.font = `${n.kind === "repo" ? 11 : 12.5}px "Segoe UI", system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          const lx = p.sx;
          const ly = p.sy + r + 5;
          if (hot || isSel || lit || n.kind !== "repo") {
            ctx.fillStyle = "rgba(4,7,13,0.65)";
            const w = ctx.measureText(n.label).width + 10;
            roundRect(ctx, lx - w / 2, ly - 2, w, 16, 5);
            ctx.fill();
          }
          ctx.fillStyle = hot || isSel ? "#ffffff" : lit ? "#dbe7ff" : "rgba(190,205,230,0.85)";
          ctx.fillText(n.label, lx, ly);
        }
      }

      // ─── Tooltip for hovered node ───
      if (h && h !== dragNodeRef.current) {
        const p = worldToScreen(h.x, h.y, cam, cw, ch);
        const lines: string[] = [h.label];
        if (h.kind === "repo" && h.repo) {
          if (h.repo.lang) lines.push(h.repo.lang);
          lines.push(`${h.repo.stars} star${h.repo.stars === 1 ? "" : "s"}`);
        } else if (h.kind === "hub" && h.lang) {
          lines.push(`${repos.filter((r) => (r.lang ?? "Other") === h.lang).length} repos`);
        } else if (h.kind === "center") {
          lines.push(`${repos.length} public repos`);
        }
        ctx.font = '12px "Segoe UI", system-ui, sans-serif';
        const w = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 22;
        const boxH = lines.length * 16 + 14;
        let bx = p.sx + 14;
        let by = p.sy - boxH - 10;
        if (bx + w > cw - 8) bx = p.sx - w - 14;
        if (by < 8) by = p.sy + 14;
        ctx.fillStyle = "rgba(10,16,28,0.92)";
        roundRect(ctx, bx, by, w, boxH, 8);
        ctx.fill();
        ctx.strokeStyle = hexA(h.color, 0.8);
        ctx.lineWidth = 1;
        ctx.stroke();
        lines.forEach((line, i) => {
          ctx.fillStyle = i === 0 ? "#ffffff" : "#9fb6d9";
          ctx.fillText(line, bx + 11, by + 10 + i * 16);
        });
      }

      // ─── Vignette ───
      const vig = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.45, cw / 2, ch / 2, Math.max(cw, ch) * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.5)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cw, ch);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pausedRef.current) step(dt);
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [worldToScreen]);

  /* ---------- pointer interaction (Google Maps-style zoom) ---------- */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const localPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    // Google Maps-style wheel zoom: zoom toward cursor position with smooth inertia
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;

      const cam = camRef.current;
      const target = camTargetRef.current;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;

      // Calculate world position under cursor before zoom
      const wx = (sx - cw / 2) / cam.zoom + cam.x;
      const wy = (sy - ch / 2) / cam.zoom + cam.y;

      // Apply zoom with smooth interpolation target (Google Maps style)
      const newZoom = Math.min(4.5, Math.max(0.35, cam.zoom * factor));
      target.zoom = newZoom;

      // Adjust center so the point under cursor stays fixed
      const newCamX = wx - ((sx - cw / 2) / newZoom);
      const newCamY = wy - ((sy - ch / 2) / newZoom);
      target.x = newCamX;
      target.y = newCamY;
    };

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const p = localPos(e);
      pointersRef.current.set(e.pointerId, p);
      if (pointersRef.current.size === 2) {
        const [a, b] = Array.from(pointersRef.current.values());
        pinchRef.current = {
          dist: Math.hypot(a.x - b.x, a.y - b.y),
          zoom: camRef.current.zoom,
        };
        dragNodeRef.current = null;
        return;
      }
      const hit = nodeAt(p.x, p.y, canvas.clientWidth, canvas.clientHeight);
      downInfoRef.current = { x: p.x, y: p.y, t: performance.now(), moved: false };
      if (hit) {
        dragNodeRef.current = hit;
        hit.pinned = true;
      }
    };

    const onMove = (e: PointerEvent) => {
      const p = localPos(e);
      const prev = pointersRef.current.get(e.pointerId);

      if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, p);

      // pinch zoom
      if (pointersRef.current.size === 2 && pinchRef.current) {
        const [a, b] = Array.from(pointersRef.current.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const factor = d / Math.max(pinchRef.current.dist, 1);
        const rect = canvas.getBoundingClientRect();
        const mx = (a.x + b.x) / 2 - rect.left;
        const my = (a.y + b.y) / 2 - rect.top;
        const cam = camRef.current;
        const before = screenToWorld(mx, my, cam, canvas.clientWidth, canvas.clientHeight);
        const z = Math.min(4.5, Math.max(0.35, pinchRef.current.zoom * factor));
        cam.zoom = z;
        camTargetRef.current.zoom = z;
        const after = screenToWorld(mx, my, cam, canvas.clientWidth, canvas.clientHeight);
        cam.x += after.wx - before.wx;
        cam.y += after.wy - before.wy;
        camTargetRef.current.x = cam.x;
        camTargetRef.current.y = cam.y;
        return;
      }

      const down = downInfoRef.current;

      // dragging a node
      if (dragNodeRef.current && down) {
        const cam = camRef.current;
        const w = screenToWorld(p.x, p.y, cam, canvas.clientWidth, canvas.clientHeight);
        const n = dragNodeRef.current;
        if (Math.hypot(p.x - down.x, p.y - down.y) > 4) down.moved = true;
        n.vx = (w.wx - n.x) * 0.4;
        n.vy = (w.wy - n.y) * 0.4;
        n.x += (w.wx - n.x) * 0.55;
        n.y += (w.wy - n.y) * 0.55;
        return;
      }

      // panning the background
      if (prev && down && !dragNodeRef.current) {
        const dx = p.x - prev.x;
        const dy = p.y - prev.y;
        if (Math.hypot(p.x - down.x, p.y - down.y) > 4) down.moved = true;
        const cam = camRef.current;
        cam.x -= dx / cam.zoom;
        cam.y -= dy / cam.zoom;
        camTargetRef.current.x = cam.x;
        camTargetRef.current.y = cam.y;
        return;
      }

      // hover
      const hit = nodeAt(p.x, p.y, canvas.clientWidth, canvas.clientHeight);
      hoverRef.current = hit;
      canvas.style.cursor = hit ? "pointer" : "grab";
      const label = hit ? hit.label : null;
      setHoverLabel((old) => (old === label ? old : label));
    };

    const onUp = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) pinchRef.current = null;
      const down = downInfoRef.current;
      const drag = dragNodeRef.current;
      downInfoRef.current = null;

      if (drag) {
        drag.pinned = drag.kind === "center";
        dragNodeRef.current = null;
      }

      // treat as click: no movement, short press
      if (down && !down.moved && performance.now() - down.t < 450) {
        const p = localPos(e);
        const hit = nodeAt(p.x, p.y, canvas.clientWidth, canvas.clientHeight);
        if (hit) selectNode(hit);
      }
    };

    const onDblClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const hit = nodeAt(e.clientX - rect.left, e.clientY - rect.top, canvas.clientWidth, canvas.clientHeight);
      if (hit?.repo) window.open(hit.repo.url, "_blank", "noopener");
      else if (hit?.kind === "center") window.open("https://github.com/ZemNyux", "_blank", "noopener");
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("dblclick", onDblClick);
    return () => {
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("dblclick", onDblClick);
    };
  }, [nodeAt, screenToWorld]);

  /* ---------- selection / actions ---------- */

  const selectNode = useCallback((n: WebNode) => {
    selectedNodeRef.current = n;
    setSelected(n);
    camTargetRef.current = { x: n.x, y: n.y, zoom: Math.max(camTargetRef.current.zoom, 1.7) };
  }, []);

  const resetView = useCallback(() => {
    camTargetRef.current = { x: 0, y: 0, zoom: 1 };
    selectedNodeRef.current = null;
    setSelected(null);
  }, []);

  const zoomBy = useCallback((factor: number) => {
    const cam = camRef.current;
    const z = Math.min(4.5, Math.max(0.35, cam.zoom * factor));
    camTargetRef.current = { x: cam.x, y: cam.y, zoom: z };
    cam.zoom = z;
  }, []);

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === "Space") { e.preventDefault(); togglePause(); }
      else if (e.key === "+" || e.key === "=") zoomBy(1.2);
      else if (e.key === "-") zoomBy(1 / 1.2);
      else if (e.key === "0") resetView();
      else if (e.key === "Escape") { selectedNodeRef.current = null; setSelected(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePause, zoomBy, resetView]);

  /* ---------- render UI ---------- */

  return (
    <div className="app">
      <canvas ref={canvasRef} className="web-canvas" />

      {/* Loading / sync indicator */}
      <LoadingIndicator loading={loading} error={error} lastUpdated={lastUpdated} onRefresh={refresh} onClearCache={clearCache} />

      <header className="hud hud-top">
        <div className="brand">
          <span className="brand-dot" />
          <div>
            <h1>ZemNyux · GitHub Web</h1>
            <p>
              {repos.length} repositories · {langs.length} language branches · {totalStars} stars
            </p>
          </div>
        </div>
        <div className="hud-controls">
          <input
            className="search"
            type="text"
            placeholder="Search repo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              searchRef.current = e.target.value;
            }}
          />
          <button className="btn" onClick={togglePause} title="Pause / resume physics (Space)">
            {paused ? "▶ Play" : "⏸ Pause"}
          </button>
          <button className="btn" onClick={() => zoomBy(1.25)} title="Zoom in (+)">＋</button>
          <button className="btn" onClick={() => zoomBy(1 / 1.25)} title="Zoom out (−)">－</button>
          <button className="btn" onClick={resetView} title="Reset view (0)">⌂ Reset</button>
          <a
            className="btn btn-accent"
            href="https://github.com/ZemNyux"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </header>

      <div className="hud hud-langs">
        <span className="langs-title">Branches:</span>
        {langs.map(([lang, count]) => (
          <button
            key={lang}
            className={`chip ${activeLang === lang ? "chip-active" : ""}`}
            style={{ "--chip-color": langColor(lang === "Other" ? null : lang) } as CSSProperties}
            onClick={() => {
              const next = activeLang === lang ? null : lang;
              setActiveLang(next);
              activeLangRef.current = next;
              if (!next) return;
              const hub = nodesRef.current.find((n) => n.id === `hub:${lang}`);
              if (hub) selectNode(hub);
            }}
          >
            <i className="chip-dot" />
            {lang} <b>{count}</b>
          </button>
        ))}
      </div>

      {selected && (
        <aside className="hud panel">
          <button className="panel-close" onClick={() => { selectedNodeRef.current = null; setSelected(null); }}>
            ×
          </button>
          {selected.kind === "repo" && selected.repo && (
            <>
              <span className="panel-kind" style={{ background: selected.color }}>
                repository
              </span>
              <h2>{selected.repo.name}</h2>
              {selected.repo.desc && <p className="panel-desc">{selected.repo.desc}</p>}
              <div className="panel-meta">
                <span><b style={{ color: selected.color }}>{selected.repo.lang ?? "—"}</b></span>
                <span>★ {selected.repo.stars}</span>
                <span>created {selected.repo.created}</span>
              </div>
              <div className="panel-actions">
                <a className="btn btn-accent" href={selected.repo.url} target="_blank" rel="noopener noreferrer">
                  Open on GitHub ↗
                </a>
                <button className="btn" onClick={() => selectNode(selected)}>
                  Fly to node
                </button>
              </div>
              <p className="panel-hint">Double-click on the node opens GitHub too</p>
            </>
          )}
          {selected.kind === "hub" && (
            <>
              <span className="panel-kind" style={{ background: selected.color }}>
                language branch
              </span>
              <h2>{selected.lang}</h2>
              <p className="panel-desc">
                {repos.filter((r) => (r.lang ?? "Other") === selected.lang).length} repositories connected
                to this branch.
              </p>
              <ul className="panel-list">
                {repos.filter((r) => (r.lang ?? "Other") === selected.lang).map((r) => (
                  <li key={r.name}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
          {selected.kind === "center" && (
            <>
              <span className="panel-kind" style={{ background: selected.color }}>
                profile
              </span>
              <h2>@ZemNyux</h2>
              <p className="panel-desc">
                IT STEP student · Backend direction. Every node of this web is a real public
                repository from the GitHub profile.
              </p>
              <div className="panel-meta">
                <span><b>{repos.length}</b> repos</span>
                <span>★ {totalStars}</span>
              </div>
              <div className="panel-actions">
                <a
                  className="btn btn-accent"
                  href="https://github.com/ZemNyux"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open profile ↗
                </a>
              </div>
            </>
          )}
        </aside>
      )}

      <footer className="hud hud-hint">
        scroll — zoom · drag — pan / move node · click — details · double click — open repo · space —
        pause {hoverLabel ? "· ◉ " + hoverLabel : ""}
      </footer>
    </div>
  );
}

/* ============================== helpers ============================== */

function hexA(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function lighten(hex: string, k: number): string {
  const h = hex.replace("#", "");
  const r = Math.min(255, parseInt(h.substring(0, 2), 16) + 255 * k);
  const g = Math.min(255, parseInt(h.substring(2, 4), 16) + 255 * k);
  const b = Math.min(255, parseInt(h.substring(4, 6), 16) + 255 * k);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function darken(hex: string, k: number): string {
  const h = hex.replace("#", "");
  const r = Math.max(0, parseInt(h.substring(0, 2), 16) - 255 * k);
  const g = Math.max(0, parseInt(h.substring(2, 4), 16) - 255 * k);
  const b = Math.max(0, parseInt(h.substring(4, 6), 16) - 255 * k);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}