import React, { useRef, useEffect, useState, useCallback } from 'react';

interface Planet {
  name: string;
  color: string;
  radius: number;
  orbitRadius: number;
  speed: number;
  diameter: string;
  distance: string;
  period: string;
  moons: string;
  type: string;
  fact: string;
  gradient: string[];
  hasRings?: boolean;
  currentX?: number;
  currentY?: number;
}

const planetsData: Planet[] = [
  {
    name: 'Mercury',
    color: '#b5b5b5',
    radius: 4,
    orbitRadius: 60,
    speed: 4.15,
    diameter: '4,879 km',
    distance: '57.9 million km',
    period: '88 days',
    moons: '0',
    type: 'Terrestrial Planet',
    fact: 'Mercury is the smallest planet and closest to the Sun. A day on Mercury lasts 59 Earth days, but a year is only 88 days!',
    gradient: ['#b5b5b5', '#8a8a8a']
  },
  {
    name: 'Venus',
    color: '#e8c56d',
    radius: 7,
    orbitRadius: 95,
    speed: 1.62,
    diameter: '12,104 km',
    distance: '108.2 million km',
    period: '225 days',
    moons: '0',
    type: 'Terrestrial Planet',
    fact: 'Venus spins backwards compared to most planets! It\'s the hottest planet in our solar system with surface temperatures of 465°C.',
    gradient: ['#e8c56d', '#c4943a']
  },
  {
    name: 'Earth',
    color: '#4d9de0',
    radius: 8,
    orbitRadius: 135,
    speed: 1.0,
    diameter: '12,756 km',
    distance: '149.6 million km',
    period: '365.25 days',
    moons: '1',
    type: 'Terrestrial Planet',
    fact: 'Earth is the only known planet with liquid water on its surface and the only place we know of that supports life!',
    gradient: ['#4d9de0', '#2d7ab8', '#3a9144']
  },
  {
    name: 'Mars',
    color: '#e07745',
    radius: 6,
    orbitRadius: 175,
    speed: 0.53,
    diameter: '6,792 km',
    distance: '227.9 million km',
    period: '687 days',
    moons: '2',
    type: 'Terrestrial Planet',
    fact: 'Mars has the tallest volcano in the solar system — Olympus Mons at 21.9 km high, nearly 2.5 times the height of Everest!',
    gradient: ['#e07745', '#b85a2f']
  },
  {
    name: 'Jupiter',
    color: '#c88b3a',
    radius: 18,
    orbitRadius: 240,
    speed: 0.084,
    diameter: '142,984 km',
    distance: '778.6 million km',
    period: '11.86 years',
    moons: '95',
    type: 'Gas Giant',
    fact: 'Jupiter is so large that all other planets in our solar system could fit inside it. Its Great Red Spot is a storm larger than Earth!',
    gradient: ['#c88b3a', '#a67230', '#d4a053', '#8b6225']
  },
  {
    name: 'Saturn',
    color: '#e8d082',
    radius: 15,
    orbitRadius: 310,
    speed: 0.034,
    diameter: '120,536 km',
    distance: '1.43 billion km',
    period: '29.46 years',
    moons: '146',
    type: 'Gas Giant',
    fact: 'Saturn\'s rings are made of ice and rock particles. The planet is so light it would float if you could find a bathtub big enough!',
    gradient: ['#e8d082', '#c4a84e'],
    hasRings: true
  },
  {
    name: 'Uranus',
    color: '#7ec8c8',
    radius: 11,
    orbitRadius: 370,
    speed: 0.012,
    diameter: '51,118 km',
    distance: '2.87 billion km',
    period: '84.01 years',
    moons: '28',
    type: 'Ice Giant',
    fact: 'Uranus rotates on its side with an axial tilt of 98°, likely caused by a collision with an Earth-sized object long ago!',
    gradient: ['#7ec8c8', '#5aa0a0']
  },
  {
    name: 'Neptune',
    color: '#4466ee',
    radius: 10,
    orbitRadius: 420,
    speed: 0.006,
    diameter: '49,528 km',
    distance: '4.50 billion km',
    period: '164.8 years',
    moons: '16',
    type: 'Ice Giant',
    fact: 'Neptune has the strongest winds in the solar system, reaching speeds of 2,100 km/h — about 9 times faster than Earth\'s fastest winds!',
    gradient: ['#4466ee', '#2244bb']
  }
];

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  twinkleSpeed: number;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const iconCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const starsRef = useRef<Star[]>([]);
  const planetsRef = useRef<Planet[]>(planetsData.map(p => ({ ...p })));

  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  const [panelVisible, setPanelVisible] = useState(false);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speedMultiplier);
  const showOrbitsRef = useRef(showOrbits);
  const showLabelsRef = useRef(showLabels);
  const selectedPlanetRef = useRef(selectedPlanet);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speedMultiplier; }, [speedMultiplier]);
  useEffect(() => { showOrbitsRef.current = showOrbits; }, [showOrbits]);
  useEffect(() => { showLabelsRef.current = showLabels; }, [showLabels]);
  useEffect(() => { selectedPlanetRef.current = selectedPlanet; }, [selectedPlanet]);

  const generateStars = useCallback((width: number, height: number) => {
    const stars: Star[] = [];
    for (let i = 0; i < 300; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.5 + 0.5,
        opacity: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005
      });
    }
    starsRef.current = stars;
  }, []);

  const drawScene = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const centerX = width / 2;
    const centerY = height / 2;
    const time = timeRef.current;
    const planets = planetsRef.current;

    // Clear and draw background
    ctx.clearRect(0, 0, width, height);
    const bgGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(width, height) * 0.7);
    bgGradient.addColorStop(0, '#0a0a2e');
    bgGradient.addColorStop(1, '#000011');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Draw stars
    starsRef.current.forEach(star => {
      const twinkle = Math.sin(time * star.twinkleSpeed * 60) * 0.3 + 0.7;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity * twinkle})`;
      ctx.fill();
    });

    // Draw orbits
    if (showOrbitsRef.current) {
      planets.forEach(planet => {
        ctx.beginPath();
        ctx.arc(centerX, centerY, planet.orbitRadius, 0, Math.PI * 2);
        const isSelected = selectedPlanetRef.current?.name === planet.name;
        ctx.strokeStyle = isSelected ? 'rgba(136, 204, 255, 0.3)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = isSelected ? 1.5 : 0.5;
        ctx.stroke();
      });
    }

    // Draw Sun
    // Sun glow
    const sunGlow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 50);
    sunGlow.addColorStop(0, 'rgba(255, 220, 50, 1)');
    sunGlow.addColorStop(0.3, 'rgba(255, 180, 0, 0.8)');
    sunGlow.addColorStop(0.6, 'rgba(255, 120, 0, 0.3)');
    sunGlow.addColorStop(1, 'rgba(255, 80, 0, 0)');
    ctx.beginPath();
    ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
    ctx.fillStyle = sunGlow;
    ctx.fill();

    // Sun core
    const sunCore = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 22);
    sunCore.addColorStop(0, '#fff8e0');
    sunCore.addColorStop(0.5, '#ffdd44');
    sunCore.addColorStop(1, '#ff9900');
    ctx.beginPath();
    ctx.arc(centerX, centerY, 22, 0, Math.PI * 2);
    ctx.fillStyle = sunCore;
    ctx.fill();

    // Sun corona
    ctx.save();
    ctx.globalAlpha = 0.1 + Math.sin(time * 2) * 0.05;
    const corona = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, 70);
    corona.addColorStop(0, 'rgba(255, 200, 50, 0.5)');
    corona.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.beginPath();
    ctx.arc(centerX, centerY, 70, 0, Math.PI * 2);
    ctx.fillStyle = corona;
    ctx.fill();
    ctx.restore();

    // Draw planets
    planets.forEach(planet => {
      const angle = time * planet.speed * 0.01;
      const x = centerX + Math.cos(angle) * planet.orbitRadius;
      const y = centerY + Math.sin(angle) * planet.orbitRadius;

      planet.currentX = x;
      planet.currentY = y;

      // Selection glow
      if (selectedPlanetRef.current?.name === planet.name) {
        ctx.beginPath();
        ctx.arc(x, y, planet.radius + 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(136, 204, 255, 0.2)';
        ctx.fill();
      }

      // Planet body
      const pGradient = ctx.createRadialGradient(
        x - planet.radius * 0.3, y - planet.radius * 0.3, 0,
        x, y, planet.radius
      );
      pGradient.addColorStop(0, planet.gradient[0]);
      pGradient.addColorStop(1, planet.gradient[planet.gradient.length - 1]);

      ctx.beginPath();
      ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
      ctx.fillStyle = pGradient;
      ctx.fill();

      // Saturn's rings
      if (planet.hasRings) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x, y, planet.radius * 2.2, planet.radius * 0.5, -0.3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(210, 180, 100, 0.6)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x, y, planet.radius * 1.8, planet.radius * 0.4, -0.3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(210, 180, 100, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Earth's moon
      if (planet.name === 'Earth') {
        const moonAngle = time * 0.05;
        const moonX = x + Math.cos(moonAngle) * 16;
        const moonY = y + Math.sin(moonAngle) * 16;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ccc';
        ctx.fill();
      }

      // Labels
      if (showLabelsRef.current) {
        ctx.font = '11px "Segoe UI", sans-serif';
        const isSelected = selectedPlanetRef.current?.name === planet.name;
        ctx.fillStyle = isSelected ? '#88ccff' : 'rgba(255,255,255,0.6)';
        ctx.textAlign = 'center';
        ctx.fillText(planet.name, x, y + planet.radius + 16);
      }
    });
  }, []);

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (isPlayingRef.current) {
      timeRef.current += 0.016 * speedRef.current;
    }

    drawScene(ctx, canvas.width, canvas.height);
    animationRef.current = requestAnimationFrame(animate);
  }, [drawScene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      generateStars(canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationRef.current);
    };
  }, [animate, generateStars]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    let clicked = false;
    for (const planet of planetsRef.current) {
      if (planet.currentX !== undefined && planet.currentY !== undefined) {
        const dx = mouseX - planet.currentX;
        const dy = mouseY - planet.currentY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const hitRadius = Math.max(planet.radius + 8, 15);

        if (dist < hitRadius) {
          setSelectedPlanet(planet);
          setPanelVisible(true);
          clicked = true;
          break;
        }
      }
    }

    if (!clicked) {
      setPanelVisible(false);
      setTimeout(() => setSelectedPlanet(null), 400);
    }
  }, []);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    let hovering = false;
    for (const planet of planetsRef.current) {
      if (planet.currentX !== undefined && planet.currentY !== undefined) {
        const dx = mouseX - planet.currentX;
        const dy = mouseY - planet.currentY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const hitRadius = Math.max(planet.radius + 8, 15);

        if (dist < hitRadius) {
          hovering = true;
          break;
        }
      }
    }

    canvas.style.cursor = hovering ? 'pointer' : 'default';
  }, []);

  // Draw planet icon when selected
  useEffect(() => {
    if (!selectedPlanet || !iconCanvasRef.current) return;
    const iconCanvas = iconCanvasRef.current;
    const iconCtx = iconCanvas.getContext('2d');
    if (!iconCtx) return;

    iconCtx.clearRect(0, 0, 60, 60);

    const iconGradient = iconCtx.createRadialGradient(25, 25, 0, 30, 30, 25);
    iconGradient.addColorStop(0, selectedPlanet.gradient[0]);
    iconGradient.addColorStop(1, selectedPlanet.gradient[selectedPlanet.gradient.length - 1]);

    iconCtx.beginPath();
    iconCtx.arc(30, 30, 25, 0, Math.PI * 2);
    iconCtx.fillStyle = iconGradient;
    iconCtx.fill();

    if (selectedPlanet.hasRings) {
      iconCtx.beginPath();
      iconCtx.ellipse(30, 30, 30, 8, -0.3, 0, Math.PI * 2);
      iconCtx.strokeStyle = 'rgba(210, 180, 100, 0.7)';
      iconCtx.lineWidth = 2.5;
      iconCtx.stroke();
    }
  }, [selectedPlanet]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      } else if (e.code === 'Escape') {
        setPanelVisible(false);
        setTimeout(() => setSelectedPlanet(null), 400);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const closePanel = () => {
    setPanelVisible(false);
    setTimeout(() => setSelectedPlanet(null), 400);
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="solar-canvas"
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMouseMove}
      />

      <div className="header">
        <h1>☀️ Solar System Explorer</h1>
        <div className="controls">
          <button
            className={`control-btn ${isPlaying ? 'active' : ''}`}
            onClick={() => setIsPlaying(!isPlaying)}
          >
            <span>{isPlaying ? '⏸' : '▶'}</span>
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <div className="speed-control">
            <label>Speed:</label>
            <input
              type="range"
              className="speed-slider"
              min="0.1"
              max="5"
              step="0.1"
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
            />
            <span className="speed-value">{speedMultiplier.toFixed(1)}x</span>
          </div>
          <label className="orbit-toggle">
            <input
              type="checkbox"
              checked={showOrbits}
              onChange={(e) => setShowOrbits(e.target.checked)}
            />
            Orbits
          </label>
          <label className="orbit-toggle">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
            />
            Labels
          </label>
        </div>
      </div>

      <div className={`info-panel ${panelVisible ? 'visible' : ''}`}>
        <button className="close-btn" onClick={closePanel}>×</button>
        <canvas ref={iconCanvasRef} className="planet-icon" width="60" height="60" />
        <h2>{selectedPlanet?.name || 'Planet'}</h2>
        <div className="planet-type">{selectedPlanet?.type || ''}</div>
        <div className="info-grid">
          <div className="info-item">
            <span className="label">Diameter</span>
            <span className="value">{selectedPlanet?.diameter || '—'}</span>
          </div>
          <div className="info-item">
            <span className="label">Distance from Sun</span>
            <span className="value">{selectedPlanet?.distance || '—'}</span>
          </div>
          <div className="info-item">
            <span className="label">Orbital Period</span>
            <span className="value">{selectedPlanet?.period || '—'}</span>
          </div>
          <div className="info-item">
            <span className="label">Moons</span>
            <span className="value">{selectedPlanet?.moons || '—'}</span>
          </div>
        </div>
        <div className="fun-fact">
          <div className="fact-label">💡 Fun Fact</div>
          <p>{selectedPlanet?.fact || '—'}</p>
        </div>
      </div>

      <div className="hint" style={{ opacity: panelVisible ? 0 : 0.4 }}>
        Click on any planet to learn more about it • Space to pause • Esc to close
      </div>
    </>
  );
}
