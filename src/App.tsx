import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AssemblyMinigameModal } from './components/AssemblyMinigameModal';
import { GameOverModal } from './components/GameOverModal';
import { PauseMenuModal } from './components/PauseMenuModal';
import { StartMenuScreen } from './components/StartMenuScreen';
import { TopHud } from './components/TopHud';
import { Workbench } from './components/Workbench';
import { gameAudio } from './game/audio';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DAY_DURATION,
  FRONT_YARD_CONFIG,
  HOUSE_MAX_HP,
  HOUSE_PASSIVE_REGEN,
  INITIAL_ENERGY,
  INITIAL_SCRAP,
  MAX_ENERGY,
  SCAVENGE_AMBUSH_UNLOCK_SECONDS,
  SCAVENGE_DURATION,
  SCAVENGE_SCRAP_MAX,
  SCAVENGE_SCRAP_MIN,
  STRUCTURE_CATALOG,
  SURVIVOR_MAX_HP,
  SURVIVOR_MELEE_COOLDOWN,
  SURVIVOR_MELEE_DAMAGE,
  SURVIVOR_MELEE_KNOCKBACK,
  SURVIVOR_MELEE_RANGE,
  SURVIVOR_RETREAT_SECONDS,
  SURVIVOR_RETREAT_THRESHOLD,
  ZOMBIE_CATALOG,
  createInitialScavengeSpots,
  getCellCenter,
  getCellFromPoint,
} from './game/catalog';
import { getDayCycleInfo } from './game/dayCycle';
import { renderGameScene } from './game/renderer';
import {
  SavedGameSummary,
  clearSavedGame,
  getSavedGameSummary,
  loadRawSavedGame,
  writeSavedGame,
} from './game/save';
import { acquireWeaponTarget, clampAimAngle } from './game/targeting';
import {
  AssemblyQuality,
  DeathCause,
  FloatingEffect,
  GameStats,
  LootEntity,
  MinigameRequest,
  ProjectileEntity,
  SavedGameState,
  ScavengeSpot,
  ScrapLootKind,
  StructureEntity,
  SurvivorState,
  WorkbenchTool,
  ZombieEntity,
  ZombieType,
} from './game/types';

const SCRAP_LOOT_KINDS: ScrapLootKind[] = ['bolt', 'spring', 'gear'];
const HORDE_TRIGGER_DEFENSES = 4;
const HORDE_WARNING_DURATION = 2.6;
const HORDE_COOLDOWN_SECONDS = 25;

interface MutableWorld {
  time: number;
  day: number;
  dayTimer: number;
  nextSpawnTimer: number;
  waveCount: number;
  hordeTriggeredThisDay: boolean;
  hordeWarningTimer: number;
  hordeSpawnRemaining: number;
  hordeSpawnDelay: number;
  hordeCooldown: number;
  prevDefenseCount: number;
  energy: number;
  scrap: number;
  houseHp: number;
  houseAttackFlash: number;
  houseHitSoundCooldown: number;
  houseUnderAttack: boolean;
  structures: StructureEntity[];
  zombies: ZombieEntity[];
  projectiles: ProjectileEntity[];
  loot: LootEntity[];
  scavengeSpots: ScavengeSpot[];
  effects: FloatingEffect[];
  survivor: SurvivorState;
  stats: GameStats;
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function createFreshWorld(): MutableWorld {
  return {
    time: 0,
    day: 1,
    dayTimer: DAY_DURATION,
    nextSpawnTimer: 2.0,
    waveCount: 0,
    hordeTriggeredThisDay: false,
    hordeWarningTimer: 0,
    hordeSpawnRemaining: 0,
    hordeSpawnDelay: 0,
    hordeCooldown: 0,
    prevDefenseCount: 0,
    energy: INITIAL_ENERGY,
    scrap: INITIAL_SCRAP,
    houseHp: HOUSE_MAX_HP,
    houseAttackFlash: 0,
    houseHitSoundCooldown: 0,
    houseUnderAttack: false,
    structures: [],
    zombies: [],
    projectiles: [],
    loot: [],
    scavengeSpots: createInitialScavengeSpots(),
    effects: [],
    survivor: {
      x: CANVAS_WIDTH / 2,
      y: 766,
      homeX: CANVAS_WIDTH / 2,
      homeY: 766,
      hp: SURVIVOR_MAX_HP,
      maxHp: SURVIVOR_MAX_HP,
      retreatTimer: 0,
      hurtFlash: 0,
      angle: -Math.PI / 2,
      walkPhase: 0,
      moving: false,
      working: false,
      meleeCooldown: 0,
      meleeSwing: 0,
      task: null,
    },
    stats: {
      day: 1,
      elapsedSeconds: 0,
      zombiesDefeated: 0,
      structuresBuilt: 0,
      perfectAssemblies: 0,
      scrapCollected: 0,
    },
  };
}

function loadSavedWorld(): MutableWorld | null {
  try {
    const parsed = loadRawSavedGame();
    if (!parsed) return null;

    const fresh = createFreshWorld();
    fresh.survivor.hp = Math.max(1, Math.min(SURVIVOR_MAX_HP, finiteOr(parsed.survivorHp, SURVIVOR_MAX_HP)));
    fresh.survivor.retreatTimer = Math.max(0, finiteOr(parsed.survivorRetreatTimer, 0));

    const loadedDayTimer = Math.max(1, finiteOr(parsed.dayTimer, DAY_DURATION));
    const loadedCycleElapsed = Math.max(0, DAY_DURATION - loadedDayTimer);
    const loadedStructures: StructureEntity[] = Array.isArray(parsed.structures)
      ? parsed.structures
          .filter((s) => s && (s.type === 'solar_panel' || s.type === 'scrap_launcher'))
          .map((s) => ({
            ...s,
            hp: Math.max(1, finiteOr(s.hp, 85)),
            maxHp: Math.max(1, finiteOr(s.maxHp, 85)),
            aimAngle: finiteOr(s.aimAngle, -Math.PI / 2),
            cooldown: Math.max(0, finiteOr(s.cooldown, 0.3)),
            recoil: Math.max(0, finiteOr(s.recoil, 0)),
            energyTickAcc: Math.max(0, finiteOr(s.energyTickAcc, 0)),
            hitFlash: Math.max(0, finiteOr(s.hitFlash, 0)),
          }))
      : [];
    const loadedDefenses = loadedStructures.filter((s) => s.type === 'scrap_launcher').length;

    return {
      ...fresh,
      day: Math.max(1, Math.floor(finiteOr(parsed.day, 1))),
      dayTimer: loadedDayTimer,
      nextSpawnTimer: Math.max(0.5, finiteOr(parsed.nextSpawnTimer, 2.0)),
      waveCount: Math.max(0, Math.floor(finiteOr(parsed.waveCount, 0))),
      hordeTriggeredThisDay:
        typeof parsed.hordeTriggeredThisDay === 'boolean'
          ? parsed.hordeTriggeredThisDay
          : loadedCycleElapsed >= DAY_DURATION / 2 || loadedDefenses >= HORDE_TRIGGER_DEFENSES,
      prevDefenseCount: loadedDefenses,
      energy: Math.max(0, Math.min(MAX_ENERGY, finiteOr(parsed.energy, INITIAL_ENERGY))),
      scrap: Math.max(0, Math.floor(finiteOr(parsed.scrap, INITIAL_SCRAP))),
      houseHp: Math.max(1, Math.min(HOUSE_MAX_HP, finiteOr(parsed.houseHp, HOUSE_MAX_HP))),
      structures: loadedStructures,
      zombies: Array.isArray(parsed.zombies)
        ? parsed.zombies
            .filter((z) => z && Number.isFinite(z.x) && Number.isFinite(z.y))
            .map((z) => {
              const zType: ZombieType = z.type === 'brute' ? 'brute' : 'common';
              const zDef = ZOMBIE_CATALOG[zType];
              return {
                ...z,
                type: zType,
                hp: Math.max(1, finiteOr(z.hp, zDef.maxHp)),
                maxHp: Math.max(1, finiteOr(z.maxHp, zDef.maxHp)),
                speed: Math.max(8, finiteOr(z.speed, zDef.speed)),
                walkPhase: finiteOr(z.walkPhase, 0),
                steerPhase: finiteOr(z.steerPhase, 0),
                facingAngle: finiteOr(z.facingAngle, Math.PI / 2),
                hitFlash: Math.max(0, finiteOr(z.hitFlash, 0)),
                knockVx: finiteOr(z.knockVx, 0),
                knockVy: finiteOr(z.knockVy, 0),
                staggerTimer: Math.max(0, finiteOr(z.staggerTimer, 0)),
                retaliateTimer: Math.max(0, finiteOr(z.retaliateTimer, 0)),
                attackCooldown: Math.max(0, finiteOr(z.attackCooldown, 0.35)),
                attackSwing: Math.max(0, finiteOr(z.attackSwing, 0)),
              };
            })
        : [],
      loot: Array.isArray(parsed.loot) ? parsed.loot : [],
      scavengeSpots: Array.isArray(parsed.scavengeSpots)
        ? parsed.scavengeSpots
        : createInitialScavengeSpots(),
      stats: parsed.stats ?? fresh.stats,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<MutableWorld>(null as unknown as MutableWorld);
  if (!worldRef.current) {
    worldRef.current = loadSavedWorld() ?? createFreshWorld();
  }

  const [screenMode, setScreenMode] = useState<'menu' | 'playing'>('menu');
  const screenModeRef = useRef<'menu' | 'playing'>('menu');
  screenModeRef.current = screenMode;

  const [pauseMenuOpen, setPauseMenuOpen] = useState(false);
  const pauseMenuOpenRef = useRef(false);
  pauseMenuOpenRef.current = pauseMenuOpen;

  const [savedSummary, setSavedSummary] = useState<SavedGameSummary | null>(() =>
    getSavedGameSummary()
  );

  const [canvasCssSize, setCanvasCssSize] = useState<{ w: number; h: number }>({
    w: 580,
    h: 650,
  });

  const [selectedTool, setSelectedTool] = useState<WorkbenchTool>(null);
  const selectedToolRef = useRef<WorkbenchTool>(null);
  selectedToolRef.current = selectedTool;

  const [activeMinigame, setActiveMinigame] = useState<MinigameRequest | null>(null);
  const activeMinigameRef = useRef<MinigameRequest | null>(null);
  activeMinigameRef.current = activeMinigame;

  const [gameOverStats, setGameOverStats] = useState<GameStats | null>(null);
  const [muted, setMuted] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const lastErrorAtRef = useRef<number>(0);
  const errorDismissTimerRef = useRef<number | null>(null);

  const reportRuntimeError = useCallback((message: string) => {
    const now = Date.now();
    if (now - lastErrorAtRef.current < 3500) return;
    lastErrorAtRef.current = now;
    setRuntimeError(message);
    if (errorDismissTimerRef.current !== null) {
      window.clearTimeout(errorDismissTimerRef.current);
    }
    errorDismissTimerRef.current = window.setTimeout(() => {
      errorDismissTimerRef.current = null;
      setRuntimeError(null);
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (errorDismissTimerRef.current !== null) {
        window.clearTimeout(errorDismissTimerRef.current);
      }
    };
  }, []);

  const hoverRef = useRef<{
    cell: { row: number; col: number } | null;
    lootId: string | null;
    structureId: string | null;
    zombieId: string | null;
    spotId: string | null;
  }>({ cell: null, lootId: null, structureId: null, zombieId: null, spotId: null });

  const [cursorStyle, setCursorStyle] = useState<'default' | 'pointer' | 'crosshair'>('default');

  const [hudState, setHudState] = useState(() => {
    const w = worldRef.current;
    return {
      energy: w.energy,
      energyGen: 0,
      energyUpkeep: 0,
      hasUnpowered: false,
      scrap: w.scrap,
      houseHp: w.houseHp,
      houseUnderAttack: false,
      survivorHp: w.survivor.hp,
      survivorRetreatTimer: w.survivor.retreatTimer,
      day: w.day,
      cycleElapsed: Math.max(0, DAY_DURATION - w.dayTimer),
      elapsedSeconds: w.stats.elapsedSeconds,
      buildBusy: false,
    };
  });

  useEffect(() => {
    if (screenMode !== 'playing') return;
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const pad = window.innerWidth < 640 ? 12 : 20;
      const availW = Math.max(200, el.clientWidth - pad);
      const availH = Math.max(200, el.clientHeight - pad);
      const ratio = CANVAS_WIDTH / CANVAS_HEIGHT;

      let w = availW;
      let h = w / ratio;
      if (h > availH) {
        h = availH;
        w = h * ratio;
      }
      setCanvasCssSize({ w: Math.floor(w), h: Math.floor(h) });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [screenMode]);

  const syncHudFromWorld = useCallback(() => {
    const w = worldRef.current;
    const cycleElapsed = Math.max(0, Math.min(DAY_DURATION, DAY_DURATION - w.dayTimer));
    const cycle = getDayCycleInfo(cycleElapsed);
    let rawEnergyGen = 0;
    let energyUpkeep = 0;
    let hasUnpowered = false;

    for (const s of w.structures) {
      const def = STRUCTURE_CATALOG[s.type];
      rawEnergyGen += def.energyPerSecond;
      energyUpkeep += def.energyUpkeepPerSecond;
      if (def.energyUpkeepPerSecond > 0 && !s.powered) {
        hasUnpowered = true;
      }
    }

    const energyGen = Math.round(rawEnergyGen * cycle.solarMultiplier * 10) / 10;

    const isBuildBusy =
      w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair';

    setHudState({
      energy: w.energy,
      energyGen,
      energyUpkeep,
      hasUnpowered,
      scrap: w.scrap,
      houseHp: w.houseHp,
      houseUnderAttack: w.houseUnderAttack,
      survivorHp: w.survivor.hp,
      survivorRetreatTimer: w.survivor.retreatTimer,
      day: w.day,
      cycleElapsed,
      elapsedSeconds: w.stats.elapsedSeconds,
      buildBusy: isBuildBusy,
    });
  }, []);

  const triggerPermadeath = useCallback(
    (cause: DeathCause) => {
      const w = worldRef.current;
      clearSavedGame();
      setSavedSummary(null);
      gameAudio.playGameOver();
      setSelectedTool(null);
      setPauseMenuOpen(false);
      activeMinigameRef.current = null;
      setActiveMinigame(null);
      setGameOverStats({ ...w.stats, deathCause: cause });
      syncHudFromWorld();
    },
    [syncHudFromWorld]
  );

  const spawnSingleZombieAt = useCallback(
    (x: number, y: number, zombieType: ZombieType = 'common') => {
      const w = worldRef.current;
      const def = ZOMBIE_CATALOG[zombieType];
      const speedBonus = Math.min(6, (w.day - 1) * 1.2);
      w.zombies.push({
        id: makeId('zmb'),
        type: zombieType,
        x,
        y,
        hp: def.maxHp,
        maxHp: def.maxHp,
        speed: def.speed + speedBonus + (Math.random() * 3.0 - 1.5),
        walkPhase: Math.random() * Math.PI * 2,
        steerPhase: Math.random() * Math.PI * 2,
        facingAngle: Math.PI / 2,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        staggerTimer: 0,
        retaliateTimer: 0,
        attackCooldown: 0.35,
        attackingHouse: false,
        attackingStructureId: null,
        attackSwing: 0,
      });
    },
    []
  );

  // Fair 1-zombie opener escalating gradually to 2-3 zombies; brutes unlock only after 1st defense
  const spawnZombieWave = useCallback(() => {
    const w = worldRef.current;
    w.waveCount += 1;

    const unlockedDouble = w.stats.zombiesDefeated >= 3 || w.stats.elapsedSeconds >= 52;
    const unlockedTriple = w.day >= 2 || w.stats.elapsedSeconds >= 135;

    let count = 1;
    if (unlockedTriple && (w.day >= 3 || Math.random() < 0.45)) {
      count = 3;
    } else if (unlockedDouble) {
      count = 2;
    }

    const hasDefensePlaced = w.structures.some((s) => s.type === 'scrap_launcher');
    const bruteChance = hasDefensePlaced
      ? Math.min(0.42, 0.18 + (w.day - 1) * 0.08 + Math.min(0.14, w.waveCount * 0.015))
      : 0;
    const maxBrutesInWave = w.day >= 2 ? 2 : 1;
    let brutesSpawned = 0;

    const minX = FRONT_YARD_CONFIG.gridX + 28;
    const maxX = FRONT_YARD_CONFIG.gridX + FRONT_YARD_CONFIG.cols * FRONT_YARD_CONFIG.cellW - 28;

    for (let i = 0; i < count; i++) {
      const spawnX = minX + Math.random() * (maxX - minX);
      let zType: ZombieType = 'common';
      if (hasDefensePlaced && brutesSpawned < maxBrutesInWave && Math.random() < bruteChance) {
        zType = 'brute';
        brutesSpawned += 1;
      }
      spawnSingleZombieAt(spawnX, FRONT_YARD_CONFIG.spawnY - i * 32, zType);
    }

    w.nextSpawnTimer = Math.max(
      8.5,
      14.5 - (w.day - 1) * 0.9 - Math.min(2.6, w.waveCount * 0.2)
    );
  }, [spawnSingleZombieAt]);

  const persistWorldToStorage = useCallback((showFeedback: boolean) => {
    const w = worldRef.current;
    if (w.houseHp <= 0 || w.survivor.hp <= 0) return;

    let saveScrap = w.scrap;
    if (w.survivor.task?.kind === 'build') {
      saveScrap += w.survivor.task.reservedScrap;
    }

    const payload: SavedGameState = {
      version: 7,
      zone: 'front',
      day: w.day,
      dayTimer: w.dayTimer,
      nextSpawnTimer: w.nextSpawnTimer,
      waveCount: w.waveCount,
      energy: w.energy,
      scrap: saveScrap,
      houseHp: w.houseHp,
      survivorHp: w.survivor.hp,
      survivorRetreatTimer: w.survivor.retreatTimer,
      structures: w.structures,
      zombies: w.zombies,
      loot: w.loot,
      scavengeSpots: w.scavengeSpots,
      stats: w.stats,
      hordeTriggeredThisDay: w.hordeTriggeredThisDay,
    };

    if (writeSavedGame(payload) && showFeedback) {
      gameAudio.playSelect();
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1600);
    }
  }, []);

  const handleSave = useCallback(() => {
    persistWorldToStorage(true);
  }, [persistWorldToStorage]);

  const handleReset = useCallback(() => {
    clearSavedGame();
    worldRef.current = createFreshWorld();
    setSelectedTool(null);
    activeMinigameRef.current = null;
    setActiveMinigame(null);
    setGameOverStats(null);
    setPauseMenuOpen(false);
    setRuntimeError(null);
    setSavedSummary(null);
    gameAudio.playSelect();
    syncHudFromWorld();
    setScreenMode('playing');
  }, [syncHudFromWorld]);

  const handleContinueFromMenu = useCallback(() => {
    const loaded = loadSavedWorld();
    worldRef.current = loaded ?? createFreshWorld();
    setSelectedTool(null);
    activeMinigameRef.current = null;
    setActiveMinigame(null);
    setGameOverStats(null);
    setPauseMenuOpen(false);
    setRuntimeError(null);
    gameAudio.playSelect();
    syncHudFromWorld();
    setScreenMode('playing');
  }, [syncHudFromWorld]);

  const handleNewGameFromMenu = useCallback(() => {
    clearSavedGame();
    worldRef.current = createFreshWorld();
    setSelectedTool(null);
    activeMinigameRef.current = null;
    setActiveMinigame(null);
    setGameOverStats(null);
    setPauseMenuOpen(false);
    setRuntimeError(null);
    setSavedSummary(null);
    gameAudio.playSelect();
    syncHudFromWorld();
    setScreenMode('playing');
    persistWorldToStorage(false);
  }, [persistWorldToStorage, syncHudFromWorld]);

  const handleOpenPauseMenu = useCallback(() => {
    if (gameOverStats || activeMinigameRef.current) return;
    persistWorldToStorage(false);
    setJustSaved(false);
    gameAudio.playSelect();
    setPauseMenuOpen(true);
  }, [gameOverStats, persistWorldToStorage]);

  const handleReturnToMainMenu = useCallback(() => {
    const w = worldRef.current;
    if (w.houseHp > 0 && w.survivor.hp > 0) {
      persistWorldToStorage(false);
      setSavedSummary(getSavedGameSummary());
    } else {
      setSavedSummary(getSavedGameSummary());
    }
    setPauseMenuOpen(false);
    setGameOverStats(null);
    setSelectedTool(null);
    activeMinigameRef.current = null;
    setActiveMinigame(null);
    gameAudio.playSelect();
    setScreenMode('menu');
  }, [persistWorldToStorage]);

  const handleToggleMute = useCallback(() => {
    const nowMuted = gameAudio.toggleMute();
    setMuted(nowMuted);
  }, []);

  // Auto-save when tab becomes hidden or page closes while playing
  useEffect(() => {
    const saveOnLeave = () => {
      if (screenModeRef.current === 'playing') {
        persistWorldToStorage(false);
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveOnLeave();
      }
    };
    window.addEventListener('beforeunload', saveOnLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', saveOnLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [persistWorldToStorage]);

  const handleCancelAction = useCallback(() => {
    try {
      const w = worldRef.current;
      if (w.survivor.task && !w.survivor.working) {
        if (w.survivor.task.kind === 'build') {
          w.scrap += w.survivor.task.reservedScrap;
        }
        w.survivor.task = null;
        w.survivor.moving = true;
      }
      setSelectedTool(null);
      gameAudio.playSelect();
      syncHudFromWorld();
    } catch {
      reportRuntimeError('Erro ao cancelar ação. A partida continua normalmente.');
    }
  }, [reportRuntimeError, syncHudFromWorld]);

  const handleMinigameComplete = useCallback(
    (quality: AssemblyQuality) => {
      try {
        const req = activeMinigameRef.current;
        const w = worldRef.current;
        if (!req) {
          activeMinigameRef.current = null;
          setActiveMinigame(null);
          return;
        }

        const def = STRUCTURE_CATALOG[req.structureType];
        if (!def) {
          w.survivor.working = false;
          w.survivor.task = null;
          activeMinigameRef.current = null;
          setActiveMinigame(null);
          return;
        }
        const cellCenter = getCellCenter(FRONT_YARD_CONFIG, req.row, req.col);

        if (req.mode === 'build') {
          const alreadyOccupied = w.structures.some(
            (s) => s.row === req.row && s.col === req.col
          );
          if (!alreadyOccupied) {
            const maxHp =
              quality === 'perfect' ? Math.round(def.baseHp * 1.2) : def.baseHp;
            const hp =
              quality === 'perfect' ? maxHp : Math.round(def.baseHp * 0.8);

            w.structures.push({
              id: makeId('str'),
              type: req.structureType,
              row: req.row,
              col: req.col,
              hp,
              maxHp,
              quality,
              powered: true,
              aimAngle: -Math.PI / 2,
              cooldown: 0.3,
              recoil: 0,
              energyTickAcc: 0,
              hitFlash: 0,
            });
            w.stats.structuresBuilt += 1;
            if (quality === 'perfect') {
              w.stats.perfectAssemblies += 1;
            }
            w.effects.push({
              id: makeId('fx'),
              x: cellCenter.x,
              y: cellCenter.y - 26,
              vy: -28,
              life: 1.1,
              maxLife: 1.1,
              kind: 'spark',
              color: quality === 'perfect' ? '#10B981' : '#F59E0B',
              label: quality === 'perfect' ? '+20% Durabilidade!' : 'Montado',
            });
          }
        } else if (req.mode === 'repair' && req.structureId) {
          const target = w.structures.find((s) => s.id === req.structureId);
          if (target) {
            if (quality === 'perfect') {
              target.maxHp = Math.round(def.baseHp * 1.2);
              target.hp = target.maxHp;
              target.quality = 'perfect';
              w.stats.perfectAssemblies += 1;
            } else {
              target.hp = Math.min(
                target.maxHp,
                Math.round(target.hp + def.baseHp * 0.5)
              );
            }
            w.effects.push({
              id: makeId('fx'),
              x: cellCenter.x,
              y: cellCenter.y - 26,
              vy: -28,
              life: 1.0,
              maxLife: 1.0,
              kind: 'heal',
              color: '#10B981',
              label: quality === 'perfect' ? 'Reforçado!' : 'Reparado',
            });
          }
        }

        w.survivor.working = false;
        w.survivor.task = null;
        w.survivor.moving = true;
        activeMinigameRef.current = null;
        setActiveMinigame(null);
        syncHudFromWorld();
        persistWorldToStorage(false);
      } catch {
        const w = worldRef.current;
        w.survivor.working = false;
        w.survivor.task = null;
        activeMinigameRef.current = null;
        setActiveMinigame(null);
        reportRuntimeError('Erro ao concluir montagem. A partida foi mantida.');
      }
    },
    [persistWorldToStorage, reportRuntimeError, syncHudFromWorld]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || screenModeRef.current !== 'playing' || gameOverStats) return;
      if (pauseMenuOpenRef.current) {
        if (e.key === 'Escape') {
          setPauseMenuOpen(false);
        }
        return;
      }
      if (activeMinigameRef.current) return;
      if (worldRef.current.survivor.retreatTimer > 0) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;

      if (e.key === 'Escape') {
        handleCancelAction();
      } else if (e.key === '1') {
        gameAudio.playSelect();
        setSelectedTool((prev) => (prev === 'solar_panel' ? null : 'solar_panel'));
      } else if (e.key === '2') {
        gameAudio.playSelect();
        setSelectedTool((prev) => (prev === 'scrap_launcher' ? null : 'scrap_launcher'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameOverStats, handleCancelAction]);

  const toCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const findZombieNearPoint = (px: number, py: number, radius = 44): ZombieEntity | null => {
    const w = worldRef.current;
    let closest: ZombieEntity | null = null;
    let bestScore = Infinity;
    for (const z of w.zombies) {
      const extraReach = z.type === 'brute' ? 8 : 0;
      const d = Math.hypot(px - z.x, py - z.y);
      if (d <= radius + extraReach && d < bestScore) {
        bestScore = d;
        closest = z;
      }
    }
    return closest;
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    try {
      const pt = toCanvasPoint(e.clientX, e.clientY);
      if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
      const w = worldRef.current;
      const retreating = w.survivor.retreatTimer > 0;

      const lootHit = w.loot.find((item) => Math.hypot(pt.x - item.x, pt.y - item.y) <= 30);
      const zombieHit =
        !selectedToolRef.current && !retreating ? findZombieNearPoint(pt.x, pt.y, 44) : null;
      const spotHit =
        !selectedToolRef.current && !retreating
          ? w.scavengeSpots.find(
              (sp) => sp.cooldown <= 0 && Math.hypot(pt.x - sp.x, pt.y - sp.y) <= 32
            ) ?? null
          : null;

      const cell = getCellFromPoint(FRONT_YARD_CONFIG, pt.x, pt.y);
      const structHit = cell
        ? w.structures.find((s) => s.row === cell.row && s.col === cell.col) ?? null
        : null;

      hoverRef.current = {
        cell,
        lootId: lootHit?.id ?? null,
        structureId: structHit?.id ?? null,
        zombieId: zombieHit?.id ?? null,
        spotId: spotHit?.id ?? null,
      };

      if (lootHit || zombieHit || spotHit) {
        setCursorStyle('pointer');
      } else if (selectedToolRef.current && cell && !retreating) {
        setCursorStyle('crosshair');
      } else if (!selectedToolRef.current && !retreating && structHit && structHit.hp < structHit.maxHp) {
        setCursorStyle('pointer');
      } else {
        setCursorStyle('default');
      }
    } catch {
      // Ignore transient pointer move failures
    }
  };

  const handleCanvasPointerLeave = () => {
    hoverRef.current = {
      cell: null,
      lootId: null,
      structureId: null,
      zombieId: null,
      spotId: null,
    };
    setCursorStyle('default');
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    try {
      if (activeMinigameRef.current || gameOverStats) return;
      const pt = toCanvasPoint(e.clientX, e.clientY);
      if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
      const w = worldRef.current;

    // 1. Collect dropped scrap (player can always grab dropped scrap even while survivor recovers indoors)
    const lootIndex = w.loot.findIndex(
      (item) => Math.hypot(pt.x - item.x, pt.y - item.y) <= 42
    );
    if (lootIndex !== -1) {
      const item = w.loot[lootIndex];
      w.loot.splice(lootIndex, 1);
      w.scrap += item.amount;
      w.stats.scrapCollected += item.amount;
      gameAudio.playCollectScrap();
      w.effects.push({
        id: makeId('fx'),
        x: item.x,
        y: item.y - 12,
        vy: -34,
        life: 0.95,
        maxLife: 0.95,
        kind: 'scrap',
        color: '#E2E8F0',
        label: `+${item.amount} Sucata`,
      });
      syncHudFromWorld();
      return;
    }

    // If survivor is retreating inside the house for 60s, no yard actions are allowed
    if (w.survivor.retreatTimer > 0) {
      return;
    }

    const tool = selectedToolRef.current;
    const isBuildingBusy =
      w.survivor.working &&
      (w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair');

    // 2. Idle actions: tactical melee strike, risky lateral scavenge, structure repair, or move/reposition
    if (!tool && !isBuildingBusy) {
      const targetZombie = findZombieNearPoint(pt.x, pt.y, 48);
      if (targetZombie) {
        if (w.survivor.task?.kind === 'build') {
          w.scrap += w.survivor.task.reservedScrap;
        }
        w.survivor.working = false;
        w.survivor.task = { kind: 'attack', zombieId: targetZombie.id };
        w.survivor.moving = true;
        gameAudio.playPlaceOrder();
        syncHudFromWorld();
        return;
      }

      const targetSpot = w.scavengeSpots.find(
        (sp) => sp.cooldown <= 0 && Math.hypot(pt.x - sp.x, pt.y - sp.y) <= 38
      );
      if (targetSpot) {
        if (w.survivor.task?.kind === 'build') {
          w.scrap += w.survivor.task.reservedScrap;
        }
        w.survivor.working = false;
        w.survivor.task = { kind: 'scavenge', spotId: targetSpot.id, progress: 0 };
        w.survivor.moving = true;
        gameAudio.playPlaceOrder();
        syncHudFromWorld();
        return;
      }
    }

    const cell = getCellFromPoint(FRONT_YARD_CONFIG, pt.x, pt.y);
    const existing = cell
      ? w.structures.find((s) => s.row === cell.row && s.col === cell.col)
      : undefined;

    // 3. Dismantle
    if (tool === 'dismantle') {
      if (!cell || !existing || w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair') return;
      const def = STRUCTURE_CATALOG[existing.type];
      const refund =
        existing.hp >= def.baseHp
          ? def.scrapCost
          : Math.max(
              Math.floor(def.scrapCost * 0.5),
              Math.round(def.scrapCost * (existing.hp / existing.maxHp))
            );
      w.structures = w.structures.filter((s) => s.id !== existing.id);
      w.scrap += refund;
      const center = getCellCenter(FRONT_YARD_CONFIG, existing.row, existing.col);
      w.effects.push({
        id: makeId('fx'),
        x: center.x,
        y: center.y - 16,
        vy: -30,
        life: 0.95,
        maxLife: 0.95,
        kind: 'dust',
        color: '#E2E8F0',
        label: `+${refund} Sucata`,
      });
      gameAudio.playDismantle();
      setSelectedTool(null);
      syncHudFromWorld();
      return;
    }

    // 4. Build structure
    if (tool === 'solar_panel' || tool === 'scrap_launcher') {
      if (!cell || existing || w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair') return;
      const def = STRUCTURE_CATALOG[tool];
      if (w.scrap < def.scrapCost) {
        gameAudio.playTimingMiss();
        return;
      }

      w.scrap -= def.scrapCost;
      w.survivor.working = false;
      w.survivor.task = {
        kind: 'build',
        structureType: tool,
        row: cell.row,
        col: cell.col,
        reservedScrap: def.scrapCost,
      };
      w.survivor.moving = true;
      setSelectedTool(null);
      gameAudio.playPlaceOrder();
      syncHudFromWorld();
      return;
    }

    // 5. Repair damaged structure on idle click
    if (!tool && existing && existing.hp < existing.maxHp && !isBuildingBusy) {
      w.survivor.working = false;
      w.survivor.task = {
        kind: 'repair',
        structureId: existing.id,
        structureType: existing.type,
        row: existing.row,
        col: existing.col,
      };
      w.survivor.moving = true;
      gameAudio.playPlaceOrder();
      syncHudFromWorld();
      return;
    }

    // 6. Tactical click-to-move / step back ("bater e recuar") when no tool is selected
    if (!tool && !isBuildingBusy && pt.y >= 100 && pt.y <= 810) {
      if (w.survivor.task?.kind === 'build') {
        w.scrap += w.survivor.task.reservedScrap;
      }
      const moveX = Math.max(76, Math.min(CANVAS_WIDTH - 76, pt.x));
      const moveY = pt.y >= 746 ? w.survivor.homeY : Math.max(116, Math.min(766, pt.y));
      w.survivor.working = false;
      w.survivor.task = { kind: 'move', x: moveX, y: moveY };
      w.survivor.moving = true;
      syncHudFromWorld();
    }
    } catch {
      reportRuntimeError('Erro ao processar ação no quintal. A partida continuou segura.');
    }
  };

  // Main 60fps simulation & render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;
    let autoSaveAcc = 0;

    const applyDamageToSurvivor = (amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      const w = worldRef.current;
      const surv = w.survivor;
      if (!Number.isFinite(surv.hp)) {
        surv.hp = SURVIVOR_MAX_HP;
      }
      if (surv.retreatTimer > 0 || surv.hp <= 0) return;

      surv.hp = Math.max(0, surv.hp - amount);
      surv.hurtFlash = 1;
      gameAudio.playSurvivorHurt();

      w.effects.push({
        id: makeId('fx'),
        x: surv.x,
        y: surv.y - 22,
        vy: -26,
        life: 0.75,
        maxLife: 0.75,
        kind: 'alert',
        color: '#EF4444',
        label: `-${amount} HP`,
      });

      if (surv.hp <= 0) {
        surv.hp = 0;
        triggerPermadeath('survivor_killed');
        return;
      }

      // Critical wound triggers mandatory 60s retreat inside the house
      if (surv.hp <= SURVIVOR_RETREAT_THRESHOLD) {
        if (surv.task?.kind === 'build') {
          w.scrap += surv.task.reservedScrap;
        }
        surv.task = null;
        surv.moving = false;
        surv.working = false;
        surv.retreatTimer = SURVIVOR_RETREAT_SECONDS;
        surv.x = surv.homeX;
        surv.y = surv.homeY;
        setSelectedTool(null);
        gameAudio.playSurvivorRetreat();
        w.effects.push({
          id: makeId('fx'),
          x: surv.homeX,
          y: surv.homeY - 24,
          vy: -22,
          life: 1.8,
          maxLife: 1.8,
          kind: 'alert',
          color: '#F59E0B',
          label: 'Ferido! Recuo de 60s',
        });
      }
    };

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0.016;
      lastTime = now;

      const w = worldRef.current;
      const paused =
        screenModeRef.current !== 'playing' ||
        pauseMenuOpenRef.current ||
        Boolean(activeMinigameRef.current) ||
        w.houseHp <= 0 ||
        w.survivor.hp <= 0;

      if (!paused) {
        w.time += dt;
        try {
        w.stats.elapsedSeconds += dt;
        w.houseAttackFlash = Math.max(0, w.houseAttackFlash - dt * 3);
        w.houseHitSoundCooldown = Math.max(0, w.houseHitSoundCooldown - dt);

        // Day progression & gradual wave spawning
        w.dayTimer -= dt;
        if (w.dayTimer <= 0) {
          w.day += 1;
          w.stats.day = w.day;
          w.dayTimer = DAY_DURATION;
          w.hordeTriggeredThisDay = false;
        }

        // Small horde event: triggers once per day cycle when EITHER
        // (1) player reaches 4 defenses placed in yard OR (2) clock hits 18:00
        w.hordeCooldown = Math.max(0, w.hordeCooldown - dt);
        const currentDefenseCount = w.structures.filter(
          (s) => s.type === 'scrap_launcher'
        ).length;
        const reachedFourDefenses =
          w.prevDefenseCount < HORDE_TRIGGER_DEFENSES &&
          currentDefenseCount >= HORDE_TRIGGER_DEFENSES;
        w.prevDefenseCount = currentDefenseCount;

        const cycleElapsedNow = Math.max(0, DAY_DURATION - w.dayTimer);
        const reachedSunset1800 = cycleElapsedNow >= DAY_DURATION / 2;

        if (
          !w.hordeTriggeredThisDay &&
          w.hordeWarningTimer <= 0 &&
          w.hordeSpawnRemaining <= 0 &&
          w.hordeCooldown <= 0 &&
          (reachedFourDefenses || reachedSunset1800)
        ) {
          w.hordeTriggeredThisDay = true;
          w.hordeWarningTimer = HORDE_WARNING_DURATION;
          w.hordeSpawnRemaining = Math.random() < 0.5 ? 4 : 5;
          w.hordeSpawnDelay = 0;
          w.hordeCooldown = HORDE_COOLDOWN_SECONDS;
          gameAudio.playHordeWarning();
        }

        if (w.hordeWarningTimer > 0) {
          w.hordeWarningTimer = Math.max(0, w.hordeWarningTimer - dt);
        } else if (w.hordeSpawnRemaining > 0) {
          w.hordeSpawnDelay -= dt;
          if (w.hordeSpawnDelay <= 0) {
            const minX = FRONT_YARD_CONFIG.gridX + 28;
            const maxX =
              FRONT_YARD_CONFIG.gridX +
              FRONT_YARD_CONFIG.cols * FRONT_YARD_CONFIG.cellW -
              28;
            const spawnX = minX + Math.random() * (maxX - minX);
            spawnSingleZombieAt(spawnX, FRONT_YARD_CONFIG.spawnY - 8, 'common');
            w.hordeSpawnRemaining -= 1;
            w.hordeSpawnDelay = 0.44;
            w.nextSpawnTimer = Math.max(w.nextSpawnTimer, 6.5);
          }
        }

        w.nextSpawnTimer -= dt;
        if (w.nextSpawnTimer <= 0) {
          spawnZombieWave();
        }

        // Scavenge spot cooldowns
        for (const spot of w.scavengeSpots) {
          if (spot.cooldown > 0) {
            spot.cooldown = Math.max(0, spot.cooldown - dt);
          }
        }

        // Survivor state & tasks
        const surv = w.survivor;
        surv.meleeCooldown = Math.max(0, surv.meleeCooldown - dt);
        surv.meleeSwing = Math.max(0, surv.meleeSwing - dt * 5);
        surv.hurtFlash = Math.max(0, surv.hurtFlash - dt * 3.5);

        if (surv.retreatTimer > 0) {
          surv.retreatTimer = Math.max(0, surv.retreatTimer - dt);
          if (surv.retreatTimer === 0) {
            surv.hp = Math.max(surv.hp, 75);
            surv.x = surv.homeX;
            surv.y = surv.homeY;
            surv.angle = -Math.PI / 2;
            w.effects.push({
              id: makeId('fx'),
              x: surv.homeX,
              y: surv.homeY - 26,
              vy: -24,
              life: 1.3,
              maxLife: 1.3,
              kind: 'heal',
              color: '#10B981',
              label: 'Sobrevivente Recuperado',
            });
          }
        } else if (surv.task?.kind === 'build' || surv.task?.kind === 'repair') {
          const cellCenter = getCellCenter(
            FRONT_YARD_CONFIG,
            surv.task.row,
            surv.task.col
          );
          const targetX = cellCenter.x;
          const targetY = cellCenter.y + 30;
          const dx = targetX - surv.x;
          const dy = targetY - surv.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 6) {
            const speed = 290;
            surv.x += (dx / dist) * speed * dt;
            surv.y += (dy / dist) * speed * dt;
            surv.angle = Math.atan2(dy, dx);
            surv.moving = true;
            surv.walkPhase += dt * 13;
          } else if (!surv.working && !activeMinigameRef.current) {
            surv.x = targetX;
            surv.y = targetY;
            surv.angle = -Math.PI / 2;
            surv.moving = false;
            surv.working = true;
            const def = STRUCTURE_CATALOG[surv.task.structureType];
            const req: MinigameRequest = {
              mode: surv.task.kind,
              structureType: surv.task.structureType,
              row: surv.task.row,
              col: surv.task.col,
              structureId: surv.task.kind === 'repair' ? surv.task.structureId : undefined,
              duration: def.minigameDuration,
            };
            activeMinigameRef.current = req;
            setActiveMinigame(req);
          }
        } else if (surv.task?.kind === 'attack') {
          const targetZombieId = surv.task.zombieId;
          const target = w.zombies.find((z) => z.id === targetZombieId);
          if (!target) {
            surv.task = null;
            surv.moving = false;
          } else {
            const dx = target.x - surv.x;
            const dy = target.y - surv.y;
            const dist = Math.hypot(dx, dy);

            surv.angle = Math.atan2(dy, dx);

            if (dist > SURVIVOR_MELEE_RANGE - 6) {
              const speed = 320;
              surv.x += (dx / dist) * speed * dt;
              surv.y += (dy / dist) * speed * dt;
              surv.moving = true;
              surv.walkPhase += dt * 14;
            } else {
              surv.moving = false;
              if (surv.meleeCooldown <= 0) {
                const zDef = ZOMBIE_CATALOG[target.type] ?? ZOMBIE_CATALOG.common;
                const meleeDmg = Math.max(
                  1,
                  Math.round(SURVIVOR_MELEE_DAMAGE * zDef.meleeDamageFactor)
                );

                surv.meleeCooldown = SURVIVOR_MELEE_COOLDOWN;
                surv.meleeSwing = 1;
                target.hp -= meleeDmg;
                target.hitFlash = 1;

                // Push away cleanly along impact vector (never pull rear-attacked zombies into survivor)
                const kDist = Math.max(1, dist);
                const kx = (target.x - surv.x) / kDist;
                const ky = (target.y - surv.y) / kDist;
                const pushY = ky <= 0.15 ? Math.min(-0.32, ky) : ky;
                target.knockVx = kx * SURVIVOR_MELEE_KNOCKBACK * zDef.knockbackScale;
                target.knockVy = pushY * SURVIVOR_MELEE_KNOCKBACK * zDef.knockbackScale;
                target.staggerTimer = 0.28 * zDef.staggerScale;
                target.attackCooldown = Math.max(target.attackCooldown, 0.56 * zDef.staggerScale);

                // Zombie immediately turns toward the survivor to retaliate (even from side/rear)
                target.retaliateTimer = 1.65;
                target.facingAngle = Math.atan2(surv.y - target.y, surv.x - target.x);

                gameAudio.playMeleeHit();

                w.effects.push({
                  id: makeId('fx'),
                  x: target.x,
                  y: target.y - 16,
                  vy: -24,
                  life: 0.5,
                  maxLife: 0.5,
                  kind: 'spark',
                  color: target.type === 'brute' ? '#FB923C' : '#FACC15',
                  label: `-${meleeDmg}`,
                });
              }
            }
          }
        } else if (surv.task?.kind === 'scavenge') {
          const targetSpotId = surv.task.spotId;
          const spot = w.scavengeSpots.find((sp) => sp.id === targetSpotId);
          if (!spot || spot.cooldown > 0) {
            surv.task = null;
            surv.working = false;
          } else {
            const offsetSide = spot.side === 'left' ? 32 : -32;
            const tx = spot.x + offsetSide;
            const ty = spot.y;
            const dx = tx - surv.x;
            const dy = ty - surv.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 7) {
              const speed = 305;
              surv.x += (dx / dist) * speed * dt;
              surv.y += (dy / dist) * speed * dt;
              surv.angle = Math.atan2(dy, dx);
              surv.moving = true;
              surv.working = false;
              surv.walkPhase += dt * 13;
            } else {
              surv.x = tx;
              surv.y = ty;
              surv.angle = Math.atan2(spot.y - surv.y, spot.x - surv.x);
              surv.moving = false;
              surv.working = true;
              surv.task.progress += dt;

              if (surv.task.progress >= SCAVENGE_DURATION) {
                const found =
                  SCAVENGE_SCRAP_MIN +
                  Math.floor(Math.random() * (SCAVENGE_SCRAP_MAX - SCAVENGE_SCRAP_MIN + 1));
                w.scrap += found;
                w.stats.scrapCollected += found;
                spot.cooldown = spot.maxCooldown;

                // Gradual noise & lateral fence ambush check (safe early opener, escalates later)
                const canAmbush =
                  w.stats.elapsedSeconds >= SCAVENGE_AMBUSH_UNLOCK_SECONDS ||
                  w.stats.structuresBuilt >= 1;
                const ambushChance = !canAmbush
                  ? 0
                  : Math.min(
                      0.42,
                      0.22 +
                        Math.max(0, w.stats.elapsedSeconds - SCAVENGE_AMBUSH_UNLOCK_SECONDS) * 0.0014 +
                        (w.day - 1) * 0.06
                    );
                const triggeredAmbush = Math.random() < ambushChance;

                if (triggeredAmbush) {
                  gameAudio.playNoiseAmbush();
                  w.effects.push({
                    id: makeId('fx'),
                    x: spot.x + (spot.side === 'left' ? 54 : -54),
                    y: spot.y - 26,
                    vy: -24,
                    life: 1.5,
                    maxLife: 1.5,
                    kind: 'alert',
                    color: '#EF4444',
                    label: 'Barulho! Emboscada!',
                  });

                  const ambushCount = w.stats.elapsedSeconds >= 115 || w.day >= 2 ? 3 : 2;
                  const entryX = spot.side === 'left' ? 76 : CANVAS_WIDTH - 76;
                  const hasDefensePlaced = w.structures.some((s) => s.type === 'scrap_launcher');
                  for (let k = 0; k < ambushCount; k++) {
                    const offsetY = (k - (ambushCount - 1) / 2) * 34;
                    const clampedY = Math.max(135, Math.min(680, spot.y + offsetY));
                    const ambushType: ZombieType =
                      hasDefensePlaced && w.day >= 2 && k === 0 && Math.random() < 0.22
                        ? 'brute'
                        : 'common';
                    spawnSingleZombieAt(
                      entryX + (spot.side === 'left' ? -k * 12 : k * 12),
                      clampedY,
                      ambushType
                    );
                  }
                } else {
                  gameAudio.playScavengeFound();
                }

                w.effects.push({
                  id: makeId('fx'),
                  x: spot.x,
                  y: spot.y - 18,
                  vy: -28,
                  life: 1.0,
                  maxLife: 1.0,
                  kind: 'scrap',
                  color: '#E2E8F0',
                  label: `+${found} Sucata`,
                });
                surv.working = false;
                surv.task = null;
              }
            }
          }
        } else if (surv.task?.kind === 'move') {
          const dx = surv.task.x - surv.x;
          const dy = surv.task.y - surv.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const speed = 315;
            surv.x += (dx / dist) * speed * dt;
            surv.y += (dy / dist) * speed * dt;
            surv.angle = Math.atan2(dy, dx);
            surv.moving = true;
            surv.walkPhase += dt * 14;
          } else {
            surv.x = surv.task.x;
            surv.y = surv.task.y;
            surv.moving = false;
            surv.angle = -Math.PI / 2;
            surv.task = null;
          }
        } else if (!surv.working) {
          surv.moving = false;
        }

        // Auto-collect nearby dropped scrap when survivor moves within pickup reach in the yard
        if (surv.retreatTimer <= 0 && w.loot.length > 0) {
          const remainingLoot: LootEntity[] = [];
          for (const item of w.loot) {
            if (Math.hypot(surv.x - item.x, surv.y - item.y) <= 28) {
              w.scrap += item.amount;
              w.stats.scrapCollected += item.amount;
              gameAudio.playCollectScrap();
              w.effects.push({
                id: makeId('fx'),
                x: item.x,
                y: item.y - 12,
                vy: -34,
                life: 0.95,
                maxLife: 0.95,
                kind: 'scrap',
                color: '#E2E8F0',
                label: `+${item.amount} Sucata`,
              });
            } else {
              remainingLoot.push(item);
            }
          }
          w.loot = remainingLoot;
        }

        // Continuous Solar Energy Grid: Day/Night Solar Curve vs Gadget Upkeep
        const cycleInfo = getDayCycleInfo(Math.max(0, DAY_DURATION - w.dayTimer));
        let totalGen = 0;
        let totalUpkeep = 0;
        for (const s of w.structures) {
          const def = STRUCTURE_CATALOG[s.type];
          totalGen += def.energyPerSecond * cycleInfo.solarMultiplier;
          totalUpkeep += def.energyUpkeepPerSecond;
        }

        w.energy = Math.max(0, Math.min(MAX_ENERGY, w.energy + (totalGen - totalUpkeep) * dt));

        let availableSolarForUpkeep = totalGen;
        const hasBatteryBuffer = w.energy > 0.05;

        for (const s of w.structures) {
          const def = STRUCTURE_CATALOG[s.type];
          s.hitFlash = Math.max(0, s.hitFlash - dt * 5);
          s.recoil = Math.max(0, s.recoil - dt * 6);

          if (def.energyUpkeepPerSecond === 0) {
            s.powered = true;
          } else if (hasBatteryBuffer || totalGen >= totalUpkeep) {
            s.powered = true;
          } else if (availableSolarForUpkeep >= def.energyUpkeepPerSecond) {
            s.powered = true;
            availableSolarForUpkeep -= def.energyUpkeepPerSecond;
          } else {
            s.powered = false;
          }

          if (s.type === 'solar_panel') {
            const effectivePanelRate = def.energyPerSecond * cycleInfo.solarMultiplier;
            if (effectivePanelRate > 0.25) {
              s.energyTickAcc += dt;
              if (s.energyTickAcc >= 2.0) {
                s.energyTickAcc -= 2.0;
                const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
                const tickAmount = Math.round(effectivePanelRate * 2 * 10) / 10;
                w.effects.push({
                  id: makeId('fx'),
                  x: center.x + (Math.random() * 14 - 7),
                  y: center.y - 22,
                  vy: -24,
                  life: 0.75,
                  maxLife: 0.75,
                  kind: 'energy',
                  color: '#F59E0B',
                  label: `+${tickAmount}⚡`,
                });
              }
            } else {
              s.energyTickAcc = 0;
            }
          } else if (def.targeting) {
            s.cooldown = Math.max(0, s.cooldown - dt);
            if (s.powered) {
              const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
              const acquisition = acquireWeaponTarget(
                center,
                w.zombies,
                def.targeting,
                FRONT_YARD_CONFIG
              );

              if (acquisition) {
                const desiredAngle = acquisition.aimAngle;
                s.aimAngle = clampAimAngle(
                  s.aimAngle + (desiredAngle - s.aimAngle) * Math.min(1, dt * 14),
                  def.targeting
                );

                if (s.cooldown <= 0) {
                  s.cooldown = def.fireInterval;
                  s.recoil = 1;
                  s.aimAngle = desiredAngle;
                  gameAudio.playShoot();
                  const speed = 440;
                  const muzzleOffset = 32;
                  w.projectiles.push({
                    id: makeId('prj'),
                    x: center.x + Math.cos(desiredAngle) * muzzleOffset,
                    y: center.y + Math.sin(desiredAngle) * muzzleOffset,
                    vx: Math.cos(desiredAngle) * speed,
                    vy: Math.sin(desiredAngle) * speed,
                    distanceTraveled: muzzleOffset,
                    maxRange: acquisition.maxRangePx,
                    damage: def.damage,
                    spin: 0,
                  });
                }
              } else {
                const restAngle = -Math.PI / 2;
                s.aimAngle = clampAimAngle(
                  s.aimAngle + (restAngle - s.aimAngle) * Math.min(1, dt * 6),
                  def.targeting
                );
              }
            }
          }
        }

        // Ball projectiles update (2D velocity capped at weapon maxRange)
        const remainingProjectiles: ProjectileEntity[] = [];
        for (const p of w.projectiles) {
          const stepX = p.vx * dt;
          const stepY = p.vy * dt;
          p.x += stepX;
          p.y += stepY;
          p.distanceTraveled += Math.hypot(stepX, stepY);
          p.spin += dt * 16;

          const hitZombie = w.zombies.find((z) => {
            const r = (ZOMBIE_CATALOG[z.type] ?? ZOMBIE_CATALOG.common).hitRadius;
            return Math.hypot(z.x - p.x, z.y - p.y) < r;
          });

          if (hitZombie) {
            hitZombie.hp -= p.damage;
            hitZombie.hitFlash = 1;
            gameAudio.playZombieHit();
            w.effects.push({
              id: makeId('fx'),
              x: p.x,
              y: p.y - 6,
              vy: -18,
              life: 0.35,
              maxLife: 0.35,
              kind: 'spark',
              color: '#FCA5A5',
            });
          } else if (
            p.distanceTraveled < p.maxRange &&
            p.y > -45 &&
            p.x > 0 &&
            p.x < CANVAS_WIDTH
          ) {
            remainingProjectiles.push(p);
          }
        }
        w.projectiles = remainingProjectiles;

        // Zombies free-2D tactical steering, structure targeting, survivor exposure & house attack
        let houseAttackers = 0;
        const aliveZombies: ZombieEntity[] = [];
        const minYardX = FRONT_YARD_CONFIG.gridX + 20;
        const maxYardX =
          FRONT_YARD_CONFIG.gridX + FRONT_YARD_CONFIG.cols * FRONT_YARD_CONFIG.cellW - 20;

        for (const z of w.zombies) {
          const zDef = ZOMBIE_CATALOG[z.type] ?? ZOMBIE_CATALOG.common;
          z.hitFlash = Math.max(0, z.hitFlash - dt * 5);
          z.attackCooldown = Math.max(0, z.attackCooldown - dt);
          z.retaliateTimer = Math.max(0, z.retaliateTimer - dt);
          z.steerPhase += dt * 1.4;

          if (z.hp <= 0) {
            w.stats.zombiesDefeated += 1;
            gameAudio.playZombieDefeat();
            const totalDrop =
              zDef.scrapMin +
              Math.floor(Math.random() * (zDef.scrapMax - zDef.scrapMin + 1));
            const dropX = Math.max(minYardX, Math.min(maxYardX, z.x));
            const dropY = Math.max(115, Math.min(725, z.y));

            const split = z.type === 'brute' ? 3 : 2;
            for (let i = 0; i < split; i++) {
              const partAmount =
                i === 0
                  ? Math.ceil(totalDrop / split)
                  : Math.max(1, Math.floor(totalDrop / split));
              const kind =
                SCRAP_LOOT_KINDS[Math.floor(Math.random() * SCRAP_LOOT_KINDS.length)];
              const offsetX = split === 3 ? (i - 1) * 16 : i === 0 ? -14 : 14;
              w.loot.push({
                id: makeId('loot'),
                x: dropX + offsetX,
                y: dropY - 12,
                targetY: dropY + (i % 2 === 0 ? 4 : 13),
                vy: -75,
                amount: partAmount,
                kind,
                bobPhase: Math.random() * Math.PI * 2,
                createdAt: w.time,
              });
            }

            w.effects.push({
              id: makeId('fx'),
              x: dropX,
              y: dropY - 12,
              vy: -18,
              life: 0.5,
              maxLife: 0.5,
              kind: 'dust',
              color: '#D6D3D1',
            });
            continue;
          }

          // Smooth knockback impulse & decay
          if (Math.abs(z.knockVx) > 1 || Math.abs(z.knockVy) > 1) {
            z.x = Math.max(74, Math.min(CANVAS_WIDTH - 74, z.x + z.knockVx * dt));
            z.y = Math.max(
              FRONT_YARD_CONFIG.spawnY,
              Math.min(FRONT_YARD_CONFIG.houseLineY, z.y + z.knockVy * dt)
            );
            const decay = Math.exp(-9 * dt);
            z.knockVx *= decay;
            z.knockVy *= decay;
          } else {
            z.knockVx = 0;
            z.knockVy = 0;
          }

          if (z.staggerTimer > 0) {
            z.staggerTimer = Math.max(0, z.staggerTimer - dt);
          }

          // 360-degree survivor proximity detection & retaliation (never blind on side/rear)
          const survActive = surv.retreatTimer <= 0 && surv.hp > 0;
          const distToSurv = Math.hypot(surv.x - z.x, surv.y - z.y);
          const angleToSurv = Math.atan2(surv.y - z.y, surv.x - z.x);
          if (survActive && distToSurv <= 74) {
            z.retaliateTimer = Math.max(z.retaliateTimer, 0.95);
          }

          const strikeReach = z.type === 'brute' ? 48 : 43;
          if (
            z.staggerTimer <= 0 &&
            survActive &&
            distToSurv <= strikeReach &&
            z.attackCooldown <= 0
          ) {
            z.facingAngle = angleToSurv;
            z.attackCooldown = z.type === 'brute' ? 0.92 : 0.96;
            z.attackSwing = 1;
            applyDamageToSurvivor(zDef.counterDamage);
          }

          // Check if touching any structure (including exposed Solar Panels)
          let blocking: StructureEntity | null = null;
          let blockingCenter: { x: number; y: number } | null = null;
          for (const s of w.structures) {
            const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
            const touchReach = z.type === 'brute' ? 48 : 44;
            if (Math.hypot(z.x - center.x, z.y - center.y) <= touchReach) {
              blocking = s;
              blockingCenter = center;
              break;
            }
          }

          // Determine desired facing angle (turns toward survivor on flank/rear threat)
          const engagingSurvivor = survActive && z.retaliateTimer > 0 && distToSurv <= 145;
          let desiredFacing = Math.PI / 2;
          if (engagingSurvivor) {
            desiredFacing = angleToSurv;
          } else if (blockingCenter) {
            desiredFacing = Math.atan2(blockingCenter.y - z.y, blockingCenter.x - z.x);
          }
          const angleDiff =
            ((desiredFacing - z.facingAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          z.facingAngle += angleDiff * Math.min(1, dt * 11);

          if (z.staggerTimer > 0) {
            z.attackingHouse = false;
            z.attackingStructureId = null;
            z.attackSwing = Math.max(0, z.attackSwing - dt * 3.4);
          } else if (blocking) {
            z.attackingStructureId = blocking.id;
            z.attackingHouse = false;
            z.attackSwing = (z.attackSwing + dt * 2.2) % 1;
            blocking.hp -= zDef.structureDps * dt;
            if (Math.sin(z.attackSwing * Math.PI) > 0.92) {
              blocking.hitFlash = 0.6;
            }
          } else if (z.y >= FRONT_YARD_CONFIG.houseLineY) {
            z.y = FRONT_YARD_CONFIG.houseLineY;
            z.attackingHouse = true;
            z.attackingStructureId = null;
            z.attackSwing = (z.attackSwing + dt * 2.4) % 1;
            houseAttackers += 1;
            w.houseHp = Math.max(0, w.houseHp - zDef.houseDps * dt);
            w.houseAttackFlash = 0.85;
            if (w.houseHitSoundCooldown <= 0) {
              gameAudio.playHouseHit();
              w.houseHitSoundCooldown = 0.75;
            }
          } else {
            z.attackingHouse = false;
            z.attackingStructureId = null;
            if (z.attackSwing > 0) {
              z.attackSwing = Math.max(0, z.attackSwing - dt * 3.4);
            }

            // Dynamic 2D steering: maintain forward advance toward house while turning/pressuring
            // any flanking or rear-attacking survivor so hit-and-run timing is mandatory
            let steerX = Math.sin(z.steerPhase) * 16;
            let forwardSpeed = z.speed;

            if (engagingSurvivor && distToSurv > 24) {
              const dxSurv = surv.x - z.x;
              steerX = Math.sign(dxSurv) * Math.min(z.speed * 0.9, Math.abs(dxSurv) * 2.1);
              // Keep advancing steadily toward the house/objective without freezing in place
              forwardSpeed = z.speed * 0.65;
            } else {
              let bestTargetX: number | null = null;
              let bestScore = Infinity;

              for (const s of w.structures) {
                const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
                if (center.y >= z.y - 25) {
                  const dist = Math.hypot(center.x - z.x, center.y - z.y);
                  const priorityBias = s.type === 'solar_panel' ? 0.78 : 1.0;
                  const score = dist * priorityBias;
                  if (dist < 190 && score < bestScore) {
                    bestScore = score;
                    bestTargetX = center.x;
                  }
                }
              }

              if (bestTargetX !== null) {
                const dx = bestTargetX - z.x;
                if (Math.abs(dx) > 4) {
                  steerX = Math.sign(dx) * Math.min(z.speed * 0.75, Math.abs(dx) * 1.6);
                } else {
                  steerX = 0;
                }
              } else if (z.x < minYardX + 12) {
                steerX = 24;
              } else if (z.x > maxYardX - 12) {
                steerX = -24;
              }
            }

            z.x = Math.max(74, Math.min(CANVAS_WIDTH - 74, z.x + steerX * dt));
            z.y += forwardSpeed * dt;
            z.walkPhase += dt * (z.type === 'brute' ? 5.6 : 7);
          }

          aliveZombies.push(z);
        }
        w.zombies = aliveZombies;

        const brokenStructures = w.structures.filter((s) => s.hp <= 0);
        if (brokenStructures.length > 0) {
          for (const bs of brokenStructures) {
            const center = getCellCenter(FRONT_YARD_CONFIG, bs.row, bs.col);
            w.effects.push({
              id: makeId('fx'),
              x: center.x,
              y: center.y,
              vy: -16,
              life: 0.6,
              maxLife: 0.6,
              kind: 'dust',
              color: '#CBD5E1',
            });
          }
          w.structures = w.structures.filter((s) => s.hp > 0);
        }

        // Very slow passive house regeneration when safe
        w.houseUnderAttack = houseAttackers > 0;
        if (!w.houseUnderAttack && w.houseHp > 0 && w.houseHp < HOUSE_MAX_HP) {
          w.houseHp = Math.min(HOUSE_MAX_HP, w.houseHp + HOUSE_PASSIVE_REGEN * dt);
        }

        // House breach Permadeath (sanitize against NaN)
        if (!Number.isFinite(w.houseHp)) {
          w.houseHp = HOUSE_MAX_HP;
        }
        if (w.houseHp <= 0) {
          w.houseHp = 0;
          triggerPermadeath('house_breached');
        }

        // Loot bounce
        for (const item of w.loot) {
          if (item.y < item.targetY || item.vy < 0) {
            item.vy += 320 * dt;
            item.y += item.vy * dt;
            if (item.y >= item.targetY) {
              item.y = item.targetY;
              item.vy = 0;
            }
          }
        }

        w.effects = w.effects
          .map((fx) => ({
            ...fx,
            y: fx.y + fx.vy * dt,
            life: fx.life - dt,
          }))
          .filter((fx) => fx.life > 0);
        } catch {
          reportRuntimeError('Erro inesperado na simulação. O estado da partida foi preservado.');
        }
      }

      try {
        const canvas = canvasRef.current;
        if (canvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = CANVAS_WIDTH * dpr;
          const targetH = CANVAS_HEIGHT * dpr;
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            renderGameScene(ctx, {
              time: w.time,
              cycleElapsed: Math.max(0, Math.min(DAY_DURATION, DAY_DURATION - w.dayTimer)),
              houseHp: w.houseHp,
              energy: w.energy,
              scrap: w.scrap,
              structures: w.structures,
              zombies: w.zombies,
              projectiles: w.projectiles,
              loot: w.loot,
              scavengeSpots: w.scavengeSpots,
              effects: w.effects,
              survivor: w.survivor,
              selectedTool: selectedToolRef.current,
              hoveredCell: hoverRef.current.cell,
              hoveredLootId: hoverRef.current.lootId,
              hoveredStructureId: hoverRef.current.structureId,
              hoveredZombieId: hoverRef.current.zombieId,
              hoveredSpotId: hoverRef.current.spotId,
              houseAttackFlash: w.houseAttackFlash,
              hordeWarningTimer: w.hordeWarningTimer,
              hordeWarningDuration: HORDE_WARNING_DURATION,
            });
          }
        }
      } catch {
        reportRuntimeError('Erro ao desenhar o cenário. A partida continua ativa.');
      }

      if (!paused) {
        autoSaveAcc += dt;
        if (autoSaveAcc >= 4.0) {
          autoSaveAcc = 0;
          persistWorldToStorage(false);
        }
      }

      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.1 && screenModeRef.current === 'playing') {
        hudSyncAcc = 0;
        syncHudFromWorld();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    persistWorldToStorage,
    reportRuntimeError,
    spawnSingleZombieAt,
    spawnZombieWave,
    syncHudFromWorld,
    triggerPermadeath,
  ]);

  if (screenMode === 'menu') {
    return (
      <StartMenuScreen
        savedSummary={savedSummary}
        muted={muted}
        onContinue={handleContinueFromMenu}
        onNewGame={handleNewGameFromMenu}
        onToggleMute={handleToggleMute}
      />
    );
  }

  const pauseCycleInfo = getDayCycleInfo(hudState.cycleElapsed);

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#435B35] relative">
      <TopHud
        energy={hudState.energy}
        energyGen={hudState.energyGen}
        energyUpkeep={hudState.energyUpkeep}
        hasUnpowered={hudState.hasUnpowered}
        scrap={hudState.scrap}
        houseHp={hudState.houseHp}
        houseUnderAttack={hudState.houseUnderAttack}
        survivorHp={hudState.survivorHp}
        survivorRetreatTimer={hudState.survivorRetreatTimer}
        day={hudState.day}
        cycleElapsed={hudState.cycleElapsed}
        elapsedSeconds={hudState.elapsedSeconds}
        onOpenMenu={handleOpenPauseMenu}
      />

      <main
        ref={stageRef}
        className="flex-1 min-h-0 flex items-center justify-center bg-[#486239] p-1.5 sm:p-2.5 overflow-hidden relative"
      >
        {runtimeError && (
          <div
            role="status"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FAF8F4]/95 border border-red-700/40 text-red-900 text-xs font-semibold shadow-md max-w-[92%]"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-700 shrink-0" />
            <span className="truncate">{runtimeError}</span>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setRuntimeError(null)}
              className="p-0.5 text-red-800 hover:text-red-950 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            width: `${canvasCssSize.w}px`,
            height: `${canvasCssSize.h}px`,
            cursor: cursorStyle,
          }}
          className="rounded-xl sm:rounded-2xl shadow-xl border-2 border-[#1B241B]/35 bg-[#567541] touch-manipulation"
        />
      </main>

      <Workbench
        selectedTool={selectedTool}
        scrap={hudState.scrap}
        buildBusy={hudState.buildBusy}
        retreatSeconds={hudState.survivorRetreatTimer}
        onSelectTool={(tool) => {
          gameAudio.playSelect();
          setSelectedTool(tool);
        }}
        onCancelAction={handleCancelAction}
      />

      {pauseMenuOpen && !gameOverStats && !activeMinigame && (
        <PauseMenuModal
          day={hudState.day}
          clockTime={pauseCycleInfo.clockTime}
          periodLabel={pauseCycleInfo.label}
          muted={muted}
          justSaved={justSaved}
          onResume={() => {
            gameAudio.playSelect();
            setPauseMenuOpen(false);
          }}
          onToggleMute={handleToggleMute}
          onSave={handleSave}
          onRestart={handleReset}
          onMainMenu={handleReturnToMainMenu}
        />
      )}

      {activeMinigame && (
        <AssemblyMinigameModal
          request={activeMinigame}
          onComplete={handleMinigameComplete}
        />
      )}

      {gameOverStats && (
        <GameOverModal
          stats={gameOverStats}
          onRestart={handleReset}
          onMainMenu={handleReturnToMainMenu}
        />
      )}
    </div>
  );
}
