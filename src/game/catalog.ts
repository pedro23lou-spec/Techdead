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
export const MAX_ENERGY = 200;
export const DAY_DURATION = 75;
export const HOUSE_MAX_HP = 100;
export const HOUSE_PASSIVE_REGEN = 0.2; // recuperação muito lenta quando fora de ataque

export const SURVIVOR_MELEE_RANGE = 54;
export const SURVIVOR_MELEE_DAMAGE = 35;
export const SURVIVOR_MELEE_COOLDOWN = 0.62;
export const SCAVENGE_DURATION = 1.4;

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
    shortDesc: 'Gera +5 ⚡/s',
    scrapCost: 20,
    baseHp: 90,
    energyPerSecond: 5,
    energyUpkeepPerSecond: 0,
    fireInterval: 0,
    damage: 0,
    minigameDuration: 3.2,
  },
  scrap_launcher: {
    id: 'scrap_launcher',
    name: 'Atirador de Bolas',
    shortDesc: 'Consome 3,5 ⚡/s',
    scrapCost: 25,
    baseHp: 105,
    energyPerSecond: 0,
    energyUpkeepPerSecond: 3.5,
    fireInterval: 1.35,
    damage: 16,
    minigameDuration: 4.2,
  },
};

export const WORKBENCH_ITEMS: StructureType[] = ['solar_panel', 'scrap_launcher'];

export const ZOMBIE_CATALOG: Record<ZombieType, ZombieDefinition> = {
  common: {
    id: 'common',
    name: 'Zumbi',
    maxHp: 105,
    speed: 24,
    structureDps: 15,
    houseDps: 7,
    scrapMin: 20,
    scrapMax: 26,
  },
};

export function createInitialScavengeSpots(): ScavengeSpot[] {
  return [
    {
      id: 'spot_left_crate',
      x: 42,
      y: 230,
      kind: 'crate',
      cooldown: 0,
      maxCooldown: 28,
    },
    {
      id: 'spot_left_bush',
      x: 42,
      y: 590,
      kind: 'bush',
      cooldown: 0,
      maxCooldown: 30,
    },
    {
      id: 'spot_right_bin',
      x: 778,
      y: 390,
      kind: 'bin',
      cooldown: 0,
      maxCooldown: 28,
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
