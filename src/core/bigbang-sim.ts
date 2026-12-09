// Pure TypeScript cosmic evolution model: Big Bang (T=0) -> Birth of Earth (~9.8 Gyr / 4.0 Ga)

export type EpochId =
  | 'inflation'
  | 'nucleosynthesis'
  | 'cmb'
  | 'first-stars'
  | 'supernovae'
  | 'solar-nebula'
  | 'accretion'
  | 'blue-earth';

export interface EpochDef {
  id: EpochId;
  index: number;
  start: number; // normalized progress 0..1
  end: number;
  center: number;
  accentHex: string;
}

export const COSMIC_EPOCHS: EpochDef[] = [
  { id: 'inflation', index: 0, start: 0.0, end: 0.125, center: 0.05, accentHex: '#e879f9' },
  { id: 'nucleosynthesis', index: 1, start: 0.125, end: 0.25, center: 0.185, accentHex: '#fb923c' },
  { id: 'cmb', index: 2, start: 0.25, end: 0.375, center: 0.31, accentHex: '#facc15' },
  { id: 'first-stars', index: 3, start: 0.375, end: 0.5, center: 0.44, accentHex: '#60a5fa' },
  { id: 'supernovae', index: 4, start: 0.5, end: 0.625, center: 0.56, accentHex: '#f43f5e' },
  { id: 'solar-nebula', index: 5, start: 0.625, end: 0.75, center: 0.69, accentHex: '#f59e0b' },
  { id: 'accretion', index: 6, start: 0.75, end: 0.875, center: 0.815, accentHex: '#ef4444' },
  { id: 'blue-earth', index: 7, start: 0.875, end: 1.0, center: 0.96, accentHex: '#38bdf8' },
];

export interface CosmicComposition {
  energy: number;   // % pure radiation / quark-gluon plasma
  hydrogen: number; // % H
  helium: number;   // % He
  heavy: number;    // % C, O, Si, Fe (metals / rocky planet building blocks)
}

export interface BigBangState {
  progress: number;          // 0 .. 1
  epoch: EpochDef;
  epochLocalT: number;       // 0 .. 1 within current epoch
  expansionFactor: number;   // visual radial scale
  temperatureDisplay: string;
  ageKey: EpochId;
  composition: CosmicComposition;
  // Blend weights (0..1) driving smooth 3D visual morphing in Three.js
  wSingularity: number;
  wPlasma: number;
  wCmbShell: number;
  wCosmicWeb: number;
  wSupernova: number;
  wProtoDisk: number;
  wProtoEarth: number;       // molten lava Earth + Theia impact
  wBlueEarth: number;        // cooled crust + ocean + clouds + newborn Moon
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function band(x: number, a: number, b: number, c: number, d: number): number {
  return smoothstep(a, b, x) * (1 - smoothstep(c, d, x));
}

export function computeBigBangState(rawProgress: number): BigBangState {
  const p = clamp01(rawProgress);
  const epoch =
    COSMIC_EPOCHS.find((e) => p >= e.start && (p < e.end || e.end === 1)) ?? COSMIC_EPOCHS[0];
  const epochLocalT = clamp01((p - epoch.start) / (epoch.end - epoch.start));

  // Visual blend weights across the 8 cosmic stages
  const wSingularity = 1 - smoothstep(0.02, 0.14, p);
  const wPlasma = band(p, 0.05, 0.14, 0.24, 0.34);
  const wCmbShell = band(p, 0.22, 0.3, 0.37, 0.46);
  const wCosmicWeb = band(p, 0.35, 0.44, 0.56, 0.66);
  const wSupernova = band(p, 0.47, 0.54, 0.62, 0.7);
  const wProtoDisk = band(p, 0.6, 0.68, 0.8, 0.9);
  const wProtoEarth = band(p, 0.73, 0.8, 0.88, 0.95);
  const wBlueEarth = smoothstep(0.86, 0.94, p);

  // Cosmic temperature readout across logarithmic history
  let temperatureDisplay = '10³² K';
  if (p < 0.06) temperatureDisplay = '10³² K';
  else if (p < 0.14) temperatureDisplay = '10²⁷ K';
  else if (p < 0.24) temperatureDisplay = '10⁹ K';
  else if (p < 0.37) temperatureDisplay = '3,000 K';
  else if (p < 0.5) temperatureDisplay = '60 K';
  else if (p < 0.63) temperatureDisplay = '12 K (星际)';
  else if (p < 0.76) temperatureDisplay = '2,500 K (原太阳)';
  else if (p < 0.88) temperatureDisplay = '1,800 K (熔岩地壳)';
  else temperatureDisplay = '290 K (液态水)';

  // Elemental composition shift from pure energy -> H/He -> heavy elements forged by supernovae -> rocky Earth
  let composition: CosmicComposition;
  if (p < 0.14) {
    const k = smoothstep(0.06, 0.14, p);
    composition = {
      energy: Math.round((1 - k) * 100),
      hydrogen: Math.round(k * 75),
      helium: Math.round(k * 25),
      heavy: 0,
    };
  } else if (p < 0.5) {
    composition = { energy: 0, hydrogen: 75, helium: 25, heavy: 0 };
  } else if (p < 0.72) {
    // Supernovae enrich local nebula with heavy elements (~2% cosmic metal enrichment)
    const k = smoothstep(0.5, 0.68, p);
    const heavy = +(k * 2.2).toFixed(1);
    const hydrogen = +(75 - k * 1.6).toFixed(1);
    const helium = +(100 - hydrogen - heavy).toFixed(1);
    composition = { energy: 0, hydrogen, helium, heavy };
  } else {
    // Zoomed into inner terrestrial accretion zone (heavy silicates, iron & water dominate rocky planets!)
    const k = smoothstep(0.72, 0.88, p);
    const heavy = Math.round(2 + k * 90);
    const hydrogen = Math.round((1 - k) * 73 + k * 6);
    const helium = Math.max(0, 100 - heavy - hydrogen);
    composition = { energy: 0, hydrogen, helium, heavy };
  }

  return {
    progress: p,
    epoch,
    epochLocalT,
    expansionFactor: 0.15 + smoothstep(0.01, 0.45, p) * 1.45,
    temperatureDisplay,
    ageKey: epoch.id,
    composition,
    wSingularity,
    wPlasma,
    wCmbShell,
    wCosmicWeb,
    wSupernova,
    wProtoDisk,
    wProtoEarth,
    wBlueEarth,
  };
}
