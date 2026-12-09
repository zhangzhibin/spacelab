// Deterministic Low-Earth-Orbit (LEO) Space Station physics & modular docking simulation

export type ModuleKind =
  | 'core'
  | 'solar'
  | 'battery'
  | 'radiator'
  | 'eclss'
  | 'habitat'
  | 'lab'
  | 'thruster';

export interface ModuleSpec {
  kind: ModuleKind;
  costM: number;          // Launch cost ($M)
  powerSunKw: number;     // Power generated in sunlight (+kW)
  powerUseKw: number;     // Continuous power draw (kW)
  batteryKwh: number;     // Energy storage capacity (kWh)
  heatGenKw: number;      // Internal waste heat generated (+kWth)
  heatRejectKw: number;   // Infrared heat rejection in vacuum (-kWth)
  o2Prod: number;         // O2 generated per sec
  o2Use: number;          // O2 consumed per sec (crew)
  crewCap: number;        // Crew members housed
  scienceRate: number;    // Science points per sec (requires crew & power)
  dragFactor: number;     // Upper-atmosphere aerodynamic drag contribution
  propellantCap: number;  // Fuel added for orbital reboosts
  providesPorts: boolean; // Structural pressurized modules offer new adjacent docking ports
  accentHex: string;
}

export const MODULE_SPECS: Record<ModuleKind, ModuleSpec> = {
  core: {
    kind: 'core',
    costM: 0,
    powerSunKw: 3.5,
    powerUseKw: 2.0,
    batteryKwh: 28,
    heatGenKw: 2.0,
    heatRejectKw: 2.5,
    o2Prod: 2.2,
    o2Use: 1.0,
    crewCap: 1,
    scienceRate: 0.4,
    dragFactor: 1.0,
    propellantCap: 15,
    providesPorts: true,
    accentHex: '#94a3b8',
  },
  solar: {
    kind: 'solar',
    costM: 20,
    powerSunKw: 9.0,
    powerUseKw: 0,
    batteryKwh: 0,
    heatGenKw: 0.4,
    heatRejectKw: 0,
    o2Prod: 0,
    o2Use: 0,
    crewCap: 0,
    scienceRate: 0,
    dragFactor: 2.4, // Huge solar arrays catch upper-atmosphere drag!
    propellantCap: 0,
    providesPorts: false,
    accentHex: '#38bdf8',
  },
  battery: {
    kind: 'battery',
    costM: 15,
    powerSunKw: 0,
    powerUseKw: 0.2,
    batteryKwh: 55,
    heatGenKw: 1.2,
    heatRejectKw: 0,
    o2Prod: 0,
    o2Use: 0,
    crewCap: 0,
    scienceRate: 0,
    dragFactor: 0.6,
    propellantCap: 0,
    providesPorts: true,
    accentHex: '#facc15',
  },
  radiator: {
    kind: 'radiator',
    costM: 18,
    powerSunKw: 0,
    powerUseKw: 0.5,
    batteryKwh: 0,
    heatGenKw: 0,
    heatRejectKw: 8.5,
    o2Prod: 0,
    o2Use: 0,
    crewCap: 0,
    scienceRate: 0,
    dragFactor: 1.3,
    propellantCap: 0,
    providesPorts: false,
    accentHex: '#fb923c',
  },
  eclss: {
    kind: 'eclss',
    costM: 24,
    powerSunKw: 0,
    powerUseKw: 2.2,
    batteryKwh: 0,
    heatGenKw: 2.2,
    heatRejectKw: 0,
    o2Prod: 4.5,
    o2Use: 0,
    crewCap: 0,
    scienceRate: 0,
    dragFactor: 0.7,
    propellantCap: 0,
    providesPorts: true,
    accentHex: '#34d399',
  },
  habitat: {
    kind: 'habitat',
    costM: 28,
    powerSunKw: 0,
    powerUseKw: 1.8,
    batteryKwh: 0,
    heatGenKw: 2.0,
    heatRejectKw: 0,
    o2Prod: 0,
    o2Use: 2.2,
    crewCap: 2,
    scienceRate: 0,
    dragFactor: 0.9,
    propellantCap: 0,
    providesPorts: true,
    accentHex: '#a78bfa',
  },
  lab: {
    kind: 'lab',
    costM: 34,
    powerSunKw: 0,
    powerUseKw: 3.6,
    batteryKwh: 0,
    heatGenKw: 4.2,
    heatRejectKw: 0,
    o2Prod: 0,
    o2Use: 0.4,
    crewCap: 0,
    scienceRate: 4.2, // Needs at least 2 crew per lab to operate at full efficiency!
    dragFactor: 0.9,
    propellantCap: 0,
    providesPorts: true,
    accentHex: '#f472b6',
  },
  thruster: {
    kind: 'thruster',
    costM: 22,
    powerSunKw: 0,
    powerUseKw: 0.6,
    batteryKwh: 0,
    heatGenKw: 1.0,
    heatRejectKw: 0,
    o2Prod: 0,
    o2Use: 0,
    crewCap: 0,
    scienceRate: 0,
    dragFactor: 0.5,
    propellantCap: 45,
    providesPorts: true,
    accentHex: '#60a5fa',
  },
};

export const BUILDABLE_MODULES: ModuleKind[] = [
  'solar',
  'battery',
  'radiator',
  'eclss',
  'habitat',
  'lab',
  'thruster',
];

export interface PlacedModule {
  id: string;
  kind: ModuleKind;
  gx: number; // Integer docking grid coordinate (core sits at 0, 0)
  gy: number;
  placedAt: number;
}

export type GameStatus = 'playing' | 'won' | 'lost-power' | 'lost-heat' | 'lost-o2' | 'lost-orbit';

export interface StationMetrics {
  powerGenKw: number;
  powerUseKw: number;
  netPowerKw: number;
  batteryCapKwh: number;
  heatGenKw: number;
  heatRejectKw: number;
  netHeatKw: number;
  o2Prod: number;
  o2Use: number;
  netO2: number;
  crewCount: number;
  labCount: number;
  activeLabs: number;
  sciencePerSec: number;
  totalDrag: number;
  altitudeDecayPerSec: number;
  hasThruster: boolean;
}

export interface StationGameState {
  modules: PlacedModule[];
  budgetM: number;
  orbitPhase: number;      // 0..1 per LEO orbit (~24s real time): 0..0.60 Sunlight, 0.60..1.0 Earth Eclipse!
  orbitsCompleted: number;
  inEclipse: boolean;
  elapsedSec: number;

  batteryKwh: number;
  temperatureC: number;    // Safe: 15..80°C; Overheat fail at >= 92°C
  oxygenPct: number;       // 0..100%; Fail at <= 0%
  altitudeKm: number;      // Starts 405 km; Re-entry burnup fail at <= 330 km
  propellant: number;      // Fuel for Reboost burns
  sciencePoints: number;   // Target: 100 SP + 2+ orbits completed!

  reboostFlash: number;    // 0..1 visual thruster plume timer
  status: GameStatus;
  survivedEclipse: boolean;
  usedReboost: boolean;
  cooledOverheat: boolean;
  everHotWarning: boolean;
  metrics: StationMetrics;
}

export const ORBIT_DURATION_SEC = 22; // 1 full 90-min LEO orbit compressed to 22 seconds
export const TARGET_SCIENCE = 100;
export const TARGET_ORBITS = 2;

export function getOpenDockingPorts(modules: PlacedModule[]): Array<{ gx: number; gy: number }> {
  const occupied = new Set(modules.map((m) => `${m.gx},${m.gy}`));
  const ports = new Map<string, { gx: number; gy: number }>();
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const m of modules) {
    if (!MODULE_SPECS[m.kind].providesPorts) continue;
    for (const [dx, dy] of dirs) {
      const nx = m.gx + dx;
      const ny = m.gy + dy;
      // Keep station cleanly within visual docking envelope (-4..4, -3..3)
      if (Math.abs(nx) > 4 || Math.abs(ny) > 3) continue;
      const key = `${nx},${ny}`;
      if (!occupied.has(key)) ports.set(key, { gx: nx, gy: ny });
    }
  }
  return [...ports.values()];
}

export function computeStationMetrics(
  modules: PlacedModule[],
  inEclipse: boolean,
  hasPower: boolean,
): StationMetrics {
  let powerGenKw = 0;
  let powerUseKw = 0;
  let batteryCapKwh = 0;
  let heatGenKw = 0;
  let heatRejectKw = 0;
  let o2Prod = 0;
  let o2Use = 0;
  let crewCount = 0;
  let labCount = 0;
  let totalDrag = 0;
  let hasThruster = false;

  for (const m of modules) {
    const s = MODULE_SPECS[m.kind];
    powerGenKw += inEclipse ? 0 : s.powerSunKw;
    powerUseKw += s.powerUseKw;
    batteryCapKwh += s.batteryKwh;
    heatGenKw += s.heatGenKw;
    heatRejectKw += s.heatRejectKw;
    o2Prod += s.o2Prod;
    o2Use += s.o2Use;
    crewCount += s.crewCap;
    if (m.kind === 'lab') labCount += 1;
    if (m.kind === 'thruster') hasThruster = true;
    totalDrag += s.dragFactor;
  }

  // Every Science Lab needs 2 crew (core has 1 crew -> 0.5x lab unless you add a Habitat!)
  const crewNeeded = labCount * 2;
  const staffingRatio = labCount === 0 ? 1 : Math.min(1, crewCount / Math.max(1, crewNeeded));
  const activeLabs = hasPower ? +(labCount * staffingRatio).toFixed(1) : 0;

  let baseScience = 0.4; // Core trickle
  if (hasPower) {
    baseScience += labCount * MODULE_SPECS.lab.scienceRate * staffingRatio;
  } else {
    baseScience = 0;
  }

  // Atmospheric drag decays orbital altitude faster when large solar panels are deployed
  const altitudeDecayPerSec = 0.24 + totalDrag * 0.17;

  return {
    powerGenKw: +powerGenKw.toFixed(1),
    powerUseKw: +powerUseKw.toFixed(1),
    netPowerKw: +(powerGenKw - powerUseKw).toFixed(1),
    batteryCapKwh,
    heatGenKw: +heatGenKw.toFixed(1),
    heatRejectKw: +heatRejectKw.toFixed(1),
    netHeatKw: +(heatGenKw - heatRejectKw).toFixed(1),
    o2Prod: +o2Prod.toFixed(1),
    o2Use: +o2Use.toFixed(1),
    netO2: +(o2Prod - o2Use).toFixed(1),
    crewCount,
    labCount,
    activeLabs,
    sciencePerSec: +baseScience.toFixed(1),
    totalDrag: +totalDrag.toFixed(1),
    altitudeDecayPerSec: +altitudeDecayPerSec.toFixed(2),
    hasThruster,
  };
}

export function createInitialStationState(): StationGameState {
  const modules: PlacedModule[] = [{ id: 'core-0', kind: 'core', gx: 0, gy: 0, placedAt: 0 }];
  const metrics = computeStationMetrics(modules, false, true);
  return {
    modules,
    budgetM: 185, // Generous enough to experiment & learn, tight enough to require real engineering balance!
    orbitPhase: 0.08,
    orbitsCompleted: 0,
    inEclipse: false,
    elapsedSec: 0,
    batteryKwh: 26,
    temperatureC: 24,
    oxygenPct: 100,
    altitudeKm: 405,
    propellant: 15,
    sciencePoints: 0,
    reboostFlash: 0,
    status: 'playing',
    survivedEclipse: false,
    usedReboost: false,
    cooledOverheat: false,
    everHotWarning: false,
    metrics,
  };
}

export function dockModule(
  prev: StationGameState,
  kind: ModuleKind,
  gx: number,
  gy: number,
): StationGameState {
  if (prev.status !== 'playing') return prev;
  const spec = MODULE_SPECS[kind];
  if (prev.budgetM < spec.costM) return prev;
  const ports = getOpenDockingPorts(prev.modules);
  if (!ports.some((p) => p.gx === gx && p.gy === gy)) return prev;

  const nextModules: PlacedModule[] = [
    ...prev.modules,
    { id: `${kind}-${prev.modules.length}`, kind, gx, gy, placedAt: prev.elapsedSec },
  ];
  const nextMetrics = computeStationMetrics(nextModules, prev.inEclipse, prev.batteryKwh > 0.1 || !prev.inEclipse);
  const nextBattery = Math.min(nextMetrics.batteryCapKwh, prev.batteryKwh + spec.batteryKwh * 0.7);
  const nextProp = prev.propellant + spec.propellantCap;

  return {
    ...prev,
    modules: nextModules,
    budgetM: prev.budgetM - spec.costM,
    batteryKwh: nextBattery,
    propellant: nextProp,
    metrics: nextMetrics,
  };
}

export function fireReboost(prev: StationGameState): StationGameState {
  if (prev.status !== 'playing') return prev;
  if (prev.propellant < 12) return prev;
  return {
    ...prev,
    propellant: Math.max(0, prev.propellant - 12),
    altitudeKm: Math.min(430, prev.altitudeKm + 32),
    reboostFlash: 1.0,
    usedReboost: true,
  };
}

export function stepStationState(prev: StationGameState, dt: number): StationGameState {
  if (prev.status !== 'playing') return prev;

  const prevPhase = prev.orbitPhase;
  const nextRawPhase = prevPhase + dt / ORBIT_DURATION_SEC;
  const completedNow = Math.floor(nextRawPhase);
  const orbitPhase = nextRawPhase - completedNow;
  const orbitsCompleted = prev.orbitsCompleted + completedNow;
  const inEclipse = orbitPhase >= 0.6;
  const survivedEclipse = prev.survivedEclipse || (prev.inEclipse && !inEclipse && prev.batteryKwh > 0.5);

  const metrics = computeStationMetrics(prev.modules, inEclipse, prev.batteryKwh > 0.1 || prev.metrics.powerGenKw > 0);

  // 1. Power & Battery
  const nextBattery = Math.max(
    0,
    Math.min(metrics.batteryCapKwh, prev.batteryKwh + metrics.netPowerKw * dt * 0.9),
  );

  // 2. Vacuum Thermal Balance (net positive heat climbs toward meltdown; negative cools to comfortable ~22°C)
  let nextTemp = prev.temperatureC;
  if (metrics.netHeatKw > 0) {
    nextTemp += metrics.netHeatKw * dt * 0.85;
  } else {
    // Radiators bring temperature smoothly down toward ambient 22°C
    nextTemp += (22 - nextTemp) * Math.min(1, dt * (0.25 + Math.abs(metrics.netHeatKw) * 0.08));
  }
  const everHotWarning = prev.everHotWarning || nextTemp >= 55;
  const cooledOverheat = prev.cooledOverheat || (everHotWarning && metrics.netHeatKw <= 0 && nextTemp < 42);

  // 3. Life Support O2
  const o2Rate = nextBattery > 0.2 ? metrics.netO2 : -metrics.o2Use; // ECLSS stops if blackout!
  const nextO2 = Math.max(0, Math.min(100, prev.oxygenPct + o2Rate * dt * 1.4));

  // 4. Orbital Altitude Decay (upper-atmosphere drag)
  const nextAlt = Math.max(320, prev.altitudeKm - metrics.altitudeDecayPerSec * dt);

  // 5. Science & Funding Grant (+$15M research grant every time you hit 25 / 50 / 75 SP!)
  const prevSP = prev.sciencePoints;
  const nextSP =
    nextBattery > 0.2 && nextTemp < 82
      ? Math.min(TARGET_SCIENCE, prevSP + metrics.sciencePerSec * dt)
      : prevSP;

  let grantM = 0;
  for (const milestone of [25, 50, 75]) {
    if (prevSP < milestone && nextSP >= milestone) grantM += 22;
  }

  // 6. Win / Loss Checks
  let status: GameStatus = 'playing';
  if (nextBattery <= 0.01 && metrics.netPowerKw < 0) status = 'lost-power';
  else if (nextTemp >= 92) status = 'lost-heat';
  else if (nextO2 <= 0.01) status = 'lost-o2';
  else if (nextAlt <= 330) status = 'lost-orbit';
  else if (nextSP >= TARGET_SCIENCE && orbitsCompleted >= TARGET_ORBITS) status = 'won';

  return {
    ...prev,
    budgetM: prev.budgetM + grantM,
    orbitPhase,
    orbitsCompleted,
    inEclipse,
    elapsedSec: prev.elapsedSec + dt,
    batteryKwh: nextBattery,
    temperatureC: nextTemp,
    oxygenPct: nextO2,
    altitudeKm: nextAlt,
    sciencePoints: nextSP,
    reboostFlash: Math.max(0, prev.reboostFlash - dt * 1.1),
    status,
    survivedEclipse,
    cooledOverheat,
    everHotWarning,
    metrics,
  };
}
