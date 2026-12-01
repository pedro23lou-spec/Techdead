import { useCallback, useEffect, useRef, useState } from 'react';
import { AssemblyMinigameModal } from './components/AssemblyMinigameModal';
import { GameOverModal } from './components/GameOverModal';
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
  SCAVENGE_DURATION,
  STRUCTURE_CATALOG,
  SURVIVOR_MELEE_COOLDOWN,
  SURVIVOR_MELEE_DAMAGE,
  SURVIVOR_MELEE_RANGE,
  ZOMBIE_CATALOG,
  createInitialScavengeSpots,
  getCellCenter,
  getCellFromPoint,
} from './game/catalog';
import { renderGameScene } from './game/renderer';
import {
  AssemblyQuality,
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
} from './game/types';

const SAVE_STORAGE_KEY = 'guardiao_do_quintal_save_v4';
const SCRAP_LOOT_KINDS: ScrapLootKind[] = ['bolt', 'spring', 'gear'];

interface MutableWorld {
  time: number;
  day: number;
  dayTimer: number;
  nextSpawnTimer: number;
  waveCount: number;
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

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function createFreshWorld(): MutableWorld {
  return {
    time: 0,
    day: 1,
    dayTimer: DAY_DURATION,
    nextSpawnTimer: 2.0, // primeiro zumbi entra logo no início da partida
    waveCount: 0,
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
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (!parsed || parsed.version !== 4 || parsed.houseHp <= 0) return null;

    const fresh = createFreshWorld();
    return {
      ...fresh,
      day: parsed.day,
      dayTimer: parsed.dayTimer,
      nextSpawnTimer: parsed.nextSpawnTimer,
      waveCount: parsed.waveCount ?? 0,
      energy: parsed.energy,
      scrap: parsed.scrap,
      houseHp: parsed.houseHp,
      structures: parsed.structures ?? [],
      zombies: parsed.zombies ?? [],
      loot: parsed.loot ?? [],
      scavengeSpots: parsed.scavengeSpots ?? createInitialScavengeSpots(),
      stats: parsed.stats ?? fresh.stats,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<MutableWorld>(loadSavedWorld() ?? createFreshWorld());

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
      day: w.day,
      elapsedSeconds: w.stats.elapsedSeconds,
      buildBusy: false,
    };
  });

  useEffect(() => {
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
  }, []);

  const syncHudFromWorld = useCallback(() => {
    const w = worldRef.current;
    let energyGen = 0;
    let energyUpkeep = 0;
    let hasUnpowered = false;

    for (const s of w.structures) {
      const def = STRUCTURE_CATALOG[s.type];
      energyGen += def.energyPerSecond;
      energyUpkeep += def.energyUpkeepPerSecond;
      if (def.energyUpkeepPerSecond > 0 && !s.powered) {
        hasUnpowered = true;
      }
    }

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
      day: w.day,
      elapsedSeconds: w.stats.elapsedSeconds,
      buildBusy: isBuildBusy,
    });
  }, []);

  // Gradual 1-to-2 zombie wave spawner (single original common zombie type)
  const spawnZombieWave = useCallback(() => {
    const w = worldRef.current;
    w.waveCount += 1;

    // Gradual escalation: 1 zombie at first; transitions smoothly to 2 simultaneous zombies
    const unlockedDouble = w.stats.zombiesDefeated >= 3 || w.stats.elapsedSeconds >= 45;
    const count = unlockedDouble ? 2 : 1;

    const allCols = Array.from({ length: FRONT_YARD_CONFIG.cols }, (_, i) => i);
    for (let i = allCols.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allCols[i], allCols[j]] = [allCols[j], allCols[i]];
    }

    const def = ZOMBIE_CATALOG.common;
    const speedBonus = Math.min(5, (w.day - 1) * 1.1);

    for (let i = 0; i < count; i++) {
      w.zombies.push({
        id: makeId('zmb'),
        type: 'common',
        col: allCols[i],
        y: FRONT_YARD_CONFIG.spawnY - i * 24,
        hp: def.maxHp,
        maxHp: def.maxHp,
        speed: def.speed + speedBonus + (Math.random() * 3 - 1.5),
        walkPhase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        attackingHouse: false,
        attackingStructureId: null,
        attackSwing: 0,
      });
    }

    // Fair pacing: ~12.5s early, gradually tightening down to ~8.5s later
    w.nextSpawnTimer = Math.max(8.5, 13.0 - (w.day - 1) * 0.9 - Math.min(2.5, w.waveCount * 0.2));
  }, []);

  const handleSave = useCallback(() => {
    const w = worldRef.current;
    if (w.houseHp <= 0) return;

    let saveScrap = w.scrap;
    if (w.survivor.task?.kind === 'build') {
      saveScrap += w.survivor.task.reservedScrap;
    }

    const payload: SavedGameState = {
      version: 4,
      zone: 'front',
      day: w.day,
      dayTimer: w.dayTimer,
      nextSpawnTimer: w.nextSpawnTimer,
      waveCount: w.waveCount,
      energy: w.energy,
      scrap: saveScrap,
      houseHp: w.houseHp,
      structures: w.structures,
      zombies: w.zombies,
      loot: w.loot,
      scavengeSpots: w.scavengeSpots,
      stats: w.stats,
    };

    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      gameAudio.playSelect();
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1400);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleReset = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    worldRef.current = createFreshWorld();
    setSelectedTool(null);
    setActiveMinigame(null);
    setGameOverStats(null);
    gameAudio.playSelect();
    syncHudFromWorld();
  }, [syncHudFromWorld]);

  const handleToggleMute = useCallback(() => {
    const nowMuted = gameAudio.toggleMute();
    setMuted(nowMuted);
  }, []);

  const handleCancelAction = useCallback(() => {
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
  }, [syncHudFromWorld]);

  const handleMinigameComplete = useCallback(
    (quality: AssemblyQuality) => {
      const req = activeMinigameRef.current;
      const w = worldRef.current;
      if (!req) return;

      const def = STRUCTURE_CATALOG[req.structureType];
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
      setActiveMinigame(null);
      syncHudFromWorld();
    },
    [syncHudFromWorld]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeMinigameRef.current || gameOverStats) return;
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
    let bestDist = radius;
    for (const z of w.zombies) {
      const zx = getCellCenter(FRONT_YARD_CONFIG, 0, z.col).x;
      const d = Math.hypot(px - zx, py - z.y);
      if (d <= bestDist) {
        bestDist = d;
        closest = z;
      }
    }
    return closest;
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasPoint(e.clientX, e.clientY);
    if (!pt) return;
    const w = worldRef.current;

    const lootHit = w.loot.find((item) => Math.hypot(pt.x - item.x, pt.y - item.y) <= 30);
    const zombieHit = !selectedToolRef.current ? findZombieNearPoint(pt.x, pt.y, 44) : null;
    const spotHit = !selectedToolRef.current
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
    } else if (selectedToolRef.current && cell) {
      setCursorStyle('crosshair');
    } else if (!selectedToolRef.current && structHit && structHit.hp < structHit.maxHp) {
      setCursorStyle('pointer');
    } else {
      setCursorStyle('default');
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
    if (activeMinigameRef.current || gameOverStats) return;
    const pt = toCanvasPoint(e.clientX, e.clientY);
    if (!pt) return;
    const w = worldRef.current;

    // 1. Collect metallic scrap drops on the ground
    const lootIndex = w.loot.findIndex(
      (item) => Math.hypot(pt.x - item.x, pt.y - item.y) <= 36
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

    const tool = selectedToolRef.current;
    const isBuildingBusy =
      w.survivor.working &&
      (w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair');

    // 2. When idle (no workbench tool selected): allow direct melee attack on zombie, border scavenge, or repair!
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
        (sp) => sp.cooldown <= 0 && Math.hypot(pt.x - sp.x, pt.y - sp.y) <= 36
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
    if (!cell) return;

    const existing = w.structures.find(
      (s) => s.row === cell.row && s.col === cell.col
    );

    // 3. Dismantle
    if (tool === 'dismantle') {
      if (!existing || w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair') return;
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
      if (existing || w.survivor.task?.kind === 'build' || w.survivor.task?.kind === 'repair') return;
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
    }
  };

  // Main 60fps simulation & render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = worldRef.current;
      w.time += dt;

      const paused = Boolean(activeMinigameRef.current) || w.houseHp <= 0;

      if (!paused) {
        w.stats.elapsedSeconds += dt;
        w.houseAttackFlash = Math.max(0, w.houseAttackFlash - dt * 3);
        w.houseHitSoundCooldown = Math.max(0, w.houseHitSoundCooldown - dt);

        // Day progression & gradual wave spawning (starts immediately!)
        w.dayTimer -= dt;
        if (w.dayTimer <= 0) {
          w.day += 1;
          w.stats.day = w.day;
          w.dayTimer = DAY_DURATION;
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

        // Top-down survivor movement, melee combat, scavenging, and building
        const surv = w.survivor;
        surv.meleeCooldown = Math.max(0, surv.meleeCooldown - dt);
        surv.meleeSwing = Math.max(0, surv.meleeSwing - dt * 5);

        if (surv.task?.kind === 'build' || surv.task?.kind === 'repair') {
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
            const speed = 325;
            surv.x += (dx / dist) * speed * dt;
            surv.y += (dy / dist) * speed * dt;
            surv.angle = Math.atan2(dy, dx);
            surv.moving = true;
            surv.walkPhase += dt * 14;
          } else {
            surv.x = targetX;
            surv.y = targetY;
            surv.angle = -Math.PI / 2;
            surv.moving = false;
            surv.working = true;
            const def = STRUCTURE_CATALOG[surv.task.structureType];
            setActiveMinigame({
              mode: surv.task.kind,
              structureType: surv.task.structureType,
              row: surv.task.row,
              col: surv.task.col,
              structureId: surv.task.kind === 'repair' ? surv.task.structureId : undefined,
              duration: def.minigameDuration,
            });
          }
        } else if (surv.task?.kind === 'attack') {
          const targetZombieId = surv.task.zombieId;
          const target = w.zombies.find((z) => z.id === targetZombieId);
          if (!target) {
            surv.task = null;
            surv.moving = false;
          } else {
            const zx = getCellCenter(FRONT_YARD_CONFIG, 0, target.col).x;
            const zy = target.y;
            const dx = zx - surv.x;
            const dy = zy - surv.y;
            const dist = Math.hypot(dx, dy);

            surv.angle = Math.atan2(dy, dx);

            if (dist > SURVIVOR_MELEE_RANGE - 6) {
              const speed = 340;
              surv.x += (dx / dist) * speed * dt;
              surv.y += (dy / dist) * speed * dt;
              surv.moving = true;
              surv.walkPhase += dt * 15;
            } else {
              surv.moving = false;
              if (surv.meleeCooldown <= 0) {
                surv.meleeCooldown = SURVIVOR_MELEE_COOLDOWN;
                surv.meleeSwing = 1;
                target.hp -= SURVIVOR_MELEE_DAMAGE;
                target.hitFlash = 1;
                target.y = Math.max(FRONT_YARD_CONFIG.spawnY, target.y - 8);
                gameAudio.playMeleeHit();

                w.effects.push({
                  id: makeId('fx'),
                  x: zx,
                  y: zy - 16,
                  vy: -24,
                  life: 0.55,
                  maxLife: 0.55,
                  kind: 'spark',
                  color: '#FACC15',
                  label: `-${SURVIVOR_MELEE_DAMAGE}`,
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
            const offsetSide = spot.x < CANVAS_WIDTH / 2 ? 32 : -32;
            const tx = spot.x + offsetSide;
            const ty = spot.y;
            const dx = tx - surv.x;
            const dy = ty - surv.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 7) {
              const speed = 315;
              surv.x += (dx / dist) * speed * dt;
              surv.y += (dy / dist) * speed * dt;
              surv.angle = Math.atan2(dy, dx);
              surv.moving = true;
              surv.working = false;
              surv.walkPhase += dt * 14;
            } else {
              surv.x = tx;
              surv.y = ty;
              surv.angle = Math.atan2(spot.y - surv.y, spot.x - surv.x);
              surv.moving = false;
              surv.working = true;
              surv.task.progress += dt;

              if (surv.task.progress >= SCAVENGE_DURATION) {
                const found = 9 + Math.floor(Math.random() * 6); // 9 a 14 sucata
                w.scrap += found;
                w.stats.scrapCollected += found;
                spot.cooldown = spot.maxCooldown;
                gameAudio.playScavengeFound();
                w.effects.push({
                  id: makeId('fx'),
                  x: spot.x,
                  y: spot.y - 22,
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
        } else if (!surv.working) {
          const dx = surv.homeX - surv.x;
          const dy = surv.homeY - surv.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 5) {
            const speed = 280;
            surv.x += (dx / dist) * speed * dt;
            surv.y += (dy / dist) * speed * dt;
            surv.angle = Math.atan2(dy, dx);
            surv.moving = true;
            surv.walkPhase += dt * 12;
          } else {
            surv.x = surv.homeX;
            surv.y = surv.homeY;
            surv.moving = false;
            surv.angle = -Math.PI / 2;
          }
        }

        // Continuous Solar Energy Grid: Generation vs Gadget Upkeep
        let totalGen = 0;
        let totalUpkeep = 0;
        for (const s of w.structures) {
          const def = STRUCTURE_CATALOG[s.type];
          totalGen += def.energyPerSecond;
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
            s.energyTickAcc += dt;
            if (s.energyTickAcc >= 2.0) {
              s.energyTickAcc -= 2.0;
              const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
              w.effects.push({
                id: makeId('fx'),
                x: center.x + (Math.random() * 14 - 7),
                y: center.y - 22,
                vy: -24,
                life: 0.75,
                maxLife: 0.75,
                kind: 'energy',
                color: '#FACC15',
                label: `+${def.energyPerSecond * 2}⚡`,
              });
            }
          } else if (s.type === 'scrap_launcher') {
            s.cooldown = Math.max(0, s.cooldown - dt);
            if (s.powered) {
              const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
              const hasTarget = w.zombies.some(
                (z) => z.col === s.col && z.y < center.y + 18 && z.y > -30
              );
              if (hasTarget && s.cooldown <= 0) {
                s.cooldown = def.fireInterval;
                s.recoil = 1;
                gameAudio.playShoot();
                w.projectiles.push({
                  id: makeId('prj'),
                  col: s.col,
                  x: center.x,
                  y: center.y - 34,
                  vy: -430,
                  damage: def.damage,
                  spin: 0,
                });
              }
            }
          }
        }

        // Ball projectiles update
        const remainingProjectiles: ProjectileEntity[] = [];
        for (const p of w.projectiles) {
          p.y += p.vy * dt;
          p.spin += dt * 16;

          const hitZombie = w.zombies.find(
            (z) => z.col === p.col && Math.abs(z.y - p.y) < 26
          );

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
          } else if (p.y > -40) {
            remainingProjectiles.push(p);
          }
        }
        w.projectiles = remainingProjectiles;

        // Zombies update
        let houseAttackers = 0;
        const aliveZombies: ZombieEntity[] = [];

        for (const z of w.zombies) {
          z.hitFlash = Math.max(0, z.hitFlash - dt * 5);

          if (z.hp <= 0) {
            w.stats.zombiesDefeated += 1;
            gameAudio.playZombieDefeat();
            const zDef = ZOMBIE_CATALOG.common;
            const totalDrop =
              zDef.scrapMin +
              Math.floor(Math.random() * (zDef.scrapMax - zDef.scrapMin + 1));
            const laneX = getCellCenter(FRONT_YARD_CONFIG, 0, z.col).x;
            const dropY = Math.max(115, Math.min(725, z.y));

            const split = 2;
            for (let i = 0; i < split; i++) {
              const partAmount =
                i === 0 ? Math.ceil(totalDrop / split) : Math.floor(totalDrop / split);
              const kind =
                SCRAP_LOOT_KINDS[Math.floor(Math.random() * SCRAP_LOOT_KINDS.length)];
              w.loot.push({
                id: makeId('loot'),
                x: laneX + (i === 0 ? -16 : 16),
                y: dropY - 12,
                targetY: dropY + (i === 0 ? 4 : 12),
                vy: -75,
                amount: partAmount,
                kind,
                bobPhase: Math.random() * Math.PI * 2,
                createdAt: w.time,
              });
            }

            w.effects.push({
              id: makeId('fx'),
              x: laneX,
              y: dropY - 12,
              vy: -18,
              life: 0.5,
              maxLife: 0.5,
              kind: 'dust',
              color: '#FFFFFF',
            });
            continue;
          }

          const zDef = ZOMBIE_CATALOG.common;
          const blocking = w.structures.find((s) => {
            if (s.col !== z.col) return false;
            const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
            return z.y >= center.y - 44 && z.y <= center.y + 20;
          });

          if (blocking) {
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
            z.attackSwing = 0;
            z.y += z.speed * dt;
            z.walkPhase += dt * 7;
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
              color: '#E2E8F0',
            });
          }
          w.structures = w.structures.filter((s) => s.hp > 0);
        }

        // Slow passive regeneration when house is safe
        w.houseUnderAttack = houseAttackers > 0;
        if (!w.houseUnderAttack && w.houseHp > 0 && w.houseHp < HOUSE_MAX_HP) {
          w.houseHp = Math.min(HOUSE_MAX_HP, w.houseHp + HOUSE_PASSIVE_REGEN * dt);
        }

        // Permadeath
        if (w.houseHp <= 0) {
          w.houseHp = 0;
          try {
            localStorage.removeItem(SAVE_STORAGE_KEY);
          } catch {
            // Ignore
          }
          gameAudio.playGameOver();
          setSelectedTool(null);
          setActiveMinigame(null);
          setGameOverStats({ ...w.stats });
          syncHudFromWorld();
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
      }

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
          });
        }
      }

      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.1) {
        hudSyncAcc = 0;
        syncHudFromWorld();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [spawnZombieWave, syncHudFromWorld]);

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#59AE41]">
      <TopHud
        energy={hudState.energy}
        energyGen={hudState.energyGen}
        energyUpkeep={hudState.energyUpkeep}
        hasUnpowered={hudState.hasUnpowered}
        scrap={hudState.scrap}
        houseHp={hudState.houseHp}
        houseUnderAttack={hudState.houseUnderAttack}
        day={hudState.day}
        elapsedSeconds={hudState.elapsedSeconds}
        muted={muted}
        justSaved={justSaved}
        onSave={handleSave}
        onReset={handleReset}
        onToggleMute={handleToggleMute}
      />

      <main
        ref={stageRef}
        className="flex-1 min-h-0 flex items-center justify-center bg-[#5EB647] p-1.5 sm:p-2.5 overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          style={{
            width: `${canvasCssSize.w}px`,
            height: `${canvasCssSize.h}px`,
            cursor: cursorStyle,
          }}
          className="rounded-xl sm:rounded-2xl shadow-xl border-2 border-[#263325]/25 bg-[#7CD855] touch-manipulation"
        />
      </main>

      <Workbench
        selectedTool={selectedTool}
        scrap={hudState.scrap}
        buildBusy={hudState.buildBusy}
        onSelectTool={(tool) => {
          gameAudio.playSelect();
          setSelectedTool(tool);
        }}
        onCancelAction={handleCancelAction}
      />

      {activeMinigame && (
        <AssemblyMinigameModal
          request={activeMinigame}
          onComplete={handleMinigameComplete}
        />
      )}

      {gameOverStats && (
        <GameOverModal stats={gameOverStats} onRestart={handleReset} />
      )}
    </div>
  );
}
