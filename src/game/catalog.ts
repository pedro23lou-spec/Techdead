import {
  ScavengeSpot,
  StructureDefinition,
  StructureType,
  ZombieDefinition,
  ZombieType,
  ZoneConfig,
  ZoneId,
} from './types';

export const CANVAS_WIDTH = 820;
export const CANVAS_HEIGHT = 920;

export const INITIAL_SCRAP = 0;
export const INITIAL_ENERGY = 0;
export const MAX_ENERGY = 160;
export const DAY_DURATION = 360; // 3 min de dia + 3 min de noite (6 min por dia)
export const HOUSE_MAX_HP = 100;
export const HOUSE_PASSIVE_REGEN = 0.14; // recuperação muito lenta quando fora de ataque

export const SURVIVOR_MAX_HP = 100;
export const SURVIVOR_RETREAT_THRESHOLD = 28;
export const SURVIVOR_RETREAT_SECONDS = 60;
export const SURVIVOR_MELEE_RANGE = 56;
export const SURVIVOR_MELEE_DAMAGE = 19;
export const SURVIVOR_MELEE_COOLDOWN = 0.72;
export const SURVIVOR_MELEE_KNOCKBACK = 155;

export const SCAVENGE_DURATION = 1.5;
export const SCAVENGE_SCRAP_MIN = 5;
export const SCAVENGE_SCRAP_MAX = 8;
export const SCAVENGE_AMBUSH_UNLOCK_SECONDS = 65;

export const FRONT_YARD_CONFIG: ZoneConfig = {
  id: 'front',
  rows: 6,
  cols: 6,
  gridX: 80,
  gridY: 118,
  cellW: 110,
  cellH: 104,
  sideCorridorWidth: 58,
  houseLineY: 786,
  spawnY: -26,
};

// Estrutura preparada para futuras expansões (Frente, Fundos, Casa/Telhado)
export const ZONE_REGISTRY: Record<ZoneId, ZoneConfig> = {
  front: FRONT_YARD_CONFIG,
  backyard: { ...FRONT_YARD_CONFIG, id: 'backyard' },
  roof: { ...FRONT_YARD_CONFIG, id: 'roof' },
};

export const STRUCTURE_CATALOG: Record<StructureType, StructureDefinition> = {
  solar_panel: {
    id: 'solar_panel',
    name: 'Painel Solar',
    shortDesc: 'Gera +4 ⚡/s',
    scrapCost: 16,
    baseHp: 85,
    energyPerSecond: 4,
    energyUpkeepPerSecond: 0,
    fireInterval: 0,
    damage: 0,
    minigameDuration: 3.2,
  },
  scrap_launcher: {
    id: 'scrap_launcher',
    name: 'Atirador de Bolas',
    shortDesc: 'Consome 3,5 ⚡/s',
    scrapCost: 24,
    baseHp: 100,
    energyPerSecond: 0,
    energyUpkeepPerSecond: 3.5,
    fireInterval: 1.25,
    damage: 19,
    minigameDuration: 4.2,
    targeting: {
      pattern: 'cone-frontal-curto',
      maxTilesForward: 3,
      halfAngleRad: (50 * Math.PI) / 180,
      canRotate: true,
    },
  },
};

export const WORKBENCH_ITEMS: StructureType[] = ['solar_panel', 'scrap_launcher'];

export const ZOMBIE_CATALOG: Record<ZombieType, ZombieDefinition> = {
  common: {
    id: 'common',
    name: 'Zumbi',
    maxHp: 95,
    speed: 24,
    structureDps: 15,
    houseDps: 7.5,
    counterDamage: 14,
    scrapMin: 12,
    scrapMax: 15,
    knockbackScale: 1,
    staggerScale: 1,
    meleeDamageFactor: 1,
    hitRadius: 25,
  },
  brute: {
    id: 'brute',
    name: 'Zumbi Brutal',
    maxHp: 220,
    speed: 19,
    structureDps: 22,
    houseDps: 11,
    counterDamage: 20,
    scrapMin: 22,
    scrapMax: 28,
    knockbackScale: 0.42,
    staggerScale: 0.5,
    meleeDamageFactor: 0.78,
    hitRadius: 31,
  },
};

export function createInitialScavengeSpots(): ScavengeSpot[] {
  return [
    {
      id: 'spot_left_crate',
      x: 40,
      y: 230,
      side: 'left',
      kind: 'crate',
      cooldown: 0,
      maxCooldown: 52,
    },
    {
      id: 'spot_left_bush',
      x: 40,
      y: 590,
      side: 'left',
      kind: 'bush',
      cooldown: 0,
      maxCooldown: 56,
    },
    {
      id: 'spot_right_bin',
      x: 780,
      y: 390,
      side: 'right',
      kind: 'bin',
      cooldown: 0,
      maxCooldown: 52,
    },
  ];
}

export function getCellCenter(zone: ZoneConfig, row: number, col: number): { x: number; y: number } {
  return {
    x: zone.gridX + col * zone.cellW + zone.cellW / 2,
    y: zone.gridY + row * zone.cellH + zone.cellH / 2,
  };
}

export function getCellFromPoint(
  zone: ZoneConfig,
  px: number,
  py: number
): { row: number; col: number } | null {
  const col = Math.floor((px - zone.gridX) / zone.cellW);
  const row = Math.floor((py - zone.gridY) / zone.cellH);
  if (row < 0 || row >= zone.rows || col < 0 || col >= zone.cols) {
    return null;
  }
  return { row, col };
}
