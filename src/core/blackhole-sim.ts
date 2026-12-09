// Pure TypeScript stellar-collapse & black hole formation model (1 Msun .. 40 Msun)

export type BHStageId =
  | 'main-sequence'
  | 'supergiant'
  | 'iron-core'
  | 'collapse'
  | 'supernova'
  | 'remnant';

export type RemnantKind = 'white-dwarf' | 'neutron-star' | 'black-hole';

export interface BHStageDef {
  id: BHStageId;
  index: number;
  start: number;
  end: number;
  center: number;
  accentHex: string;
}

export const BH_STAGES: BHStageDef[] = [
  { id: 'main-sequence', index: 0, start: 0.0, end: 0.17, center: 0.08, accentHex: '#60a5fa' },
  { id: 'supergiant', index: 1, start: 0.17, end: 0.35, center: 0.26, accentHex: '#fb923c' },
  { id: 'iron-core', index: 2, start: 0.35, end: 0.52, center: 0.44, accentHex: '#ef4444' },
  { id: 'collapse', index: 3, start: 0.52, end: 0.67, center: 0.59, accentHex: '#c084fc' },
  { id: 'supernova', index: 4, start: 0.67, end: 0.83, center: 0.74, accentHex: '#facc15' },
  { id: 'remnant', index: 5, start: 0.83, end: 1.0, center: 0.96, accentHex: '#38bdf8' },
];

export interface BlackHoleState {
  progress: number;          // 0 .. 1
  initialMassSolar: number;  // 1 .. 40 M_sun
  remnantKind: RemnantKind;
  remnantMassSolar: number;  // Final compact object mass
  schwarzschildKm: number;   // R_s = 2.95 * M_remnant (km)
  escapeVelocityC: number;   // 0..1 fraction of speed of light c (1.00c for Black Hole!)
  gravityForce: number;      // 0..100 visual balance bar
  radiationPressure: number; // 0..100 visual balance bar
  coreElementKey: 'H' | 'HeC' | 'Fe' | 'degenerate' | 'singularity';
  stage: BHStageDef;
  stageLocalT: number;

  // Smooth 3D visual blend weights
  wStar: number;             // main-sequence / supergiant envelope
  starExpand: number;        // 1.0 -> 2.1 supergiant expansion -> 0.12 collapse
  starRedness: number;       // 0 = hot blue O-type, 1 = deep red supergiant
  wIronCore: number;         // glowing iron core visible inside translucent star
  wCollapse: number;         // intense inward suction lines
  wSupernova: number;        // expanding shockwave nebula
  wRemnant: number;          // final white dwarf / neutron star / black hole
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function band(x: number, a: number, b: number, c: number, d: number): number {
  return smoothstep(a, b, x) * (1 - smoothstep(c, d, x));
}

export function remnantForMass(massSolar: number): RemnantKind {
  if (massSolar < 8) return 'white-dwarf';
  if (massSolar < 20) return 'neutron-star';
  return 'black-hole';
}

export function computeBlackHoleState(rawProgress: number, initialMassSolar: number): BlackHoleState {
  const p = clamp01(rawProgress);
  const mass = Math.max(1, Math.min(40, initialMassSolar));
  const remnantKind = remnantForMass(mass);

  const stage =
    BH_STAGES.find((s) => p >= s.start && (p < s.end || s.end === 1)) ?? BH_STAGES[0];
  const stageLocalT = clamp01((p - stage.start) / (stage.end - stage.start));

  // Compact remnant mass estimation
  const remnantMassSolar =
    remnantKind === 'white-dwarf'
      ? +(0.55 + (mass / 8) * 0.72).toFixed(2)
      : remnantKind === 'neutron-star'
        ? +(1.35 + ((mass - 8) / 12) * 0.75).toFixed(2)
        : +(3.2 + ((mass - 20) / 20) * 14.5).toFixed(1);

  // Real Schwarzschild radius: R_s = 2GM/c^2 ≈ 2.953 km per solar mass
  const schwarzschildKm = +(remnantMassSolar * 2.953).toFixed(1);

  // Visual blend weights
  const wStar = 1 - smoothstep(0.62, 0.76, p);
  const expandUp = smoothstep(0.14, 0.34, p);
  const implosion = smoothstep(0.51, 0.68, p);
  const starExpand = (0.85 + Math.min(0.45, mass * 0.012)) * (1 + expandUp * 0.78) * (1 - implosion * 0.85);

  // Low-mass stars start yellow-white; high-mass stars start blazing blue-white, then redden in supergiant phase
  const baseRed = mass < 5 ? 0.45 : mass < 14 ? 0.2 : 0.0;
  const starRedness = clamp01(baseRed + smoothstep(0.16, 0.36, p) * 0.82);

  const wIronCore = band(p, 0.32, 0.42, 0.62, 0.72);
  const wCollapse = band(p, 0.49, 0.56, 0.66, 0.74);
  const wSupernova = band(p, 0.65, 0.72, 0.86, 0.98);
  const wRemnant = smoothstep(0.76, 0.88, p);

  // Hydrostatic balance: Radiation Pressure vs Gravity
  let gravityForce = 62;
  let radiationPressure = 62;
  if (p < 0.35) {
    gravityForce = 62;
    radiationPressure = 62 + smoothstep(0.18, 0.32, p) * 8; // outer envelope swells
  } else if (p < 0.52) {
    gravityForce = 76;
    radiationPressure = 62 - smoothstep(0.35, 0.52, p) * 44; // iron core stops generating energy!
  } else if (p < 0.72) {
    gravityForce = 100;
    radiationPressure = Math.max(4, 18 * (1 - smoothstep(0.52, 0.64, p)));
  } else {
    gravityForce = remnantKind === 'black-hole' ? 100 : remnantKind === 'neutron-star' ? 92 : 68;
    radiationPressure = remnantKind === 'black-hole' ? 0 : remnantKind === 'neutron-star' ? 92 : 68;
  }

  let escapeVelocityC = 0.002;
  if (p > 0.52) {
    const k = smoothstep(0.52, 0.86, p);
    const targetV = remnantKind === 'black-hole' ? 1.0 : remnantKind === 'neutron-star' ? 0.62 : 0.02;
    escapeVelocityC = 0.002 + k * (targetV - 0.002);
  }

  let coreElementKey: BlackHoleState['coreElementKey'] = 'H';
  if (p >= 0.82) {
    coreElementKey = remnantKind === 'black-hole' ? 'singularity' : 'degenerate';
  } else if (p >= 0.36) {
    coreElementKey = remnantKind === 'white-dwarf' ? 'HeC' : 'Fe';
  } else if (p >= 0.18) {
    coreElementKey = 'HeC';
  }

  return {
    progress: p,
    initialMassSolar: mass,
    remnantKind,
    remnantMassSolar,
    schwarzschildKm,
    escapeVelocityC,
    gravityForce: Math.round(gravityForce),
    radiationPressure: Math.round(radiationPressure),
    coreElementKey,
    stage,
    stageLocalT,
    wStar,
    starExpand,
    starRedness,
    wIronCore,
    wCollapse,
    wSupernova,
    wRemnant,
  };
}
