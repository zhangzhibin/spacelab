import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Circle,
  Flame,
  Gauge,
  Moon,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Sparkles,
  Sun,
  Thermometer,
  Wind,
  Wrench,
} from 'lucide-react';
import {
  BUILDABLE_MODULES,
  MODULE_SPECS,
  TARGET_ORBITS,
  TARGET_SCIENCE,
  createInitialStationState,
  dockModule,
  fireReboost,
  stepStationState,
  type ModuleKind,
  type StationGameState,
} from '../../core/station-sim';
import { useLocale } from '../../core/i18n';
import { STATION_KNOWLEDGE_RULES, type KnowledgeRuleId } from './knowledge';
import { StationCanvas } from './StationCanvas';

export function SpaceStationLab() {
  const { t } = useLocale();
  const stCopy = t.station;

  const [game, setGame] = useState<StationGameState>(createInitialStationState);
  const [selectedModule, setSelectedModule] = useState<ModuleKind>('solar');
  const [playing, setPlaying] = useState(true);

  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      if (playingRef.current) {
        setGame((prev) => stepStationState(prev, dt));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const masteredRules = useMemo(() => {
    const set = new Set<KnowledgeRuleId>();
    if (game.survivedEclipse) set.add('eclipse-battery');
    if (game.cooledOverheat || (game.modules.some((m) => m.kind === 'radiator') && game.metrics.netHeatKw <= 0)) {
      set.add('vacuum-radiator');
    }
    if (game.metrics.activeLabs >= 1 && game.metrics.netO2 >= 0) set.add('eclss-balance');
    if (game.usedReboost) set.add('orbital-drag');
    if (game.status === 'won') set.add('modular-science');
    return set;
  }, [game]);

  const selectedSpec = MODULE_SPECS[selectedModule];
  const canAfford = game.budgetM >= selectedSpec.costM && game.status === 'playing';
  const canReboost = game.propellant >= 12 && game.status === 'playing';

  const handleRestart = () => {
    setGame(createInitialStationState());
    setSelectedModule('solar');
    setPlaying(true);
  };

  const battPct = Math.round((game.batteryKwh / Math.max(1, game.metrics.batteryCapKwh)) * 100);
  const tempWarn = game.temperatureC >= 60;
  const altWarn = game.altitudeKm <= 360;
  const o2Warn = game.oxygenPct <= 35;

  return (
    <div className="lab-stage">
      <StationCanvas
        state={game}
        selectedModule={selectedModule}
        canAffordSelected={canAfford}
        onDock={(gx, gy) => setGame((prev) => dockModule(prev, selectedModule, gx, gy))}
      />

      {/* Left Real-Time Station Engineering Telemetry */}
      <aside className="glass-panel panel-left">
        <div className="section-label">
          <span>{stCopy.heading}</span>
          <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
            ${game.budgetM}M
          </span>
        </div>

        {/* Sunlight / Earth Eclipse Live Banner */}
        <div className={`eclipse-banner ${game.inEclipse ? 'lunar' : 'solar'}`}>
          <div className="eclipse-title">
            {game.inEclipse ? <Moon size={14} color="#f87171" /> : <Sun size={14} color="#ffbb44" />}
            <span>{game.inEclipse ? stCopy.eclipseTag : stCopy.sunlightTag}</span>
          </div>
          <div className="comp-bar" style={{ height: 6, marginTop: 6 }}>
            <div
              style={{
                width: `${Math.round(game.orbitPhase * 100)}%`,
                background: game.inEclipse ? '#818cf8' : '#fbbf24',
              }}
            />
          </div>
          <div className="slider-head" style={{ marginTop: 4, fontSize: 10.5 }}>
            <span>
              {stCopy.orbitCounter}: {game.orbitsCompleted}/{TARGET_ORBITS}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {stCopy.scienceLabel}: {Math.floor(game.sciencePoints)}/{TARGET_SCIENCE} SP
            </span>
          </div>
        </div>

        {/* 5 Core Interlocking Engineering Gauges */}
        <div className="telemetry-grid">
          <div className="telemetry-card">
            <div className="telemetry-k" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <BatteryCharging size={11} color="#facc15" /> {stCopy.batteryLabel}
            </div>
            <div className="telemetry-v" style={{ color: battPct < 25 ? '#f43f5e' : '#facc15' }}>
              {battPct}%
            </div>
            <div className="telemetry-sub">
              {stCopy.powerLabel}: {game.metrics.netPowerKw >= 0 ? '+' : ''}
              {game.metrics.netPowerKw} kW
            </div>
          </div>

          <div className="telemetry-card">
            <div className="telemetry-k" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Thermometer size={11} color="#fb923c" /> {stCopy.tempLabel}
            </div>
            <div className="telemetry-v" style={{ color: tempWarn ? '#f43f5e' : '#eef4ff' }}>
              {Math.round(game.temperatureC)}°C
            </div>
            <div className="telemetry-sub">
              {game.metrics.netHeatKw >= 0 ? '+' : ''}
              {game.metrics.netHeatKw} kWth
            </div>
          </div>

          <div className="telemetry-card">
            <div className="telemetry-k" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Wind size={11} color="#34d399" /> {stCopy.o2Label}
            </div>
            <div className="telemetry-v" style={{ color: o2Warn ? '#f43f5e' : '#34d399' }}>
              {Math.round(game.oxygenPct)}%
            </div>
            <div className="telemetry-sub">
              {game.metrics.netO2 >= 0 ? '+' : ''}
              {game.metrics.netO2}/s
            </div>
          </div>

          <div className="telemetry-card">
            <div className="telemetry-k" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Gauge size={11} color="#38bdf8" /> {stCopy.altLabel}
            </div>
            <div className="telemetry-v" style={{ color: altWarn ? '#f43f5e' : '#38bdf8' }}>
              {game.altitudeKm.toFixed(0)} km
            </div>
            <div className="telemetry-sub">-{game.metrics.altitudeDecayPerSec} km/s</div>
          </div>
        </div>

        {/* Science & Crew Summary + Orbital Reboost Trigger */}
        <div className="telemetry-card">
          <div className="slider-head" style={{ fontSize: 11, marginBottom: 4 }}>
            <span>
              {stCopy.crewLabel}: <strong>{game.metrics.crewCount}</strong> / {game.metrics.labCount}
            </span>
            <span style={{ color: '#f472b6', fontFamily: 'var(--font-mono)' }}>
              +{game.metrics.sciencePerSec} SP/s
            </span>
          </div>
          <div className="comp-bar" style={{ height: 8, marginBottom: 8 }}>
            <div
              style={{
                width: `${Math.min(100, (game.sciencePoints / TARGET_SCIENCE) * 100)}%`,
                background: 'linear-gradient(90deg, #38bdf8, #f472b6)',
              }}
            />
          </div>
          <button
            className={`ctrl-btn ${canReboost ? 'action-comet' : ''}`}
            style={{ width: '100%', opacity: canReboost ? 1 : 0.55 }}
            disabled={!canReboost}
            onClick={() => setGame((prev) => fireReboost(prev))}
          >
            <Rocket size={13} />
            <span>
              {canReboost
                ? `${stCopy.reboostBtn} (${stCopy.propellantLabel}: ${game.propellant})`
                : stCopy.reboostNoFuel}
            </span>
          </button>
        </div>

        {/* Engineering Laws Mastered (Game-Anything knowledge.ts tracker!) */}
        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={12} color="#ffbb44" /> {stCopy.rulesHeading}
            </span>
            <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
              {masteredRules.size}/{STATION_KNOWLEDGE_RULES.length}
            </span>
          </div>
          <div className="mission-list">
            {STATION_KNOWLEDGE_RULES.map((r) => {
              const done = masteredRules.has(r.id);
              const copy = stCopy.rules[r.id];
              return (
                <div key={r.id} className={`mission-item ${done ? 'done' : ''}`}>
                  <div className="mission-head">
                    <span>{copy.title}</span>
                    {done ? (
                      <CheckCircle2 size={14} color="#34d399" style={{ flexShrink: 0 }} />
                    ) : (
                      <Circle size={13} color="#6e82a8" style={{ flexShrink: 0 }} />
                    )}
                  </div>
                  <div className={done ? 'mission-fact' : 'mission-hint'}>{copy.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Modular Blueprint Build Palette */}
      <aside className="glass-panel panel-right">
        <div className="section-label">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Wrench size={12} color="#38bdf8" /> {stCopy.buildHeading}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {BUILDABLE_MODULES.map((kind) => {
            const spec = MODULE_SPECS[kind];
            const copy = stCopy.modules[kind];
            const selected = selectedModule === kind;
            const affordable = game.budgetM >= spec.costM;
            return (
              <button
                key={kind}
                className={`module-pick-btn ${selected ? 'active' : ''}`}
                style={{
                  borderColor: selected ? spec.accentHex : undefined,
                  opacity: affordable ? 1 : 0.5,
                }}
                onClick={() => setSelectedModule(kind)}
              >
                <div className="module-pick-head">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <i
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: spec.accentHex,
                        display: 'inline-block',
                      }}
                    />
                    <strong>{copy.name}</strong>
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: '#34d399' }}>
                    ${spec.costM}M
                  </span>
                </div>
                <div className="module-pick-stat">{copy.stat}</div>
                <div className="module-pick-tip">{copy.tip}</div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Win / Loss Space Engineering Debrief Modal */}
      {game.status !== 'playing' && (
        <div className="debrief-overlay">
          <div className={`glass-panel debrief-card ${game.status === 'won' ? 'won' : 'lost'}`}>
            <div className="debrief-icon">
              {game.status === 'won' ? (
                <Sparkles size={28} color="#34d399" />
              ) : (
                <AlertTriangle size={28} color="#f87171" />
              )}
            </div>
            <h2 className="debrief-title">{stCopy.debrief[game.status].title}</h2>
            <p className="debrief-summary">{stCopy.debrief[game.status].summary}</p>
            <div className="debrief-lesson">
              <Flame size={14} color="#ffbb44" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{stCopy.debrief[game.status].lesson}</span>
            </div>
            <button
              className="ctrl-btn active"
              style={{ marginTop: 14, width: '100%', padding: '10px 14px', fontSize: 13 }}
              onClick={handleRestart}
            >
              <RotateCcw size={14} />
              <span>{stCopy.reset}</span>
            </button>
          </div>
        </div>
      )}

      <div className="canvas-hint">{stCopy.dockHint}</div>

      {/* Bottom Compact Control Bar */}
      <div className="glass-panel panel-bottom" style={{ width: 'min(640px, calc(100% - 28px))' }}>
        <div className="timeline-top">
          <div className="play-group">
            <button
              className={`ctrl-btn ${playing ? 'active' : ''}`}
              style={{ padding: '5px 12px' }}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <Pause size={13} /> : <Play size={13} />}
              <span>{playing ? stCopy.pause : stCopy.play}</span>
            </button>
            <button className="ctrl-btn" style={{ padding: '5px 10px' }} onClick={handleRestart}>
              <RotateCcw size={13} />
              <span>{stCopy.reset}</span>
            </button>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{stCopy.goalBanner}</div>
        </div>
      </div>
    </div>
  );
}
