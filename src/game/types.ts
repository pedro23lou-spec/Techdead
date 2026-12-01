export type ZoneId = 'front' | 'backyard' | 'roof';

export type StructureType = 'solar_panel' | 'scrap_launcher';

export type WorkbenchTool = StructureType | 'dismantle' | null;

export type ZombieType = 'common';

export type AssemblyQuality = 'perfect' | 'rough';

export interface StructureDefinition {
  id: StructureType;
  name: string;
  shortDesc: string;
  scrapCost: number;
  baseHp: number;
  energyPerSecond: number;
  energyUpkeepPerSecond: number;
  fireInterval: number;
  damage: number;
  minigameDuration: number;
}

export interface ZombieDefinition {
  id: ZombieType;
  name: string;
  maxHp: number;
  speed: number;
  structureDps: number;
  houseDps: number;
  scrapMin: number;
  scrapMax: number;
}

export interface ZoneConfig {
  id: ZoneId;
  rows: number;
  cols: number;
  gridX: number;
  gridY: number;
  cellW: number;
  cellH: number;
  sideCorridorWidth: number;
  houseLineY: number;
  spawnY: number;
}

export interface StructureEntity {
  id: string;
  type: StructureType;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  quality: AssemblyQuality;
  powered: boolean;
  cooldown: number;
  recoil: number;
  energyTickAcc: number;
  hitFlash: number;
}

export interface ZombieEntity {
  id: string;
  type: ZombieType;
  col: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  walkPhase: number;
  hitFlash: number;
  attackingHouse: boolean;
  attackingStructureId: string | null;
  attackSwing: number;
}

export interface ProjectileEntity {
  id: string;
  col: number;
  x: number;
  y: number;
  vy: number;
  damage: number;
  spin: number;
}

export type ScrapLootKind = 'bolt' | 'spring' | 'gear';

export interface LootEntity {
  id: string;
  x: number;
  y: number;
  targetY: number;
  vy: number;
  amount: number;
  kind: ScrapLootKind;
  bobPhase: number;
  createdAt: number;
}

export interface ScavengeSpot {
  id: string;
  x: number;
  y: number;
  kind: 'crate' | 'bush' | 'bin';
  cooldown: number;
  maxCooldown: number;
}

export interface FloatingEffect {
  id: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'energy' | 'scrap' | 'spark' | 'dust' | 'heal';
  color: string;
  label?: string;
}

export type SurvivorTask =
  | {
      kind: 'build';
      structureType: StructureType;
      row: number;
      col: number;
      reservedScrap: number;
    }
  | {
      kind: 'repair';
      structureId: string;
      structureType: StructureType;
      row: number;
      col: number;
    }
  | {
      kind: 'attack';
      zombieId: string;
    }
  | {
      kind: 'scavenge';
      spotId: string;
      progress: number;
    };

export interface SurvivorState {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  angle: number;
  walkPhase: number;
  moving: boolean;
  working: boolean;
  meleeCooldown: number;
  meleeSwing: number;
  task: SurvivorTask | null;
}

export interface MinigameRequest {
  mode: 'build' | 'repair';
  structureType: StructureType;
  row: number;
  col: number;
  structureId?: string;
  duration: number;
}

export interface GameStats {
  day: number;
  elapsedSeconds: number;
  zombiesDefeated: number;
  structuresBuilt: number;
  perfectAssemblies: number;
  scrapCollected: number;
}

export interface SavedGameState {
  version: number;
  zone: ZoneId;
  day: number;
  dayTimer: number;
  nextSpawnTimer: number;
  waveCount: number;
  energy: number;
  scrap: number;
  houseHp: number;
  structures: StructureEntity[];
  zombies: ZombieEntity[];
  loot: LootEntity[];
  scavengeSpots: ScavengeSpot[];
  stats: GameStats;
}
