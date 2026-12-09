import { useEffect, useRef } from 'react';
import type { SunEarthMoonState } from '../../core/astro-sim';
import { useLocale } from '../../core/i18n';

interface MoonPhaseWidgetProps {
  state: SunEarthMoonState;
}

/** Live 2D Earth-view rendering of the Moon's illuminated phase (plus Blood Moon / Solar Eclipse corona) */
export function MoonPhaseWidget({ state }: MoonPhaseWidgetProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { t } = useLocale();
  const phaseCopy = t.moonPhases[state.moonPhaseKey];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 76;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    g.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const r = 29;

    g.clearRect(0, 0, size, size);

    g.fillStyle = '#070d1f';
    g.beginPath();
    g.arc(cx, cy, r + 6, 0, Math.PI * 2);
    g.fill();

    if (state.eclipse === 'solar-total' || state.eclipse === 'solar-partial') {
      const corona = g.createRadialGradient(cx, cy, r - 2, cx, cy, r + 9);
      corona.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
      corona.addColorStop(0.5, 'rgba(255, 148, 38, 0.45)');
      corona.addColorStop(1, 'rgba(255, 110, 20, 0)');
      g.fillStyle = corona;
      g.beginPath();
      g.arc(cx, cy, r + 9, 0, Math.PI * 2);
      g.fill();
    }

    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();

    g.fillStyle = state.eclipse === 'lunar-total' ? '#4a150e' : '#182138';
    g.fillRect(0, 0, size, size);

    const phi = state.moonPhaseRad;
    const waxing = phi < Math.PI;
    const terminatorRx = Math.abs(Math.cos(phi)) * r;

    const litColor =
      state.eclipse === 'lunar-total'
        ? '#c24628'
        : state.eclipse === 'lunar-partial'
          ? '#d6a488'
          : '#eef2f8';

    g.fillStyle = litColor;
    g.beginPath();
    if (waxing) {
      g.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
    } else {
      g.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false);
    }
    g.closePath();
    g.fill();

    const gibbous = phi > Math.PI * 0.5 && phi < Math.PI * 1.5;
    g.fillStyle = gibbous ? litColor : state.eclipse === 'lunar-total' ? '#4a150e' : '#182138';
    g.beginPath();
    g.ellipse(cx, cy, terminatorRx, r, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = 'rgba(72, 82, 108, 0.22)';
    const spots: Array<[number, number, number]> = [
      [-8, -7, 8],
      [6, -5, 6.5],
      [10, 4, 7],
      [-11, 5, 6],
      [-1, 9, 5],
    ];
    for (const [dx, dy, sr] of spots) {
      g.beginPath();
      g.arc(cx + dx, cy + dy, sr, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();

    g.strokeStyle = 'rgba(148, 184, 255, 0.28)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }, [state.moonPhaseRad, state.eclipse]);

  return (
    <div className="moon-widget">
      <canvas ref={canvasRef} aria-label={t.moonWidget.canvasAria} />
      <div className="moon-meta">
        <div className="moon-name">{phaseCopy.name}</div>
        <div className="moon-stats">
          {t.moonWidget.agePrefix} {state.lunarAgeDays.toFixed(1)}
          {t.moonWidget.dayUnit} · {t.moonWidget.litPrefix} {Math.round(state.moonIllumination * 100)}%
        </div>
        <div className="moon-desc">{phaseCopy.desc}</div>
      </div>
    </div>
  );
}
