import { DAY_DURATION } from './catalog';

export type DayPeriod = 'morning' | 'day' | 'night';

export interface DayCycleInfo {
  period: DayPeriod;
  label: 'Manhã' | 'Dia/Tarde' | 'Noite';
  cycleElapsed: number;
  clockTime: string;
  solarMultiplier: number;
  nightFactor: number;
  morningWarmth: number;
  duskWarmth: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * 6-minute full day cycle (360s):
 * - 0s..180s (3 min): Day 06:00..18:00 (0..45s Manhã, 45..180s Dia/Tarde)
 * - 180s..360s (3 min): Night 18:00..06:00 (Noite)
 */
export function getDayCycleInfo(cycleElapsedInput: number): DayCycleInfo {
  const cycleElapsed = Number.isFinite(cycleElapsedInput)
    ? Math.max(0, Math.min(DAY_DURATION, cycleElapsedInput))
    : 0;

  // 24 simulated hours (1440 min) across 360 real seconds starting at 06:00 (360 min)
  const elapsedSimMinutes = Math.min(
    1439,
    Math.floor((cycleElapsed / DAY_DURATION) * 1440)
  );
  const clockMinutes = (6 * 60 + elapsedSimMinutes) % 1440;
  const clockHour = Math.floor(clockMinutes / 60);
  const clockMin = clockMinutes % 60;
  const clockTime = `${String(clockHour).padStart(2, '0')}:${String(clockMin).padStart(2, '0')}`;

  let period: DayPeriod;
  let label: 'Manhã' | 'Dia/Tarde' | 'Noite';

  if (cycleElapsed < 45) {
    period = 'morning';
    label = 'Manhã';
  } else if (cycleElapsed < 180) {
    period = 'day';
    label = 'Dia/Tarde';
  } else {
    period = 'night';
    label = 'Noite';
  }

  // Lighting curves:
  // Morning warmth fades in smoothly from dawn (0..45s)
  const morningWarmth = 1 - smoothstep(10, 52, cycleElapsed);

  // Dusk warmth peaks softly around the 180s sunset boundary (160s..200s)
  const duskIn = smoothstep(158, 178, cycleElapsed);
  const duskOut = 1 - smoothstep(178, 202, cycleElapsed);
  const duskWarmth = duskIn * duskOut;

  // Night factor rises smoothly at 168..194s and eases gently into pre-dawn at 344..360s
  const nightRise = smoothstep(168, 194, cycleElapsed);
  const preDawnEase = 1 - 0.55 * smoothstep(344, 360, cycleElapsed);
  const nightFactor = clamp01(nightRise * preDawnEase);

  // Solar panel generation multiplier:
  // Morning ramps 0.72 -> 1.0, full 1.0 in midday/afternoon, drops smoothly at dusk to 0 during night
  let solarMultiplier = 1;
  if (cycleElapsed < 36) {
    solarMultiplier = 0.72 + 0.28 * smoothstep(0, 36, cycleElapsed);
  } else if (cycleElapsed < 164) {
    solarMultiplier = 1;
  } else if (cycleElapsed < 190) {
    solarMultiplier = 1 - smoothstep(164, 190, cycleElapsed);
  } else if (cycleElapsed < 348) {
    solarMultiplier = 0;
  } else {
    solarMultiplier = 0.45 * smoothstep(348, 360, cycleElapsed);
  }

  return {
    period,
    label,
    cycleElapsed,
    clockTime,
    solarMultiplier: clamp01(solarMultiplier),
    nightFactor,
    morningWarmth: clamp01(morningWarmth),
    duskWarmth: clamp01(duskWarmth),
  };
}
