import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  Flame,
  Globe2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Waves,
} from 'lucide-react';
import {
  ASTRO_PRESETS,
  SYNODIC_MONTH_DAYS,
  TROPICAL_YEAR_DAYS,
  computeSunEarthMoonState,
  type AstroPreset,
} from '../../core/astro-sim';
import { useLocale } from '../../core/i18n';
import { SceneCanvas, type CameraMode } from './SceneCanvas';
import { MoonPhaseWidget } from './MoonPhaseWidget';
import { MissionChallenges, SCIENCE_MISSIONS } from './MissionChallenges';

const SPEEDS = [0.5, 3, 15, 45];

export function SunEarthMoonLab() {
  const { locale, t } = useLocale();

  const [simDays, setSimDays] = useState(50.2);
  const [playing, setPlaying] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [cameraMode, setCameraMode] = useState<CameraMode>('earth');
  const [cameraResetNonce, setCameraResetNonce] = useState(0);

  const [showOrbits, setShowOrbits] = useState(true);
  const [showAxis, setShowAxis] = useState(true);
  const [showTides, setShowTides] = useState(false);
  const [showShadows, setShowShadows] = useState(true);
  const [useRealInclination, setUseRealInclination] = useState(true);
  const [axialTiltEnabled, setAxialTiltEnabled] = useState(true);

  const [completedMissions, setCompletedMissions] = useState<Set<string>>(() => new Set());

  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(SPEEDS[speedIdx]);
  speedRef.current = SPEEDS[speedIdx];

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playingRef.current) {
        setSimDays((d) => d + dt * speedRef.current);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const state = useMemo(
    () =>
      computeSunEarthMoonState(simDays, {
        useRealInclination,
        axialTiltEnabled,
      }),
    [simDays, useRealInclination, axialTiltEnabled],
  );

  useEffect(() => {
    const opts = { showTides, useRealInclination, axialTiltEnabled };
    let changed = false;
    const next = new Set(completedMissions);
    for (const m of SCIENCE_MISSIONS) {
      if (!next.has(m.id) && m.check(state, opts)) {
        next.add(m.id);
        changed = true;
      }
    }
    if (changed) setCompletedMissions(next);
  }, [state, showTides, useRealInclination, axialTiltEnabled, completedMissions]);

  const applyPreset = (preset: AstroPreset) => {
    setSimDays(preset.simDays);
    setPlaying(false);
    if (preset.cameraMode) setCameraMode(preset.cameraMode);
    if (preset.showTides !== undefined) setShowTides(preset.showTides);
    if (preset.useRealInclination !== undefined) setUseRealInclination(preset.useRealInclination);
    setCameraResetNonce((n) => n + 1);
  };

  const handleYearSlider = (newYearDay: number) => {
    setPlaying(false);
    const currentYearCycles = Math.floor(simDays / TROPICAL_YEAR_DAYS);
    setSimDays(currentYearCycles * TROPICAL_YEAR_DAYS + newYearDay);
  };

  const handleLunarSlider = (newLunarAge: number) => {
    setPlaying(false);
    const delta = newLunarAge - state.lunarAgeDays;
    setSimDays((d) => d + delta);
  };

  const isSolar = state.eclipse === 'solar-total' || state.eclipse === 'solar-partial';
  const isLunar = state.eclipse === 'lunar-total' || state.eclipse === 'lunar-partial';
  const calendarLabel = t.formatDate(state.calendarMonth, state.calendarDay);
  const eclipseCopy = t.eclipse[state.eclipse];
  const moonPhaseName = t.moonPhases[state.moonPhaseKey].name;
  const tideShort =
    state.tideKind === 'spring'
      ? t.telemetry.tideSpringShort
      : state.tideKind === 'neap'
        ? t.telemetry.tideNeapShort
        : t.telemetry.tideModerateShort;

  return (
    <div className="lab-stage">
      <SceneCanvas
        state={state}
        cameraMode={cameraMode}
        cameraResetNonce={cameraResetNonce}
        showOrbits={showOrbits}
        showAxis={showAxis}
        showTides={showTides}
        showShadows={showShadows}
        useRealInclination={useRealInclination}
        axialTiltEnabled={axialTiltEnabled}
        sceneLabels={t.sceneLabels}
        sceneAria={t.timeline.sceneAria}
      />

      {/* Left Control & Telemetry Console */}
      <aside className="glass-panel panel-left">
        <div className="section-label">
          <span>{t.telemetry.heading}</span>
          <span style={{ color: '#ffbb44', fontFamily: 'var(--font-mono)' }}>{calendarLabel}</span>
        </div>

        <div className="telemetry-grid">
          <div className="telemetry-card">
            <div className="telemetry-k">{t.telemetry.seasonNorth}</div>
            <div className="telemetry-v">
              {axialTiltEnabled ? t.seasons[state.seasonKey] : t.telemetry.noSeasons}
            </div>
            <div className="telemetry-sub">{t.solarTerms[state.solarTermKey]}</div>
          </div>
          <div className="telemetry-card">
            <div className="telemetry-k">{t.telemetry.subsolarLat}</div>
            <div className="telemetry-v">
              {Math.abs(state.subsolarLatDeg).toFixed(1)}°
              {state.subsolarLatDeg > 0.3 ? 'N' : state.subsolarLatDeg < -0.3 ? 'S' : ''}
            </div>
            <div className="telemetry-sub">{t.polar[state.polarKey]}</div>
          </div>
          <div className="telemetry-card">
            <div className="telemetry-k">{t.telemetry.moonLat}</div>
            <div className="telemetry-v">
              {state.moonLatDeg >= 0 ? '+' : ''}
              {state.moonLatDeg.toFixed(2)}°
            </div>
            <div className="telemetry-sub">
              {useRealInclination ? t.telemetry.realInclinationTag : t.telemetry.coplanarTag}
            </div>
          </div>
          <div className="telemetry-card">
            <div className="telemetry-k">{t.telemetry.tideStrength}</div>
            <div className="telemetry-v">{Math.round(state.tideStrength * 100)}%</div>
            <div className="telemetry-sub">{tideShort}</div>
          </div>
        </div>

        <div className={`eclipse-banner ${isSolar ? 'solar' : isLunar ? 'lunar' : ''}`}>
          <div className="eclipse-title">
            {isSolar ? (
              <Sun size={14} color="#ffbb44" />
            ) : isLunar ? (
              <Flame size={14} color="#f87171" />
            ) : (
              <Moon size={14} color="#9fb2d4" />
            )}
            <span>{eclipseCopy.label}</span>
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>
            {eclipseCopy.detail(useRealInclination)}
          </div>
        </div>

        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Eye size={12} /> {t.camera.heading}
            </span>
          </div>
          <div className="btn-grid">
            {(
              [
                ['earth', t.camera.earth],
                ['overview', t.camera.overview],
                ['north', t.camera.north],
                ['side', t.camera.side],
              ] as Array<[CameraMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                className={`ctrl-btn ${cameraMode === m ? 'active' : ''}`}
                onClick={() => {
                  setCameraMode(m);
                  setCameraResetNonce((n) => n + 1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Compass size={12} /> {t.toggles.heading}
            </span>
          </div>
          <div className="toggle-list">
            <div className="toggle-row" onClick={() => setShowAxis((v) => !v)}>
              <span>{t.toggles.axis}</span>
              <div className={`toggle-switch ${showAxis ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
            <div className="toggle-row" onClick={() => setShowTides((v) => !v)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Waves size={12} color="#38bdf8" /> {t.toggles.tides}
              </span>
              <div className={`toggle-switch ${showTides ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
            <div className="toggle-row" onClick={() => setShowShadows((v) => !v)}>
              <span>{t.toggles.shadows}</span>
              <div className={`toggle-switch ${showShadows ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
            <div className="toggle-row" onClick={() => setShowOrbits((v) => !v)}>
              <span>{t.toggles.orbits}</span>
              <div className={`toggle-switch ${showOrbits ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
            <div className="toggle-row" onClick={() => setUseRealInclination((v) => !v)}>
              <span>{t.toggles.inclination}</span>
              <div className={`toggle-switch ${useRealInclination ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
            <div className="toggle-row" onClick={() => setAxialTiltEnabled((v) => !v)}>
              <span>{t.toggles.axialTilt}</span>
              <div className={`toggle-switch ${axialTiltEnabled ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Moon Phase + One-Click Presets + Mini Missions Panel */}
      <aside className="glass-panel panel-right">
        <div className="section-label">
          <span>{t.moonWidget.heading}</span>
          <span style={{ fontSize: 10 }}>{t.moonWidget.hemisphereTag}</span>
        </div>
        <MoonPhaseWidget state={state} />

        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Globe2 size={12} /> {t.presets.heading}
            </span>
          </div>
          <div className="btn-grid">
            {ASTRO_PRESETS.map((preset) => {
              const pCopy = t.presets.items[preset.id];
              return (
                <button
                  key={preset.id}
                  className="ctrl-btn"
                  title={pCopy.shortDesc}
                  onClick={() => applyPreset(preset)}
                >
                  {pCopy.label}
                </button>
              );
            })}
          </div>
        </div>

        <MissionChallenges completedIds={completedMissions} />
      </aside>

      <div className="canvas-hint">{t.timeline.canvasHint}</div>

      {/* Bottom Interactive Timeline & Dual Scrubbers */}
      <div className="glass-panel panel-bottom">
        <div className="timeline-top">
          <div className="play-group">
            <button
              className={`ctrl-btn ${playing ? 'active' : ''}`}
              style={{ padding: '5px 12px' }}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <Pause size={13} /> : <Play size={13} />}
              <span>{playing ? t.timeline.pause : t.timeline.play}</span>
            </button>
            <button
              className="ctrl-btn"
              style={{ padding: '5px 9px' }}
              title={t.timeline.resetTitle}
              onClick={() => {
                setSimDays(50.2);
                setUseRealInclination(true);
                setAxialTiltEnabled(true);
                setPlaying(true);
                setCameraResetNonce((n) => n + 1);
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div className="play-group">
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 2 }}>
              {t.timeline.speedLabel}
            </span>
            {SPEEDS.map((spd, i) => (
              <button
                key={spd}
                className={`speed-pill ${speedIdx === i ? 'active' : ''}`}
                onClick={() => setSpeedIdx(i)}
              >
                {spd}
                {t.timeline.speedUnit}
              </button>
            ))}
          </div>
        </div>

        <div className="timeline-sliders">
          <div className="slider-box">
            <div className="slider-head">
              <span>{t.timeline.yearSliderLabel}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#ffbb44' }}>
                {locale === 'zh'
                  ? `${t.timeline.yearDayPrefix} ${Math.round(state.yearDay)} ${t.timeline.yearDaySuffix} · ${calendarLabel}`
                  : `${t.timeline.yearDayPrefix} ${Math.round(state.yearDay)} · ${calendarLabel}`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={365}
              step={0.5}
              value={state.yearDay}
              onChange={(e) => handleYearSlider(Number(e.target.value))}
            />
          </div>

          <div className="slider-box">
            <div className="slider-head">
              <span>{t.timeline.lunarSliderLabel}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#48d1ff' }}>
                {state.lunarAgeDays.toFixed(1)}/{SYNODIC_MONTH_DAYS.toFixed(1)}
                {t.moonWidget.dayUnit} · {moonPhaseName}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={SYNODIC_MONTH_DAYS}
              step={0.05}
              value={state.lunarAgeDays}
              onChange={(e) => handleLunarSlider(Number(e.target.value))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
