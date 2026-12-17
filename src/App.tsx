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

    // starfield (screen-space with parallax)
    const stars = Array.from({ length: 240 }, () => ({
      x: Math.random() * 2200,
      y: Math.random() * 1400,
      size: Math.random() * 1.6 + 0.3,
      depth: Math.random() * 0.35 + 0.05,
      tw: Math.random() * 2 + 0.5,
      ph: Math.random() * Math.PI * 2,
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

    const step = (dt: number) => {
      const ns = nodesRef.current;
      const ls = linksRef.current;

      // repulsion
      for (let i = 0; i < ns.length; i++) {
        const a = ns[i];
        for (let j = i + 1; j < ns.length; j++) {
          const b = ns[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 40000 || d2 < 1) continue; // repel only within 200px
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

      // integrate + keep the web alive
      const t = performance.now() / 1000;
      for (const n of ns) {
        if (n.pinned) { n.vx = 0; n.vy = 0; continue; }
        // gentle organic drift
        n.vx += Math.sin(t * 0.7 + n.phase) * 0.05;
        n.vy += Math.cos(t * 0.6 + n.phase * 1.3) * 0.05;
        // soft pull toward the world origin keeps the web compact
        n.vx -= n.x * 0.0004;
        n.vy -= n.y * 0.0004;

        n.vx *= 0.86;
        n.vy *= 0.86;
        const sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (sp > 14) { n.vx = (n.vx / sp) * 14; n.vy = (n.vy / sp) * 14; }
        n.x += n.vx * dt * 60;
        n.y += n.vy * dt * 60;
      }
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

      // background
      const bg = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
      bg.addColorStop(0, "#0d1526");
      bg.addColorStop(0.55, "#080c17");
      bg.addColorStop(1, "#05070d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      // nebula accents
      const neb1x = cw / 2 + Math.sin(t * 0.1) * 60;
      const neb1y = ch / 3 + Math.cos(t * 0.13) * 40;
      const neb = ctx.createRadialGradient(neb1x, neb1y, 0, neb1x, neb1y, 380);
      neb.addColorStop(0, "rgba(56,110,220,0.10)");
      neb.addColorStop(1, "rgba(56,110,220,0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, cw, ch);
      const neb2x = cw / 3 + Math.cos(t * 0.09) * 50;
      const neb2y = (ch * 2) / 3 + Math.sin(t * 0.11) * 40;
      const neb2 = ctx.createRadialGradient(neb2x, neb2y, 0, neb2x, neb2y, 320);
      neb2.addColorStop(0, "rgba(140,60,200,0.08)");
      neb2.addColorStop(1, "rgba(140,60,200,0)");
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, cw, ch);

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

      // links
      for (const l of ls) {
        const pa = worldToScreen(l.a.x, l.a.y, cam, cw, ch);
        const pb = worldToScreen(l.b.x, l.b.y, cam, cw, ch);
        const hot = connectedToHover(l, focus);
        const lit = isHighlighted(l.b) || isHighlighted(l.a);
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
          ctx.strokeStyle = "#3b6ea5";
          ctx.globalAlpha = l.a.kind === "center" ? 0.3 : 0.16;
          ctx.lineWidth = Math.max(1, 1.1 * cam.zoom);
          ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // nodes (repos first, then hubs, then center on top)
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

        // glow
        const glowR = r * (hot || isSel ? 3.4 : lit ? 2.8 : 2.1);
        const glow = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, glowR);
        glow.addColorStop(0, hexA(n.color, hot || isSel ? 0.55 : lit ? 0.4 : 0.22));
        glow.addColorStop(1, hexA(n.color, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2);
        ctx.fill();

        // hub rotating ring
        if (n.kind === "hub" || n.kind === "center") {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r + 6 * cam.zoom + 2, 0, Math.PI * 2);
          ctx.strokeStyle = hexA(n.color, hot ? 0.9 : 0.45);
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 7]);
          ctx.lineDashOffset = n.kind === "center" ? -t * 22 : t * 14;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // body
        const body = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.3, r * 0.1, p.sx, p.sy, r);
        body.addColorStop(0, lighten(n.color, hot ? 0.55 : 0.25));
        body.addColorStop(1, n.color);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();

        if (isSel) {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r + 9 + 2 * Math.sin(t * 3), 0, Math.PI * 2);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // center avatar text
        if (n.kind === "center") {
          ctx.fillStyle = "#04070d";
          ctx.font = `bold ${Math.max(11, r * 0.62)}px "Segoe UI", system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("ZN", p.sx, p.sy);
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

      // tooltip for hovered node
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

      // vignette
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
      window.removeEventListener("resize", resize);
    };
  }, [worldToScreen]);

  /* ---------- pointer interaction ---------- */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const localPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    };

    const zoomAt = (sx: number, sy: number, factor: number) => {
      const cam = camRef.current;
      const target = camTargetRef.current;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      const before = screenToWorld(sx, sy, cam, cw, ch);
      const z = Math.min(4.5, Math.max(0.35, cam.zoom * factor));
      cam.zoom = z;
      target.zoom = z;
      // keep the point under the cursor stable
      const after = screenToWorld(sx, sy, cam, cw, ch);
      cam.x += after.wx - before.wx;
      cam.y += after.wy - before.wy;
      target.x = cam.x;
      target.y = cam.y;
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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
