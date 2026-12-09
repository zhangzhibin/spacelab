import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  CheckCircle2,
  Circle,
  CloudRain,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { COSMIC_EPOCHS, computeBigBangState, type EpochId } from '../../core/bigbang-sim';
import { useLocale } from '../../core/i18n';
import { BigBangCanvas } from './BigBangCanvas';

const MISSION_IDS = [
  'witness-bang',
  'witness-cmb',
  'trigger-supernova',
  'witness-disk',
  'deliver-water',
] as const;

export function BigBangLab() {
  const { t } = useLocale();
  const bb = t.bigBang;

  const [progress, setProgress] = useState(0.02);
  const [playing, setPlaying] = useState(true);
  const [bangPulseNonce, setBangPulseNonce] = useState(1);
  const [supernovaNonce, setSupernovaNonce] = useState(0);
  const [cometNonce, setCometNonce] = useState(0);
  const [completedMissions, setCompletedMissions] = useState<Set<string>>(() => new Set(['witness-bang']));

  const playingRef = useRef(playing);
  playingRef.current = playing;

  // Smooth ~42s full cosmic evolution story playback
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playingRef.current) {
        setProgress((p) => {
          const next = p + dt * 0.023;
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

  const state = useMemo(() => computeBigBangState(progress), [progress]);
  const epochCopy = bb.epochs[state.epoch.id];

  // Unlock progress-driven discovery missions automatically
  useEffect(() => {
    setCompletedMissions((prev) => {
      let changed = false;
      const next = new Set(prev);
      if (state.progress <= 0.08 && !next.has('witness-bang')) {
        next.add('witness-bang');
        changed = true;
      }
      if (state.epoch.id === 'cmb' && !next.has('witness-cmb')) {
        next.add('witness-cmb');
        changed = true;
      }
      if (state.epoch.id === 'solar-nebula' && !next.has('witness-disk')) {
        next.add('witness-disk');
        changed = true;
      }
      return changed ? next : prev;
    });
  }, [state.progress, state.epoch.id]);

  const jumpToEpoch = (id: EpochId) => {
    const def = COSMIC_EPOCHS.find((e) => e.id === id);
    if (!def) return;
    setProgress(def.center);
    setPlaying(false);
    if (id === 'inflation') setBangPulseNonce((n) => n + 1);
    if (id === 'supernovae') setSupernovaNonce((n) => n + 1);
  };

  const triggerReplayBang = () => {
    setProgress(0.0);
    setPlaying(true);
    setBangPulseNonce((n) => n + 1);
    setCompletedMissions((prev) => new Set(prev).add('witness-bang'));
  };

  const triggerSupernova = () => {
    if (progress < 0.42 || progress > 0.72) {
      setProgress(0.55);
      setPlaying(false);
    }
    setSupernovaNonce((n) => n + 1);
    setCompletedMissions((prev) => new Set(prev).add('trigger-supernova'));
  };

  const triggerComets = () => {
    if (progress < 0.85) {
      setProgress(0.95);
      setPlaying(false);
    }
    setCometNonce((n) => n + 1);
    setCompletedMissions((prev) => new Set(prev).add('deliver-water'));
  };

  const comp = state.composition;

  return (
    <div className="lab-stage">
      <BigBangCanvas
        state={state}
        bangPulseNonce={bangPulseNonce}
        supernovaNonce={supernovaNonce}
        cometNonce={cometNonce}
        sceneAria={bb.sceneAria}
      />

      {/* Left Cosmic Telemetry + Story + Elemental Composition + 8 Epochs */}
      <aside className="glass-panel panel-left">
        <div className="section-label">
          <span>{bb.telemetryHeading}</span>
          <span style={{ color: state.epoch.accentHex, fontFamily: 'var(--font-mono)' }}>
            {state.epoch.index + 1} / {COSMIC_EPOCHS.length}
          </span>
        </div>

        <div
          className="epoch-story-card"
          style={{ borderColor: `${state.epoch.accentHex}70` }}
        >
          <div className="epoch-story-title" style={{ color: state.epoch.accentHex }}>
            {epochCopy.title}
          </div>
          <div className="epoch-story-body">{epochCopy.summary}</div>
          <div className="epoch-story-tip">{epochCopy.scienceTip}</div>
        </div>

        <div className="telemetry-grid">
          <div className="telemetry-card">
            <div className="telemetry-k">{bb.ageLabel}</div>
            <div className="telemetry-v" style={{ fontSize: 12 }}>
              {epochCopy.ageText}
            </div>
          </div>
          <div className="telemetry-card">
            <div className="telemetry-k">{bb.tempLabel}</div>
            <div className="telemetry-v" style={{ fontSize: 12 }}>
              {epochCopy.tempText}
            </div>
          </div>
        </div>

        {/* Live Elemental Composition Bar */}
        <div className="telemetry-card">
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Atom size={12} color="#38bdf8" /> {bb.compositionHeading}
            </span>
          </div>
          <div className="comp-bar" role="img" aria-label={bb.compositionHeading}>
            {comp.energy > 0 && (
              <div style={{ width: `${comp.energy}%`, background: '#e879f9' }} />
            )}
            {comp.hydrogen > 0 && (
              <div style={{ width: `${comp.hydrogen}%`, background: '#38bdf8' }} />
            )}
            {comp.helium > 0 && (
              <div style={{ width: `${comp.helium}%`, background: '#fbbf24' }} />
            )}
            {comp.heavy > 0 && (
              <div style={{ width: `${comp.heavy}%`, background: '#f43f5e' }} />
            )}
          </div>
          <div className="comp-legend">
            {comp.energy > 0 && (
              <span>
                <i style={{ background: '#e879f9' }} />
                {bb.compEnergy} {comp.energy}%
              </span>
            )}
            {comp.hydrogen > 0 && (
              <span>
                <i style={{ background: '#38bdf8' }} />
                {bb.compH} {comp.hydrogen}%
              </span>
            )}
            {comp.helium > 0 && (
              <span>
                <i style={{ background: '#fbbf24' }} />
                {bb.compHe} {comp.helium}%
              </span>
            )}
            {comp.heavy > 0 && (
              <span>
                <i style={{ background: '#f43f5e' }} />
                {bb.compHeavy} {comp.heavy}%
              </span>
            )}
          </div>
          <div className="telemetry-sub" style={{ marginTop: 4 }}>
            {state.progress >= 0.72 ? bb.compNoteRocky : bb.compNoteCosmic}
          </div>
        </div>

        {/* 8 Direct Cosmic Epoch Jump Buttons */}
        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span>{bb.epochsHeading}</span>
          </div>
          <div className="btn-grid">
            {COSMIC_EPOCHS.map((ep) => (
              <button
                key={ep.id}
                className={`ctrl-btn ${state.epoch.id === ep.id ? 'active' : ''}`}
                style={
                  state.epoch.id === ep.id
                    ? { borderColor: ep.accentHex, color: '#ffffff' }
                    : undefined
                }
                onClick={() => jumpToEpoch(ep.id)}
              >
                {bb.epochs[ep.id].shortTitle}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Interactive Cosmic Triggers + Discovery Missions */}
      <aside className="glass-panel panel-right">
        <div>
          <div className="section-label" style={{ marginBottom: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Zap size={12} color="#ffbb44" /> {bb.actionsHeading}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button className="ctrl-btn action-bang" onClick={triggerReplayBang}>
              <Sparkles size={13} />
              <span>{bb.btnReplayBang}</span>
            </button>
            <button className="ctrl-btn action-nova" onClick={triggerSupernova}>
              <Flame size={13} />
              <span>{bb.btnSupernova}</span>
            </button>
            <button className="ctrl-btn action-comet" onClick={triggerComets}>
              <CloudRain size={13} />
              <span>{bb.btnComets}</span>
            </button>
          </div>
        </div>

        <div>
          <div className="section-label" style={{ marginBottom: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} color="#ffbb44" /> {bb.missionsHeading}
            </span>
            <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
              {completedMissions.size}/{MISSION_IDS.length}
            </span>
          </div>
          <div className="mission-list">
            {MISSION_IDS.map((id) => {
              const done = completedMissions.has(id);
              const copy = bb.missions[id];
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

      <div className="canvas-hint">{bb.canvasHint}</div>

      {/* Bottom Logarithmic Cosmic Timeline */}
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
              <span>{playing ? bb.pause : bb.autoPlay}</span>
            </button>
            <button
              className="ctrl-btn"
              style={{ padding: '5px 9px' }}
              title={bb.btnReplayBang}
              onClick={triggerReplayBang}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div
            style={{
              fontSize: 12,
              fontFamily: 'var(--font-mono)',
              color: state.epoch.accentHex,
              fontWeight: 600,
            }}
          >
            {epochCopy.shortTitle} · {epochCopy.ageText}
          </div>
        </div>

        <div className="slider-box">
          <div className="slider-head">
            <span>{bb.sliderLabel}</span>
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
