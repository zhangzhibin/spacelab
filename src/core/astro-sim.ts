// Pure TypeScript Sun-Earth-Moon astronomical simulation core (render-agnostic & locale-agnostic)

export const TROPICAL_YEAR_DAYS = 365.2422;
export const SYNODIC_MONTH_DAYS = 29.530589;
export const AXIAL_TILT_DEG = 23.4367;
export const LUNAR_INCLINATION_DEG = 5.145;

// Scaled visual orbital radii for comfortable 3D exploration (real ratios are displayed in telemetry)
export const SCENE_SUN_RADIUS = 3.2;
export const SCENE_EARTH_ORBIT_RADIUS = 18.5;
export const SCENE_EARTH_RADIUS = 1.55;
export const SCENE_MOON_ORBIT_RADIUS = 5.4;
export const SCENE_MOON_RADIUS = 0.46;

export type SeasonKey = 'spring' | 'summer' | 'autumn' | 'winter';
export type SolarTermKey = 'vernal' | 'summer' | 'autumnal' | 'winter' | 'northMid' | 'southMid' | 'equator';
export type PolarKey = 'noTilt' | 'northDay' | 'northNight' | 'twilight';

export type MoonPhaseKey =
  | 'new'
  | 'waxing-crescent'
  | 'first-quarter'
  | 'waxing-gibbous'
  | 'full'
  | 'waning-gibbous'
  | 'last-quarter'
  | 'waning-crescent';

export type EclipseKind = 'none' | 'solar-total' | 'solar-partial' | 'lunar-total' | 'lunar-partial';
export type TideKind = 'spring' | 'moderate' | 'neap';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SunEarthMoonState {
  simDays: number;
  yearDay: number;            // 0 = Vernal Equinox (~Mar 21), 91.3 = Summer Solstice, 182.6 = Autumnal Equinox, 273.9 = Winter Solstice
  calendarMonth: number;      // 1 .. 12
  calendarDay: number;        // 1 .. 31
  seasonKey: SeasonKey;
  solarTermKey: SolarTermKey;
  subsolarLatDeg: number;     // Solar declination [-23.44, +23.44] deg
  polarKey: PolarKey;

  earthAngleRad: number;      // Earth heliocentric longitude (0 at +X, counter-clockwise from +Y)
  earthSpinRad: number;       // Earth diurnal rotation angle
  earthPos: Vec3;

  lunarAgeDays: number;       // 0 .. 29.5306 days (0 = New Moon, 14.76 = Full Moon)
  moonPhaseRad: number;       // 0 = New Moon, PI/2 = First Quarter, PI = Full Moon, 3PI/2 = Last Quarter
  moonIllumination: number;   // 0 .. 1 fraction of lunar disc illuminated as seen from Earth
  moonPhaseKey: MoonPhaseKey;
  moonLongitudeRad: number;   // Geocentric ecliptic longitude of Moon
  moonNodeAngleRad: number;   // Angle relative to Lunar Ascending Node
  moonLatDeg: number;         // Real ecliptic latitude [-5.145, +5.145] deg (0 when inclination disabled)
  moonRelPos: Vec3;           // Moon position relative to Earth in 3D scene units
  moonWorldPos: Vec3;

  eclipse: EclipseKind;

  tideStrength: number;       // 0 (neap) .. 1 (spring)
  tideKind: TideKind;
  tideBulgeScale: number;     // Visual ellipsoid stretch factor
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const TAU = Math.PI * 2;

function wrap(v: number, period: number): number {
  const m = v % period;
  return m < 0 ? m + period : m;
}

function angularDist(a: number, b: number): number {
  let d = wrap(a - b, TAU);
  if (d > Math.PI) d = TAU - d;
  return d;
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Convert yearDay (0 = March 21) into approximate month/day numbers */
export function getCalendarMonthDay(yearDay: number): { month: number; day: number } {
  let doy = Math.floor(wrap(yearDay + 79, 365));
  let m = 0;
  while (m < 11 && doy >= MONTH_DAYS[m]) {
    doy -= MONTH_DAYS[m];
    m++;
  }
  return { month: m + 1, day: doy + 1 };
}

export function classifyMoonPhase(phaseRad: number): MoonPhaseKey {
  const deg = wrap(phaseRad * RAD2DEG, 360);
  if (deg < 14 || deg >= 346) return 'new';
  if (deg < 76) return 'waxing-crescent';
  if (deg < 104) return 'first-quarter';
  if (deg < 166) return 'waxing-gibbous';
  if (deg < 194) return 'full';
  if (deg < 256) return 'waning-gibbous';
  if (deg < 284) return 'last-quarter';
  return 'waning-crescent';
}

export function computeSunEarthMoonState(
  simDays: number,
  options: {
    useRealInclination?: boolean;
    axialTiltEnabled?: boolean;
    lunarNodeDeg?: number;
  } = {},
): SunEarthMoonState {
  const useRealInclination = options.useRealInclination ?? true;
  const axialTiltEnabled = options.axialTiltEnabled ?? true;
  const nodeRad = (options.lunarNodeDeg ?? 0) * DEG2RAD;

  const yearDay = wrap(simDays, TROPICAL_YEAR_DAYS);
  const { month: calendarMonth, day: calendarDay } = getCalendarMonthDay(yearDay);
  const earthAngleRad = (yearDay / TROPICAL_YEAR_DAYS) * TAU;
  const earthSpinRad = wrap(simDays, 1) * TAU;

  // Earth counter-clockwise in XZ plane (viewed from +Y ecliptic north)
  const earthPos: Vec3 = {
    x: SCENE_EARTH_ORBIT_RADIUS * Math.cos(earthAngleRad),
    y: 0,
    z: -SCENE_EARTH_ORBIT_RADIUS * Math.sin(earthAngleRad),
  };

  // Subsolar latitude (solar declination): North pole tilts toward +Z (+X rotation by +23.44 deg)
  const tiltRad = (axialTiltEnabled ? AXIAL_TILT_DEG : 0) * DEG2RAD;
  const subsolarLatDeg = Math.asin(Math.sin(tiltRad) * Math.sin(earthAngleRad)) * RAD2DEG;

  let seasonKey: SeasonKey = 'spring';
  if (yearDay >= 91.31 && yearDay < 182.62) seasonKey = 'summer';
  else if (yearDay >= 182.62 && yearDay < 273.93) seasonKey = 'autumn';
  else if (yearDay >= 273.93) seasonKey = 'winter';

  let solarTermKey: SolarTermKey = 'equator';
  if (Math.abs(yearDay) < 7 || Math.abs(yearDay - TROPICAL_YEAR_DAYS) < 7) solarTermKey = 'vernal';
  else if (Math.abs(yearDay - 91.31) < 7) solarTermKey = 'summer';
  else if (Math.abs(yearDay - 182.62) < 7) solarTermKey = 'autumnal';
  else if (Math.abs(yearDay - 273.93) < 7) solarTermKey = 'winter';
  else if (subsolarLatDeg > 10) solarTermKey = 'northMid';
  else if (subsolarLatDeg < -10) solarTermKey = 'southMid';

  const polarKey: PolarKey = !axialTiltEnabled
    ? 'noTilt'
    : subsolarLatDeg > 2
      ? 'northDay'
      : subsolarLatDeg < -2
        ? 'northNight'
        : 'twilight';

  // Moon synodic phase (0 = New Moon at simDays = 0, aligned with Vernal Equinox node)
  const lunarAgeDays = wrap(simDays, SYNODIC_MONTH_DAYS);
  const moonPhaseRad = (lunarAgeDays / SYNODIC_MONTH_DAYS) * TAU;
  const moonIllumination = (1 - Math.cos(moonPhaseRad)) * 0.5;
  const moonPhaseKey = classifyMoonPhase(moonPhaseRad);

  // Geocentric ecliptic longitude of Moon
  const moonLongitudeRad = wrap(earthAngleRad + Math.PI + moonPhaseRad, TAU);
  const moonNodeAngleRad = wrap(moonLongitudeRad - nodeRad, TAU);

  const realIncRad = useRealInclination ? LUNAR_INCLINATION_DEG * DEG2RAD : 0;
  const visualIncRad = useRealInclination ? 13.5 * DEG2RAD : 0;

  const moonLatDeg = Math.asin(Math.sin(realIncRad) * Math.sin(moonNodeAngleRad)) * RAD2DEG;

  const cosVis = Math.cos(visualIncRad);
  const sinVis = Math.sin(visualIncRad);
  const sinN = Math.sin(moonNodeAngleRad);
  const cosN = Math.cos(moonNodeAngleRad);

  const localX = SCENE_MOON_ORBIT_RADIUS * cosN;
  const localY = SCENE_MOON_ORBIT_RADIUS * sinN * sinVis;
  const localZ = -SCENE_MOON_ORBIT_RADIUS * sinN * cosVis;

  const cosO = Math.cos(nodeRad);
  const sinO = Math.sin(nodeRad);
  const moonRelPos: Vec3 = {
    x: localX * cosO + localZ * sinO,
    y: localY,
    z: -localX * sinO + localZ * cosO,
  };
  const moonWorldPos: Vec3 = {
    x: earthPos.x + moonRelPos.x,
    y: earthPos.y + moonRelPos.y,
    z: earthPos.z + moonRelPos.z,
  };

  // Eclipse detection based on real syzygy angular separation + real ecliptic latitude
  const distNew = angularDist(moonPhaseRad, 0) * RAD2DEG;
  const distFull = angularDist(moonPhaseRad, Math.PI) * RAD2DEG;
  const absLat = Math.abs(moonLatDeg);

  let eclipse: EclipseKind = 'none';
  if (distNew < 7.5 && absLat < 1.55) {
    eclipse = distNew < 3.2 && absLat < 0.85 ? 'solar-total' : 'solar-partial';
  } else if (distFull < 8.5 && absLat < 1.75) {
    eclipse = distFull < 3.8 && absLat < 0.95 ? 'lunar-total' : 'lunar-partial';
  }

  // Tidal forcing
  const tideStrength = Math.abs(Math.cos(moonPhaseRad));
  let tideKind: TideKind = 'moderate';
  if (tideStrength >= 0.86) tideKind = 'spring';
  else if (tideStrength <= 0.35) tideKind = 'neap';
  const tideBulgeScale = 1.07 + tideStrength * 0.14;

  return {
    simDays,
    yearDay,
    calendarMonth,
    calendarDay,
    seasonKey,
    solarTermKey,
    subsolarLatDeg,
    polarKey,
    earthAngleRad,
    earthSpinRad,
    earthPos,
    lunarAgeDays,
    moonPhaseRad,
    moonIllumination,
    moonPhaseKey,
    moonLongitudeRad,
    moonNodeAngleRad,
    moonLatDeg,
    moonRelPos,
    moonWorldPos,
    eclipse,
    tideStrength,
    tideKind,
    tideBulgeScale,
  };
}

export interface AstroPreset {
  id: string;
  simDays: number;
  cameraMode?: 'overview' | 'earth' | 'north' | 'side';
  showTides?: boolean;
  useRealInclination?: boolean;
}

export const ASTRO_PRESETS: AstroPreset[] = [
  { id: 'solar-eclipse', simDays: 0.0, cameraMode: 'earth', useRealInclination: true },
  { id: 'lunar-eclipse', simDays: SYNODIC_MONTH_DAYS * 6.5, cameraMode: 'earth', useRealInclination: true },
  { id: 'summer-solstice', simDays: 91.31, cameraMode: 'earth', useRealInclination: true },
  { id: 'winter-solstice', simDays: 273.93, cameraMode: 'earth', useRealInclination: true },
  { id: 'spring-tide', simDays: SYNODIC_MONTH_DAYS * 3.5, cameraMode: 'earth', showTides: true, useRealInclination: true },
  { id: 'neap-tide', simDays: SYNODIC_MONTH_DAYS * 3.25, cameraMode: 'earth', showTides: true, useRealInclination: true },
];
