import { useEffect, useRef, useState } from 'react';
import {
  MODULE_SPECS,
  getOpenDockingPorts,
  type ModuleKind,
  type PlacedModule,
  type StationGameState,
} from '../../core/station-sim';

interface StationCanvasProps {
  state: StationGameState;
  selectedModule: ModuleKind;
  canAffordSelected: boolean;
  onDock: (gx: number, gy: number) => void;
}

const CELL = 68; // Grid pitch in CSS px

function drawModuleArt(
  g: CanvasRenderingContext2D,
  kind: ModuleKind,
  cx: number,
  cy: number,
  t: number,
  state: StationGameState,
  alpha = 1,
) {
  g.save();
  g.translate(cx, cy);
  g.globalAlpha = alpha;

  const lit = !state.inEclipse;
  const hullLight = lit ? '#e2e8f0' : '#7b8aa6';
  const hullMid = lit ? '#94a3b8' : '#4a5772';
  const hullDark = '#334155';

  // Docking collar connectors
  if (MODULE_SPECS[kind].providesPorts) {
    g.fillStyle = '#475569';
    g.fillRect(-30, -7, 60, 14);
    g.fillRect(-7, -30, 14, 60);
  } else {
    g.fillStyle = '#475569';
    g.fillRect(-24, -4, 48, 8);
    g.fillRect(-4, -24, 8, 48);
  }

  if (kind === 'core') {
    // Tiangong / ISS style pressurized core cylinder
    g.fillStyle = hullLight;
    g.beginPath();
    g.roundRect(-24, -18, 48, 36, 8);
    g.fill();
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 1.5;
    g.stroke();

    // Gold MLI foil stripe + cupola window
    g.fillStyle = '#d99b26';
    g.fillRect(-16, -18, 6, 36);
    g.fillRect(10, -18, 6, 36);
    g.fillStyle = state.batteryKwh > 1 ? '#38bdf8' : '#1e293b';
    g.beginPath();
    g.arc(0, 0, 7, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#0f172a';
    g.lineWidth = 1.5;
    g.stroke();
  } else if (kind === 'solar') {
    // Articulated truss + dual blue photovoltaic wings
    g.fillStyle = hullMid;
    g.fillRect(-5, -28, 10, 56);
    const wingGrad = g.createLinearGradient(-28, -28, 28, 28);
    if (lit) {
      wingGrad.addColorStop(0, '#0284c7');
      wingGrad.addColorStop(0.5, '#38bdf8');
      wingGrad.addColorStop(1, '#0369a1');
    } else {
      wingGrad.addColorStop(0, '#172554');
      wingGrad.addColorStop(1, '#0f172a');
    }
    g.fillStyle = wingGrad;
    g.fillRect(-28, -26, 21, 52);
    g.fillRect(7, -26, 21, 52);
    // Cell grid lines
    g.strokeStyle = lit ? 'rgba(224, 242, 254, 0.45)' : 'rgba(100, 116, 139, 0.35)';
    g.lineWidth = 1;
    for (let y = -18; y <= 18; y += 9) {
      g.beginPath();
      g.moveTo(-28, y); g.lineTo(-7, y);
      g.moveTo(7, y); g.lineTo(28, y);
      g.stroke();
    }
    // Sunlight power sparkle
    if (lit && alpha > 0.8) {
      g.fillStyle = `rgba(253, 224, 71, ${0.45 + 0.35 * Math.sin(t * 5)})`;
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === 'battery') {
    g.fillStyle = hullDark;
    g.beginPath();
    g.roundRect(-22, -16, 44, 32, 6);
    g.fill();
    g.strokeStyle = '#facc15';
    g.lineWidth = 1.5;
    g.stroke();
    // Live charge bar inside battery bank
    const frac = Math.max(0, Math.min(1, state.batteryKwh / Math.max(1, state.metrics.batteryCapKwh)));
    g.fillStyle = '#1e293b';
    g.fillRect(-15, -7, 30, 14);
    g.fillStyle = frac < 0.25 ? '#f43f5e' : '#facc15';
    g.fillRect(-14, -6, 28 * frac, 12);
  } else if (kind === 'radiator') {
    // Infrared accordion thermal rejection fins
    const hotGlow = Math.max(0, Math.min(1, (state.temperatureC - 28) / 48));
    g.fillStyle = hullMid;
    g.fillRect(-4, -28, 8, 56);
    for (const side of [-1, 1]) {
      g.fillStyle = hotGlow > 0.25 ? `rgba(251, 146, 60, ${0.65 + hotGlow * 0.35})` : '#e2e8f0';
      g.fillRect(side > 0 ? 5 : -25, -24, 20, 48);
      g.strokeStyle = '#475569';
      g.lineWidth = 1;
      for (let y = -16; y <= 16; y += 8) {
        g.beginPath();
        g.moveTo(side > 0 ? 5 : -25, y);
        g.lineTo(side > 0 ? 25 : -5, y);
        g.stroke();
      }
    }
  } else if (kind === 'eclss') {
    g.fillStyle = hullLight;
    g.beginPath();
    g.roundRect(-20, -17, 40, 34, 8);
    g.fill();
    // Twin green oxygen pressure spheres
    g.fillStyle = '#10b981';
    g.beginPath();
    g.arc(-8, 0, 8, 0, Math.PI * 2);
    g.arc(8, 0, 8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#a7f3d0';
    g.lineWidth = 1.2;
    g.stroke();
  } else if (kind === 'habitat') {
    g.fillStyle = hullLight;
    g.beginPath();
    g.roundRect(-25, -18, 50, 36, 10);
    g.fill();
    g.fillStyle = '#8b5cf6';
    g.fillRect(-25, -5, 50, 10);
    // Warm lit astronaut cabin portholes
    g.fillStyle = state.batteryKwh > 1 ? '#fef08a' : '#1e293b';
    for (const wx of [-13, 0, 13]) {
      g.beginPath();
      g.arc(wx, 0, 3.8, 0, Math.PI * 2);
      g.fill();
    }
  } else if (kind === 'lab') {
    g.fillStyle = hullLight;
    g.beginPath();
    g.roundRect(-24, -19, 48, 38, 7);
    g.fill();
    g.strokeStyle = '#f472b6';
    g.lineWidth = 1.8;
    g.stroke();
    // Microgravity experiment bay glow
    const active = state.batteryKwh > 1 && state.metrics.crewCount >= 2;
    g.fillStyle = active ? `rgba(244, 114, 182, ${0.55 + 0.35 * Math.sin(t * 6)})` : '#334155';
    g.fillRect(-14, -9, 28, 18);
    g.fillStyle = '#fff';
    g.font = '700 10px ui-monospace, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('LAB', 0, 0);
  } else if (kind === 'thruster') {
    g.fillStyle = hullMid;
    g.beginPath();
    g.roundRect(-20, -15, 40, 30, 6);
    g.fill();
    g.fillStyle = '#1e293b';
    g.fillRect(-26, -9, 7, 18);
    g.fillStyle = '#38bdf8';
    g.fillRect(-10, -10, 20, 20);
    // Reboost cyan plasma flame!
    if (state.reboostFlash > 0.02 && alpha > 0.8) {
      const len = (22 + Math.sin(t * 48) * 6) * state.reboostFlash;
      const fl = g.createLinearGradient(-26, 0, -26 - len, 0);
      fl.addColorStop(0, 'rgba(224, 247, 255, 0.98)');
      fl.addColorStop(0.45, 'rgba(56, 189, 248, 0.85)');
      fl.addColorStop(1, 'rgba(56, 189, 248, 0)');
      g.fillStyle = fl;
      g.beginPath();
      g.moveTo(-26, -8);
      g.lineTo(-26 - len, 0);
      g.lineTo(-26, 8);
      g.closePath();
      g.fill();
    }
  }

  g.restore();
}

export function StationCanvas({
  state,
  selectedModule,
  canAffordSelected,
  onDock,
}: StationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const selRef = useRef({ selectedModule, canAffordSelected });
  selRef.current = { selectedModule, canAffordSelected };

  const [hoveredPort, setHoveredPort] = useState<{ gx: number; gy: number } | null>(null);
  const hoverRef = useRef<{ gx: number; gy: number } | null>(null);
  hoverRef.current = hoveredPort;

  const getCenter = (w: number, h: number) => ({
    ox: w * 0.5,
    oy: h * 0.44,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;

    // Seeded background stars
    const stars = Array.from({ length: 160 }, (_, i) => ({
      x: ((i * 73.13) % 100) / 100,
      y: ((i * 41.77) % 100) / 100,
      r: 0.6 + (i % 3) * 0.55,
      tw: i * 0.7,
    }));

    let rafId = 0;
    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const t = now / 1000;
      const st = stateRef.current;
      const { selectedModule: selMod, canAffordSelected: canAfford } = selRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      g.save();
      g.scale(dpr, dpr);

      // 1. Deep orbital sky background (shifts slightly warmer/brighter in sunlight, deeper navy in Earth eclipse)
      const sky = g.createLinearGradient(0, 0, 0, h);
      if (st.inEclipse) {
        sky.addColorStop(0, '#02040b');
        sky.addColorStop(0.7, '#060c1f');
        sky.addColorStop(1, '#0c1634');
      } else {
        sky.addColorStop(0, '#040816');
        sky.addColorStop(0.68, '#0a1632');
        sky.addColorStop(1, '#12315c');
      }
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);

      // Stars
      for (const s of stars) {
        const a = 0.35 + 0.45 * Math.sin(t * 1.4 + s.tw);
        g.fillStyle = `rgba(220, 236, 255, ${a})`;
        g.beginPath();
        g.arc(s.x * w, s.y * h * 0.78, s.r, 0, Math.PI * 2);
        g.fill();
      }

      // 2. Curved Rotating Earth Limb below the Space Station!
      const earthR = Math.max(w * 1.25, 920);
      // Altitude visually raises/lowers the Earth horizon slightly!
      const altShift = (st.altitudeKm - 380) * 0.55;
      const earthCy = h + earthR - 125 + altShift;

      // Atmospheric scatter halo
      const atmo = g.createRadialGradient(w * 0.5, earthCy, earthR - 6, w * 0.5, earthCy, earthR + 46);
      if (st.inEclipse) {
        atmo.addColorStop(0, 'rgba(56, 130, 220, 0.35)');
        atmo.addColorStop(0.4, 'rgba(30, 64, 145, 0.16)');
        atmo.addColorStop(1, 'rgba(10, 20, 50, 0)');
      } else {
        atmo.addColorStop(0, 'rgba(96, 205, 255, 0.85)');
        atmo.addColorStop(0.38, 'rgba(56, 165, 245, 0.35)');
        atmo.addColorStop(1, 'rgba(20, 80, 180, 0)');
      }
      g.fillStyle = atmo;
      g.beginPath();
      g.arc(w * 0.5, earthCy, earthR + 46, 0, Math.PI * 2);
      g.fill();

      // Earth disc
      g.save();
      g.beginPath();
      g.arc(w * 0.5, earthCy, earthR, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = st.inEclipse ? '#0a162e' : '#134c8f';
      g.fillRect(0, h - 180, w, 220);

      // Slowly scrolling orbital cloud bands & continents beneath!
      const scrollX = (st.elapsedSec * 22) % 420;
      for (let i = -1; i < 6; i++) {
        const bx = i * 260 - scrollX;
        g.fillStyle = st.inEclipse ? 'rgba(30, 55, 92, 0.45)' : 'rgba(56, 148, 92, 0.55)';
        g.beginPath();
        g.ellipse(bx, h - 42, 110, 34, -0.05, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = st.inEclipse ? 'rgba(100, 125, 168, 0.18)' : 'rgba(255, 255, 255, 0.32)';
        g.beginPath();
        g.ellipse(bx + 70, h - 75, 92, 14, 0.04, 0, Math.PI * 2);
        g.fill();

        // Warm city lights twinkling on Earth's night side during Eclipse!
        if (st.inEclipse) {
          g.fillStyle = 'rgba(255, 206, 108, 0.65)';
          for (let c = 0; c < 6; c++) {
            g.fillRect(bx - 30 + c * 14, h - 50 + (c % 3) * 6, 2.5, 2);
          }
        }
      }
      g.restore();

      // 3. Subtle upper-atmosphere drag streaks when altitude gets low (< 365 km)
      if (st.altitudeKm < 368) {
        const urgency = Math.min(1, (368 - st.altitudeKm) / 38);
        g.strokeStyle = `rgba(251, 146, 60, ${0.15 + urgency * 0.45})`;
        g.lineWidth = 1.5;
        for (let i = 0; i < 14; i++) {
          const sx = ((w - ((t * 320 + i * 137) % (w + 180))) + 80);
          const sy = 90 + (i * 47) % (h - 240);
          g.beginPath();
          g.moveTo(sx, sy);
          g.lineTo(sx + 48 + urgency * 50, sy);
          g.stroke();
        }
      }

      // 4. Orbital Sun/Eclipse Indicator Arc at top-center
      const { ox, oy } = getCenter(w, h);
      const bobY = Math.sin(t * 1.3) * 3.5;

      // 5. Open Docking Ports (glowing interactive green targets!)
      if (st.status === 'playing') {
        const ports = getOpenDockingPorts(st.modules);
        const pulse = 0.55 + 0.35 * Math.sin(t * 4.5);
        for (const p of ports) {
          const px = ox + p.gx * CELL;
          const py = oy + p.gy * CELL + bobY;
          const isHover = hoverRef.current?.gx === p.gx && hoverRef.current?.gy === p.gy;

          if (isHover && canAfford) {
            drawModuleArt(g, selMod, px, py, t, st, 0.48);
          }

          g.strokeStyle = !canAfford
            ? 'rgba(148, 163, 184, 0.32)'
            : isHover
              ? '#4ade80'
              : `rgba(52, 211, 153, ${pulse})`;
          g.lineWidth = isHover ? 2.4 : 1.5;
          g.setLineDash(isHover ? [] : [4, 4]);
          g.beginPath();
          g.roundRect(px - 22, py - 22, 44, 44, 8);
          g.stroke();
          g.setLineDash([]);

          // Plus sign inside port
          g.fillStyle = !canAfford ? 'rgba(148,163,184,0.4)' : isHover ? '#86efac' : `rgba(52, 211, 153, ${pulse})`;
          g.fillRect(px - 6, py - 1, 12, 2);
          g.fillRect(px - 1, py - 6, 2, 12);
        }
      }

      // 6. Placed Space Station Modules
      for (const m of st.modules) {
        const mx = ox + m.gx * CELL;
        const my = oy + m.gy * CELL + bobY;
        drawModuleArt(g, m.kind, mx, my, t, st, 1);
      }

      // 7. Thermal Overheat Edge Shimmer Warning
      if (st.temperatureC > 62) {
        const heatAlpha = Math.min(0.45, ((st.temperatureC - 62) / 30) * 0.45);
        g.strokeStyle = `rgba(244, 63, 94, ${heatAlpha * (0.7 + 0.3 * Math.sin(t * 8))})`;
        g.lineWidth = 10;
        g.strokeRect(5, 5, w - 10, h - 10);
      }

      g.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const hitTestPort = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { ox, oy } = getCenter(rect.width, rect.height);
    const ports = getOpenDockingPorts(state.modules);
    for (const p of ports) {
      const px = ox + p.gx * CELL;
      const py = oy + p.gy * CELL;
      if (Math.abs(x - px) <= 28 && Math.abs(y - py) <= 28) {
        return p;
      }
    }
    return null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="scene-canvas-wrap"
      style={{ width: '100%', height: '100%', cursor: hoveredPort && canAffordSelected ? 'pointer' : 'default' }}
      onMouseMove={(e) => setHoveredPort(hitTestPort(e.clientX, e.clientY))}
      onMouseLeave={() => setHoveredPort(null)}
      onClick={(e) => {
        const hit = hitTestPort(e.clientX, e.clientY);
        if (hit && canAffordSelected) onDock(hit.gx, hit.gy);
      }}
      aria-label="轨道空间站建设互动画布"
    />
  );
}
