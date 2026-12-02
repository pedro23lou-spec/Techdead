import { DAY_DURATION, HOUSE_MAX_HP, SURVIVOR_MAX_HP } from './catalog';
import { getDayCycleInfo } from './dayCycle';
import { SavedGameState } from './types';

export const SAVE_STORAGE_KEY = 'guardiao_do_quintal_save_v7';

export interface SavedGameSummary {
  day: number;
  clockTime: string;
  periodLabel: 'Manhã' | 'Dia/Tarde' | 'Noite';
  houseHp: number;
  survivorHp: number;
  scrap: number;
  defensesCount: number;
  structuresCount: number;
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function loadRawSavedGame(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (
      !parsed ||
      parsed.version !== 7 ||
      !Number.isFinite(parsed.houseHp) ||
      parsed.houseHp <= 0 ||
      !Number.isFinite(parsed.survivorHp) ||
      parsed.survivorHp <= 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getSavedGameSummary(): SavedGameSummary | null {
  const parsed = loadRawSavedGame();
  if (!parsed) return null;

  const day = Math.max(1, Math.floor(finiteOr(parsed.day, 1)));
  const dayTimer = Math.max(1, finiteOr(parsed.dayTimer, DAY_DURATION));
  const cycleElapsed = Math.max(0, Math.min(DAY_DURATION, DAY_DURATION - dayTimer));
  const cycle = getDayCycleInfo(cycleElapsed);

  const validStructures = Array.isArray(parsed.structures)
    ? parsed.structures.filter((s) => s && (s.type === 'solar_panel' || s.type === 'scrap_launcher'))
    : [];

  return {
    day,
    clockTime: cycle.clockTime,
    periodLabel: cycle.label,
    houseHp: Math.max(1, Math.min(HOUSE_MAX_HP, Math.ceil(finiteOr(parsed.houseHp, HOUSE_MAX_HP)))),
    survivorHp: Math.max(
      1,
      Math.min(SURVIVOR_MAX_HP, Math.ceil(finiteOr(parsed.survivorHp, SURVIVOR_MAX_HP)))
    ),
    scrap: Math.max(0, Math.floor(finiteOr(parsed.scrap, 0))),
    defensesCount: validStructures.filter((s) => s.type === 'scrap_launcher').length,
    structuresCount: validStructures.length,
  };
}

export function writeSavedGame(payload: SavedGameState): boolean {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
