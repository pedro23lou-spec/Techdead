export type ZoneId = 'front' | 'backyard' | 'roof';

export type StructureType = 'solar_panel' | 'scrap_launcher';

export type WorkbenchTool = StructureType | 'dismantle' | null;

export type ZombieType = 'common' | 'brute';

export type AssemblyQuality = 'perfect' | 'rough';

export type DeathCause = 'house_breached' | 'survivor_killed';

export type WeaponTargetingPattern =
  | 'cone-frontal-curto'
  | 'linha-reta-longa'
  | 'disparo-lateral';

export interface WeaponTargetingConfig {
  pattern: WeaponTargetingPattern;
  maxTilesForward: number;
  maxLateralTiles?: number;
  halfAngleRad: number;
  canRotate: boolean;
}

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
  targeting?: WeaponTargetingConfig;
}

export interface ZombieDefinition {
  id: ZombieType;
  name: string;
  maxHp: number;
  speed: number;
  structureDps: number;
  houseDps: number;
  counterDamage: number;
  scrapMin: number;
  scrapMax: number;
  knockbackScale: number;
  staggerScale: number;
  meleeDamageFactor: number;
  hitRadius: number;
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
  aimAngle: number;
  cooldown: number;
  recoil: number;
  energyTickAcc: number;
  hitFlash: number;
}

export interface ZombieEntity {
  id: string;
  type: ZombieType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  walkPhase: number;
  steerPhase: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  staggerTimer: number;
  facingAngle: number;
  retaliateTimer: number;
  attackCooldown: number;
  attackingHouse: boolean;
  attackingStructureId: string | null;
  attackSwing: number;
}

export interface ProjectileEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  distanceTraveled: number;
  maxRange: number;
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
  side: 'left' | 'right';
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
  kind: 'energy' | 'scrap' | 'spark' | 'dust' | 'heal' | 'alert';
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
    }
  | {
      kind: 'move';
      x: number;
      y: number;
    };

export interface SurvivorState {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  retreatTimer: number;
  hurtFlash: number;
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
  deathCause?: DeathCause;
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
  survivorHp: number;
  survivorRetreatTimer: number;
  structures: StructureEntity[];
  zombies: ZombieEntity[];
  loot: LootEntity[];
  scavengeSpots: ScavengeSpot[];
  stats: GameStats;
  hordeTriggeredThisDay?: boolean;
}
