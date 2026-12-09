import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Disc,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BH_STAGES, computeBlackHoleState, type BHStageId } from '../../core/blackhole-sim';
import { useLocale } from '../../core/i18n';
import { BlackHoleCanvas } from './BlackHoleCanvas';

const MISSION_IDS = [
  'birth-bh',
  'compare-wd',
  'compare-ns',
  'shoot-photons',
  'feed-disk',
] as const;

export function BlackHoleLab() {
  const { locale, t } = useLocale();
  const bh = t.blackHole;

  // Default 28 M_sun -> dramatic stellar-mass Black Hole!
  const [initialMass, setInitialMass] = useState(28);
  const [progress, setProgress] = useState(0.02);
  const [playing, setPlaying] = useState(true);
  const [showLensing, setShowLensing] = useState(true);
  const [showJets, setShowJets] = useState(true);
  const [lightRayNonce, setLightRayNonce] = useState(0);
  const [feedMatterNonce, setFeedMatterNonce] = useState(0);
  const [completedMissions, setCompletedMissions] = useState<Set<string>>(() => new Set());

  const playingRef = useRef(playing);
  playingRef.current = playing;

  // ~26 second full stellar death & black hole birth cycle
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playingRef.current) {
        setProgress((p) => {
          const next = p + dt * 0.036;
          if (next >= 1) {
            setPlaying(false);
            return 1;
          }
          return next;
        });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const state = useMemo(
    () => computeBlackHoleState(progress, initialMass),
    [progress, initialMass],
  );

  // Auto-evaluate fate discovery missions
  useEffect(() => {
    if (state.progress < 0.85) return;
    setCompletedMissions((prev) => {
      let changed = false;
      const next = new Set(prev);
      if (state.remnantKind === 'black-hole' && !next.has('birth-bh')) {
        next.add('birth-bh');
        changed = true;
      }
      if (state.remnantKind === 'white-dwarf' && !next.has('compare-wd')) {
        next.add('compare-wd');
        changed = true;
      }
      if (state.remnantKind === 'neutron-star' && !next.has('compare-ns')) {
        next.add('compare-ns');
        changed = true;
      }
      return changed ? next : prev;
    });
  }, [state.progress, state.remnantKind]);

  const stageCopy = bh.stages[state.stage.id];
  const remnantCopy = bh.remnants[state.remnantKind];

  const jumpToStage = (id: BHStageId) => {
    const def = BH_STAGES.find((s) => s.id === id);
    if (!def) return;
    setProgress(def.center);
    setPlaying(false);
  };

  const handleShootPhotons = () => {
    if (progress < 0.85) {
      setProgress(0.96);
      setPlaying(false);
    }
    if (initialMass < 20) setInitialMass(28);
    setLightRayNonce((n) => n + 1);
    setCompletedMissions((prev) => {
      const next = new Set(prev);
      next.add('birth-bh');
      next.add('shoot-photons');
      return next;
    });
  };

  const handleFeedMatter = () => {
    if (progress < 0.85) {
      setProgress(0.96);
      setPlaying(false);
    }
    if (initialMass < 20) setInitialMass(28);
    setFeedMatterNonce((n) => n + 1);
    setCompletedMissions((prev) => {
      const next = new Set(prev);
      next.add('birth-bh');
      next.add('feed-disk');
      return next;
    });
  };

  const handleReplayCollapse = () => {
    setProgress(0.38);
    setPlaying(true);
  };

  const fateColor =
    state.remnantKind === 'black-hole'
      ? '#c084fc'
      : state.remnantKind === 'neutron-star'
        ? '#38bdf8'
        : '#fde047';

  return (
    <div className="lab-stage">
      <BlackHoleCanvas
        state={state}
        showLensing={showLensing}
        showJets={showJets}
        lightRayNonce={lightRayNonce}
        feedMatterNonce={feedMatterNonce}
        sceneAria={bh.sceneAria}
      />

      {/* Left Stellar Mass Selector + Hydrostatic Tug-of-War + Stage Guide */}
      <aside className="glass-panel panel-left">
        <div className="section-label">
          <span>{bh.telemetryHeading}</span>
          <span style={{ color: fateColor, fontFamily: 'var(--font-mono)' }}>
            {remnantCopy.name}
          </span>
        </div>

        {/* Initial Stellar Mass Slider + Quick Presets */}
        <div className="telemetry-card" style={{ borderColor: `${fateColor}66` }}>
          <div className="slider-head" style={{ marginBottom: 4 }}>
            <span>{bh.massHeading}</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: fateColor, fontWeight: 700 }}>
              {initialMass} {bh.massUnit}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={40}
            step={1}
            value={initialMass}
            onChange={(e) => setInitialMass(Number(e.target.value))}
            style={{ width: '100%', accentColor: fateColor, cursor: 'pointer' }}
          />
          <div className="btn-grid-3" style={{ marginTop: 6 }}>
            <button
              className={`speed-pill ${initialMass < 8 ? 'active' : ''}`}
              onClick={() => setInitialMass(1)}
            >
              1 M☉ {locale === 'zh' ? '太阳' : 'Sun'}
            </button>
            <button
              className={`speed-pill ${initialMass >= 8 && initialMass < 20 ? 'active' : ''}`}
              onClick={() => setInitialMass(12)}
            >
              12 M☉ {locale === 'zh' ? '中子星' : 'Pulsar'}
            </button>
            <button
              className={`speed-pill ${initialMass >= 20 ? 'active' : ''}`}
              onClick={() => setInitialMass(28)}
            >
              28 M☉ {locale === 'zh' ? '黑洞' : 'BH'}
            </button>
          </div>
          <div className="telemetry-sub" style={{ marginTop: 5, color: '#cbd5e1' }}>
            <strong style={{ color: fateColor }}>{remnantCopy.tag}</strong> · {remnantCopy.desc}
          </div>
        </div>

        {/* Stage Explanation Card */}
        <div className="epoch-story-card" style={{ borderColor: `${state.stage.accentHex}70` }}>
          <div className="epoch-story-title" style={{ color: state.stage.accentHex }}>
            {stageCopy.title}
          </div>
          <div className="epoch-story-body">{stageCopy.summary}</div>
          <div className="epoch-story-tip">{stageCopy.tip}</div>
        </div>

        {/* Physics Telemetry */}
        <div className="telemetry-grid">
          <div className="telemetry-card">
            <div className="telemetry-k">{bh.remnantMassLabel}</div>
            <div className="telemetry-v">{state.remnantMassSolar} M☉</div>
            <div className="telemetry-sub">
              {bh.rsLabel}: {state.schwarzschildKm} km
            </div>
          </div>
          <div className="telemetry-card">
            <div className="telemetry-k">{bh.escapeLabel}</div>
            <div
              className="telemetry-v"
              style={{ color: state.escapeVelocityC >= 0.99 ? '#f43f5e' : '#eef4ff' }}
            >
              {state.escapeVelocityC >= 0.99
                ? '1.00 c (光速)'
                : `${(state.escapeVelocityC * 100).toFixed(1)}% c`}
            </div>
            <div className="telemetry-sub">
              {state.escapeVelocityC >= 0.99
                ? locale === 'zh'
                  ? '光线无法逃逸！'
                  : 'Light trapped!'
                : locale === 'zh'
                  ? '尚未达到光速'
                  : 'Sub-luminal'}
            </div>
          </div>
        </div>

        {/* Hydrostatic Tug-of-War: Gravity vs Radiation Pressure */}
        <div className="telemetry-card">
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span>{bh.balanceHeading}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div>
              <div className="slider-head" style={{ fontSize: 10.5 }}>
                <span>{bh.gravityLabel}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#c084fc' }}>
                  {state.gravityForce}%
                </span>
              </div>
              <div className="comp-bar" style={{ height: 7, marginTop: 2 }}>
                <div style={{ width: `${state.gravityForce}%`, background: '#a855f7' }} />
              </div>
            </div>
            <div>
              <div className="slider-head" style={{ fontSize: 10.5 }}>
                <span>{bh.pressureLabel}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#fbbf24' }}>
                  {state.radiationPressure}%
                </span>
              </div>
              <div className="comp-bar" style={{ height: 7, marginTop: 2 }}>
                <div style={{ width: `${state.radiationPressure}%`, background: '#f59e0b' }} />
              </div>
            </div>
          </div>
        </div>

        {/* 6 Stages Direct Selector */}
        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span>{bh.stagesHeading}</span>
          </div>
          <div className="btn-grid">
            {BH_STAGES.map((st) => (
              <button
                key={st.id}
                className={`ctrl-btn ${state.stage.id === st.id ? 'active' : ''}`}
                style={
                  state.stage.id === st.id
                    ? { borderColor: st.accentHex, color: '#ffffff' }
                    : undefined
                }
                onClick={() => jumpToStage(st.id)}
              >
                {bh.stages[st.id].shortTitle}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Relativity Interactive Experiments + Visual Toggles + Missions */}
      <aside className="glass-panel panel-right">
        <div>
          <div className="section-label" style={{ marginBottom: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Zap size={12} color="#ffbb44" /> {bh.actionsHeading}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button className="ctrl-btn action-comet" onClick={handleShootPhotons}>
              <Sparkles size={13} />
              <span>{bh.btnLightRays}</span>
            </button>
            <button className="ctrl-btn action-nova" onClick={handleFeedMatter}>
              <Flame size={13} />
              <span>{bh.btnFeedMatter}</span>
            </button>
            <button className="ctrl-btn action-bang" onClick={handleReplayCollapse}>
              <Disc size={13} />
              <span>{bh.btnCollapseNow}</span>
            </button>
          </div>
        </div>

        <div className="toggle-list">
          <div className="toggle-row" onClick={() => setShowLensing((v) => !v)}>
            <span>{bh.toggleLensing}</span>
            <div className={`toggle-switch ${showLensing ? 'on' : ''}`}>
              <div className="toggle-knob" />
            </div>
          </div>
          <div className="toggle-row" onClick={() => setShowJets((v) => !v)}>
            <span>{bh.toggleJets}</span>
            <div className={`toggle-switch ${showJets ? 'on' : ''}`}>
              <div className="toggle-knob" />
            </div>
          </div>
        </div>

        <div>
          <div className="section-label" style={{ marginBottom: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} color="#ffbb44" /> {bh.missionsHeading}
            </span>
            <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
              {completedMissions.size}/{MISSION_IDS.length}
            </span>
          </div>
          <div className="mission-list">
            {MISSION_IDS.map((id) => {
              const done = completedMissions.has(id);
              const copy = bh.missions[id];
              return (
                <div key={id} className={`mission-item ${done ? 'done' : ''}`}>
                  <div className="mission-head">
                    <span>{copy.title}</span>
                    {done ? (
                      <CheckCircle2 size={15} color="#34d399" style={{ flexShrink: 0 }} />
                    ) : (
                      <Circle size={14} color="#6e82a8" style={{ flexShrink: 0 }} />
                    )}
                  </div>
                  {done ? (
                    <div className="mission-fact">{copy.fact}</div>
                  ) : (
                    <div className="mission-hint">{copy.hint}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      <div className="canvas-hint">{bh.canvasHint}</div>

      {/* Bottom Collapse Timeline */}
      <div className="glass-panel panel-bottom">
        <div className="timeline-top">
          <div className="play-group">
            <button
              className={`ctrl-btn ${playing ? 'active' : ''}`}
              style={{ padding: '5px 12px' }}
              onClick={() => {
                if (progress >= 0.995) setProgress(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? <Pause size={13} /> : <Play size={13} />}
              <span>{playing ? bh.pause : bh.autoPlay}</span>
            </button>
            <button
              className="ctrl-btn"
              style={{ padding: '5px 9px' }}
              title={bh.btnCollapseNow}
              onClick={() => {
                setProgress(0);
                setPlaying(true);
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div
            style={{
              fontSize: 12,
              fontFamily: 'var(--font-mono)',
              color: state.stage.accentHex,
              fontWeight: 600,
            }}
          >
            {stageCopy.shortTitle} · {initialMass} M☉ → {remnantCopy.name}
          </div>
        </div>

        <div className="slider-box">
          <div className="slider-head">
            <span>{bh.sliderLabel}</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: '#eef4ff' }}>
              {Math.round(progress * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.002}
            value={progress}
            onChange={(e) => {
              setPlaying(false);
              setProgress(Number(e.target.value));
            }}
          />
        </div>
      </div>
    </div>
  );
}
