import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FRONT_YARD_CONFIG,
  HOUSE_MAX_HP,
  SCAVENGE_DURATION,
  STRUCTURE_CATALOG,
  getCellCenter,
} from './catalog';
import { getDayCycleInfo } from './dayCycle';
import { getWeaponMaxRangePx } from './targeting';
import {
  FloatingEffect,
  LootEntity,
  ProjectileEntity,
  ScavengeSpot,
  StructureEntity,
  SurvivorState,
  WeaponTargetingConfig,
  WorkbenchTool,
  ZombieEntity,
} from './types';

export interface RenderContextState {
  time: number;
  cycleElapsed: number;
  houseHp: number;
  energy: number;
  scrap: number;
  structures: StructureEntity[];
  zombies: ZombieEntity[];
  projectiles: ProjectileEntity[];
  loot: LootEntity[];
  scavengeSpots: ScavengeSpot[];
  effects: FloatingEffect[];
  survivor: SurvivorState;
  selectedTool: WorkbenchTool;
  hoveredCell: { row: number; col: number } | null;
  hoveredLootId: string | null;
  hoveredStructureId: string | null;
  hoveredZombieId: string | null;
  hoveredSpotId: string | null;
  houseAttackFlash: number;
  hordeWarningTimer: number;
  hordeWarningDuration: number;
}

const INK = '#1B241B';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTopStreetAndGate(ctx: CanvasRenderingContext2D) {
  const { gridX, cols, cellW } = FRONT_YARD_CONFIG;
  const yardRight = gridX + cols * cellW;

  // Weathered asphalt street
  ctx.fillStyle = '#798488';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 46);

  // Subtle asphalt cracks
  ctx.strokeStyle = '#5D676B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(140, 8);
  ctx.lineTo(162, 24);
  ctx.lineTo(154, 38);
  ctx.moveTo(560, 12);
  ctx.lineTo(542, 32);
  ctx.stroke();

  // Faded ochre street dashes
  ctx.fillStyle = '#C9B068';
  for (let sx = 18; sx < CANVAS_WIDTH; sx += 66) {
    roundRectPath(ctx, sx, 19, 34, 6, 3);
    ctx.fill();
  }

  // Weathered stone sidewalk
  ctx.fillStyle = '#CCC2AB';
  ctx.fillRect(0, 46, CANVAS_WIDTH, 46);

  ctx.fillStyle = '#B8AD94';
  ctx.fillRect(0, 44, CANVAS_WIDTH, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(CANVAS_WIDTH, 46);
  ctx.stroke();

  ctx.strokeStyle = '#B2A78D';
  ctx.lineWidth = 2;
  for (let sx = 64; sx < CANVAS_WIDTH; sx += 76) {
    ctx.beginPath();
    ctx.moveTo(sx, 50);
    ctx.lineTo(sx, 92);
    ctx.stroke();
  }

  // Dark olive front hedges flanking gate
  ctx.fillStyle = '#38522E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  roundRectPath(ctx, 16, 84, gridX - 20, 18, 6);
  ctx.fill();
  ctx.stroke();

  roundRectPath(ctx, yardRight + 4, 84, CANVAS_WIDTH - yardRight - 20, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Timber gate posts
  ctx.fillStyle = '#8C6239';
  roundRectPath(ctx, gridX - 10, 81, 14, 22, 4);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, yardRight - 4, 81, 14, 22, 4);
  ctx.fill();
  ctx.stroke();

  // Worn wooden/iron gate doors swung open
  ctx.fillStyle = '#A89F8D';
  ctx.save();
  ctx.translate(gridX + 2, 92);
  ctx.rotate(-0.42);
  roundRectPath(ctx, 0, -4, 42, 8, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(yardRight - 2, 92);
  ctx.rotate(0.42);
  roundRectPath(ctx, -42, -4, 42, 8, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCorridorsAndFrontYard(ctx: CanvasRenderingContext2D) {
  const { gridX, gridY, cols, rows, cellW, cellH } = FRONT_YARD_CONFIG;
  const yardWidth = cols * cellW;
  const yardHeight = rows * cellH;
  const yardRight = gridX + yardWidth;

  // Natural sober turf base
  ctx.fillStyle = '#567541';
  ctx.fillRect(62, 92, CANVAS_WIDTH - 124, 710);

  // Outer perimeter hedges
  ctx.fillStyle = '#344B2B';
  ctx.fillRect(0, 92, 16, CANVAS_HEIGHT - 92);
  ctx.fillRect(CANVAS_WIDTH - 16, 92, 16, CANVAS_HEIGHT - 92);

  // Narrow Left & Right Side Corridors reserved for future expansions
  ctx.fillStyle = '#BEB49C';
  ctx.fillRect(16, 92, 46, CANVAS_HEIGHT - 92);
  ctx.fillRect(CANVAS_WIDTH - 62, 92, 46, CANVAS_HEIGHT - 92);

  ctx.strokeStyle = '#A69C85';
  ctx.lineWidth = 1.8;
  for (let y = 120; y < CANVAS_HEIGHT; y += 48) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(62, y);
    ctx.moveTo(CANVAS_WIDTH - 62, y);
    ctx.lineTo(CANVAS_WIDTH - 16, y);
    ctx.stroke();
  }

  // Side corridor inner curbs
  ctx.fillStyle = '#A89F89';
  ctx.fillRect(62, 92, 9, 652);
  ctx.fillRect(CANVAS_WIDTH - 71, 92, 9, 652);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(16, 92);
  ctx.lineTo(16, CANVAS_HEIGHT);
  ctx.moveTo(62, 92);
  ctx.lineTo(62, 744);
  ctx.moveTo(71, 92);
  ctx.lineTo(71, 744);
  ctx.moveTo(CANVAS_WIDTH - 16, 92);
  ctx.lineTo(CANVAS_WIDTH - 16, CANVAS_HEIGHT);
  ctx.moveTo(CANVAS_WIDTH - 62, 92);
  ctx.lineTo(CANVAS_WIDTH - 62, 744);
  ctx.moveTo(CANVAS_WIDTH - 71, 92);
  ctx.lineTo(CANVAS_WIDTH - 71, 744);
  ctx.stroke();

  // Entry stone apron at top of yard
  ctx.fillStyle = '#C9BFA8';
  ctx.fillRect(gridX, 92, yardWidth, 26);

  // Subtle natural turf variation (no loud arcade stripes)
  for (let c = 0; c < cols; c++) {
    const colX = gridX + c * cellW;
    ctx.fillStyle = c % 2 === 0 ? '#5D7D47' : '#567541';
    ctx.fillRect(colX, gridY, cellW, yardHeight);
  }

  // Worn dirt patches, soil scuffs, and natural grass blades for gritty survival grounding
  const dirtPatches = [
    { x: 210, y: 185, rx: 34, ry: 18 },
    { x: 485, y: 270, rx: 42, ry: 22 },
    { x: 340, y: 460, rx: 38, ry: 20 },
    { x: 615, y: 540, rx: 35, ry: 18 },
    { x: 175, y: 650, rx: 40, ry: 20 },
    { x: 420, y: 695, rx: 52, ry: 20 },
  ];
  for (const dp of dirtPatches) {
    ctx.fillStyle = 'rgba(110, 92, 65, 0.36)';
    ctx.beginPath();
    ctx.ellipse(dp.x, dp.y, dp.rx, dp.ry, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle weathered grass tufts
  ctx.strokeStyle = '#435E32';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let c = 0; c < cols; c++) {
    const colX = gridX + c * cellW;
    for (let gy = gridY + 34; gy < gridY + yardHeight - 20; gy += 124) {
      const gx = colX + 26 + ((c * 37 + gy) % 52);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy - 6);
      ctx.moveTo(gx + 3, gy);
      ctx.lineTo(gx + 6, gy - 5);
      ctx.stroke();
    }
  }

  // Thin grass shoulder between side curbs and playable yard
  ctx.fillStyle = '#4F6C3C';
  ctx.fillRect(71, 92, gridX - 71, yardHeight + 26);
  ctx.fillRect(yardRight, 92, CANVAS_WIDTH - 71 - yardRight, yardHeight + 26);
}

function drawScavengeSpots(
  ctx: CanvasRenderingContext2D,
  spots: ScavengeSpot[],
  hoveredSpotId: string | null,
  survivor: SurvivorState,
  time: number
) {
  for (const spot of spots) {
    const ready = spot.cooldown <= 0 && survivor.retreatTimer <= 0;
    const isHovered = hoveredSpotId === spot.id;
    const activeScavenge =
      survivor.task?.kind === 'scavenge' && survivor.task.spotId === spot.id;

    ctx.save();
    ctx.translate(spot.x, spot.y);

    if (ready) {
      const haloR = isHovered ? 27 : 22 + Math.sin(time * 3.5) * 1.8;
      ctx.fillStyle = isHovered ? 'rgba(226, 232, 240, 0.45)' : 'rgba(226, 232, 240, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.55;
    }

    if (isHovered && ready) {
      ctx.scale(1.08, 1.08);
    }

    if (spot.kind === 'crate') {
      ctx.fillStyle = '#8C6239';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, -16, -16, 32, 32, 4);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#5E4023';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(12, 12);
      ctx.moveTo(12, -12);
      ctx.lineTo(-12, 12);
      ctx.stroke();
    } else if (spot.kind === 'bush') {
      ctx.fillStyle = '#36522C';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-6, -4, 13, 0, Math.PI * 2);
      ctx.arc(7, -2, 12, 0, Math.PI * 2);
      ctx.arc(0, 7, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4B6F3E';
      ctx.beginPath();
      ctx.arc(-2, -2, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      roundRectPath(ctx, -5, -4, 10, 8, 2);
      ctx.fill();
      ctx.stroke();
    }

    if (ready && !activeScavenge) {
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(13, -13, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (activeScavenge && survivor.task?.kind === 'scavenge') {
      const ratio = Math.min(1, survivor.task.progress / SCAVENGE_DURATION);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawHouseTopDown(
  ctx: CanvasRenderingContext2D,
  houseHp: number,
  attackFlash: number,
  time: number
) {
  const hpRatio = Math.max(0, houseHp / HOUSE_MAX_HP);
  const shakeY = attackFlash > 0 ? Math.sin(time * 55) * 3 * attackFlash : 0;
  const centerX = CANVAS_WIDTH / 2;

  ctx.save();
  ctx.translate(0, shakeY);

  // Weathered concrete porch
  ctx.fillStyle = '#CFC4AC';
  ctx.fillRect(62, 742, CANVAS_WIDTH - 124, 68);

  ctx.strokeStyle = '#B4A991';
  ctx.lineWidth = 2;
  for (let px = 100; px < CANVAS_WIDTH - 80; px += 68) {
    ctx.beginPath();
    ctx.moveTo(px, 742);
    ctx.lineTo(px, 808);
    ctx.stroke();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(62, 742);
  ctx.lineTo(CANVAS_WIDTH - 62, 742);
  ctx.stroke();

  // Sandbags / weathered planters flanking porch
  const drawSandbagCluster = (px: number, py: number) => {
    ctx.fillStyle = '#9C8D70';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRectPath(ctx, px - 16, py - 9, 32, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, py - 9);
    ctx.lineTo(px, py + 9);
    ctx.stroke();
  };
  drawSandbagCluster(centerX - 82, 792);
  drawSandbagCluster(centerX + 82, 792);

  // Heavy nailed timber barricades along porch front
  ctx.fillStyle = '#8C6239';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  roundRectPath(ctx, 114, 793, 150, 13, 3);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, CANVAS_WIDTH - 264, 793, 150, 13, 3);
  ctx.fill();
  ctx.stroke();

  // Top-down Reinforced Front Doorway & Threshold
  ctx.fillStyle = '#33637A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, centerX - 44, 784, 88, 22, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7C5836';
  roundRectPath(ctx, centerX - 28, 766, 56, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#A68B67';
  ctx.fillRect(centerX - 20, 771, 40, 8);

  // Weathered Terracotta Roof Eaves
  ctx.fillStyle = '#9C4939';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRectPath(ctx, 62, 806, CANVAS_WIDTH - 124, 124, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#7D372A';
  ctx.lineWidth = 2.2;
  for (let rx = 96; rx < CANVAS_WIDTH - 88; rx += 34) {
    ctx.beginPath();
    ctx.moveTo(rx, 808);
    ctx.lineTo(rx, 918);
    ctx.stroke();
  }

  ctx.fillStyle = '#7A3529';
  ctx.fillRect(64, 882, CANVAS_WIDTH - 128, 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(64, 882, CANVAS_WIDTH - 128, 10);

  // Sooty brick chimney top
  ctx.fillStyle = '#7E4134';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, CANVAS_WIDTH - 184, 834, 46, 38, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2F363B';
  roundRectPath(ctx, CANVAS_WIDTH - 173, 844, 24, 18, 2);
  ctx.fill();
  ctx.stroke();

  if (hpRatio < 0.75) {
    ctx.strokeStyle = '#3F2E21';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(centerX - 30, 806);
    ctx.lineTo(centerX - 14, 824);
    ctx.lineTo(centerX - 22, 842);
    ctx.stroke();
  }
  if (hpRatio < 0.45) {
    ctx.strokeStyle = '#2A1D14';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(210, 784);
    ctx.lineTo(230, 808);
    ctx.lineTo(218, 832);
    ctx.moveTo(575, 790);
    ctx.lineTo(560, 820);
    ctx.stroke();
  }

  if (attackFlash > 0) {
    ctx.fillStyle = `rgba(220, 38, 38, ${0.28 * attackFlash})`;
    roundRectPath(ctx, 62, 780, CANVAS_WIDTH - 124, 140, 8);
    ctx.fill();
  }

  ctx.restore();
}

function drawGridOverlay(ctx: CanvasRenderingContext2D, state: RenderContextState) {
  const { selectedTool, hoveredCell, structures, scrap } = state;
  if (!selectedTool) return;

  const { rows, cols, gridX, gridY, cellW, cellH } = FRONT_YARD_CONFIG;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = gridX + c * cellW;
      const cy = gridY + r * cellH;
      const occupied = structures.find((s) => s.row === r && s.col === c);
      const isHovered = hoveredCell?.row === r && hoveredCell?.col === c;

      ctx.save();
      roundRectPath(ctx, cx + 5, cy + 5, cellW - 10, cellH - 10, 10);

      if (selectedTool === 'dismantle') {
        if (occupied) {
          ctx.fillStyle = isHovered ? 'rgba(220, 38, 38, 0.36)' : 'rgba(220, 38, 38, 0.14)';
          ctx.strokeStyle = isHovered ? '#DC2626' : 'rgba(220, 38, 38, 0.7)';
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        }
      } else {
        const def = STRUCTURE_CATALOG[selectedTool];
        const canAfford = scrap >= def.scrapCost;
        const valid = !occupied && canAfford;

        if (isHovered) {
          ctx.fillStyle = valid ? 'rgba(255, 255, 255, 0.28)' : 'rgba(220, 38, 38, 0.25)';
          ctx.strokeStyle = valid ? '#F8FAFC' : '#EF4444';
        } else {
          ctx.fillStyle = occupied ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255, 255, 255, 0.1)';
          ctx.strokeStyle = 'rgba(241, 245, 249, 0.5)';
        }
      }

      ctx.lineWidth = isHovered ? 2.6 : 1.6;
      if (!isHovered) {
        ctx.setLineDash([6, 5]);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (isHovered && selectedTool !== 'dismantle' && !occupied) {
        const center = getCellCenter(FRONT_YARD_CONFIG, r, c);
        const def = STRUCTURE_CATALOG[selectedTool];
        if (!def) continue;
        if (def.targeting) {
          drawTargetingArc(ctx, center.x, center.y, def.targeting);
        }
        ctx.save();
        ctx.globalAlpha = 0.55;
        if (selectedTool === 'solar_panel') {
          drawSolarPanelTopDown(ctx, center.x, center.y, state.time, 0, 'perfect');
        } else {
          drawBallLauncherTopDown(
            ctx,
            center.x,
            center.y,
            state.time,
            -Math.PI / 2,
            0,
            true,
            'perfect'
          );
        }
        ctx.restore();
      }
    }
  }
}

function drawTargetingArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targeting: WeaponTargetingConfig
) {
  const maxRange = getWeaponMaxRangePx(targeting, FRONT_YARD_CONFIG);
  ctx.save();
  ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);

  if (targeting.pattern === 'cone-frontal-curto') {
    const startA = -Math.PI / 2 - targeting.halfAngleRad;
    const endA = -Math.PI / 2 + targeting.halfAngleRad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, maxRange, startA, endA);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (targeting.pattern === 'linha-reta-longa') {
    const halfW = FRONT_YARD_CONFIG.cellW * 0.44;
    ctx.beginPath();
    ctx.rect(x - halfW, y - maxRange, halfW * 2, maxRange);
    ctx.fill();
    ctx.stroke();
  } else if (targeting.pattern === 'disparo-lateral') {
    const halfH = FRONT_YARD_CONFIG.cellH * 0.7;
    ctx.beginPath();
    ctx.rect(x - maxRange, y - halfH, maxRange * 2, halfH * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSolarPanelTopDown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  hitFlash: number,
  quality: 'perfect' | 'rough',
  solarMultiplier = 1
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(16, 22, 17, 0.3)';
  roundRectPath(ctx, -30, -23, 62, 50, 8);
  ctx.fill();

  if (quality === 'rough') {
    ctx.rotate(0.08);
  }

  const activeSolar = solarMultiplier > 0.12;
  const coilGlow = activeSolar ? (0.45 + Math.sin(time * 4) * 0.3) * solarMultiplier : 0.08;
  ctx.fillStyle = activeSolar ? '#D97706' : '#785B3A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -11, 17, 22, 11, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = activeSolar ? `rgba(253, 224, 71, ${coilGlow})` : '#475569';
  ctx.beginPath();
  ctx.arc(0, 22.5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hitFlash > 0 ? '#FCA5A5' : '#BAC4CE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, -31, -25, 62, 46, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = activeSolar ? '#1E3A8A' : '#172554';
  roundRectPath(ctx, -26, -20, 52, 36, 3);
  ctx.fill();

  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-9, -20);
  ctx.lineTo(-9, 16);
  ctx.moveTo(9, -20);
  ctx.lineTo(9, 16);
  ctx.moveTo(-26, -2);
  ctx.lineTo(26, -2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.moveTo(-22, -19);
  ctx.lineTo(-7, -19);
  ctx.lineTo(-18, 15);
  ctx.lineTo(-26, 15);
  ctx.closePath();
  ctx.fill();

  if (quality === 'perfect') {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(23, -17, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawBallLauncherTopDown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  aimAngle: number,
  recoil: number,
  powered: boolean,
  quality: 'perfect' | 'rough',
  hitFlash = 0
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(16, 22, 17, 0.32)';
  ctx.beginPath();
  ctx.arc(2, 4, 29, 0, Math.PI * 2);
  ctx.fill();

  // Rugged steel/slate mounting base
  ctx.fillStyle = '#3E5669';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -24, -22, 48, 44, 11);
  ctx.fill();
  ctx.stroke();

  // Rotating turret rotated toward aimAngle (aimAngle = -PI/2 is straight UP)
  ctx.save();
  ctx.rotate(aimAngle + Math.PI / 2);
  ctx.translate(0, recoil * 8);
  if (quality === 'rough') {
    ctx.rotate(-0.07);
  }

  // Heavy dark barrel
  ctx.fillStyle = '#334155';
  roundRectPath(ctx, -10, -35, 20, 15, 4);
  ctx.fill();
  ctx.stroke();

  // Weathered rust-orange turret housing
  ctx.fillStyle = hitFlash > 0 ? '#FCA5A5' : powered ? '#C2592A' : '#786254';
  roundRectPath(ctx, -16, -24, 32, 42, 9);
  ctx.fill();
  ctx.stroke();

  // Loaded improvised heavy ball in hopper
  ctx.fillStyle = '#9E3126';
  ctx.beginPath();
  ctx.arc(0, -4, 7.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D6C7A9';
  ctx.fillRect(-5.5, -5.5, 11, 3);

  // Side flywheel
  ctx.save();
  ctx.translate(14, 4);
  ctx.rotate(powered ? time * 3.8 : 0);
  ctx.fillStyle = powered ? '#D97706' : '#64748B';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Power LED
  const ledBlink = !powered && Math.sin(time * 10) > 0;
  ctx.fillStyle = powered ? '#22C55E' : ledBlink ? '#EF4444' : '#7F1D1D';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (quality === 'perfect') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-10, -14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function drawStructure(
  ctx: CanvasRenderingContext2D,
  s: StructureEntity,
  time: number,
  isHovered: boolean,
  selectedTool: WorkbenchTool,
  solarMultiplier: number
) {
  const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);

  ctx.save();
  const def = STRUCTURE_CATALOG[s.type];
  if (isHovered && !selectedTool && def?.targeting) {
    drawTargetingArc(ctx, center.x, center.y, def.targeting);
  }
  if (isHovered && !selectedTool && s.hp < s.maxHp) {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.25)';
    ctx.beginPath();
    ctx.arc(center.x, center.y, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  if (s.type === 'solar_panel') {
    drawSolarPanelTopDown(ctx, center.x, center.y, time, s.hitFlash, s.quality, solarMultiplier);
  } else {
    drawBallLauncherTopDown(
      ctx,
      center.x,
      center.y,
      time,
      s.aimAngle,
      s.recoil,
      s.powered,
      s.quality,
      s.hitFlash
    );
  }

  if (s.hp < s.maxHp) {
    const ratio = Math.max(0, s.hp / s.maxHp);
    const barW = 48;
    const bx = center.x - barW / 2;
    const by = center.y - 40;
    ctx.fillStyle = 'rgba(241, 237, 228, 0.92)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, bx, by, barW, 7, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ratio > 0.5 ? '#22C55E' : ratio > 0.25 ? '#F59E0B' : '#DC2626';
    roundRectPath(ctx, bx + 1.5, by + 1.5, Math.max(0, (barW - 3) * ratio), 4, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawOriginalZombieTopDown(
  ctx: CanvasRenderingContext2D,
  z: ZombieEntity,
  isTargeted: boolean,
  isHovered: boolean
) {
  const isBrute = z.type === 'brute';
  const scale = isBrute ? 1.3 : 1;
  const facing = Number.isFinite(z.facingAngle) ? z.facingAngle : Math.PI / 2;
  const facingRot = facing - Math.PI / 2;
  const swayX = Math.sin(z.walkPhase) * (isBrute ? 1.8 : 2.2);
  const staggerTilt = z.staggerTimer > 0 ? -0.18 : 0;
  const tilt = Math.sin(z.walkPhase) * (isBrute ? 0.06 : 0.08) + staggerTilt;
  const lungeDist = z.attackSwing > 0 ? Math.sin(z.attackSwing * Math.PI) * (isBrute ? 9 : 7) : 0;
  const lungeX = Math.cos(facing) * lungeDist;
  const lungeY = Math.sin(facing) * lungeDist;

  ctx.save();
  ctx.translate(z.x + swayX + lungeX, z.y + lungeY);

  if (isTargeted || isHovered) {
    ctx.strokeStyle = isTargeted ? '#DC2626' : 'rgba(241, 245, 249, 0.8)';
    ctx.lineWidth = isBrute ? 2.8 : 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 2, isBrute ? 32 : 25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = isBrute ? 'rgba(12, 18, 13, 0.36)' : 'rgba(16, 22, 17, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 20 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(facingRot + tilt);
  if (isBrute) {
    ctx.scale(scale, scale);
  }

  const skinColor =
    z.hitFlash > 0 ? '#FCA5A5' : isBrute ? '#5E7F52' : '#769D63';
  const jacketColor =
    z.hitFlash > 0 ? '#F87171' : isBrute ? '#4A2B29' : '#7C4B42';

  const armReach = Math.sin(z.walkPhase * 1.1) * 3;
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = isBrute ? 2.3 : 2.4;

  if (isBrute) {
    // Thicker muscular arms reaching forward
    roundRectPath(ctx, -21, 3 + armReach, 10, 22, 4.5);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 11, 3 - armReach, 10, 22, 4.5);
    ctx.fill();
    ctx.stroke();

    // Heavy broad coat shoulders with torn collar accents
    ctx.fillStyle = jacketColor;
    roundRectPath(ctx, -22, -13, 44, 24, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = z.hitFlash > 0 ? '#EF4444' : '#311C1B';
    roundRectPath(ctx, -18, -10, 12, 15, 4);
    ctx.fill();
    roundRectPath(ctx, 6, -10, 12, 15, 4);
    ctx.fill();
  } else {
    roundRectPath(ctx, -18, 4 + armReach, 8, 20, 4);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 10, 4 - armReach, 8, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Tattered survival shirt shoulders
    ctx.fillStyle = jacketColor;
    roundRectPath(ctx, -19, -11, 38, 22, 9);
    ctx.fill();
    ctx.stroke();
  }

  // Bare original zombie head (NO hat, NO helmet, NO object on head)
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(0, 0, isBrute ? 15.5 : 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isBrute) {
    // Pronounced scarred brow & wild hair tufts (100% bare head, no headgear)
    ctx.strokeStyle = '#364E2D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, 2.5);
    ctx.lineTo(-2, 4);
    ctx.moveTo(7, 2.5);
    ctx.lineTo(2, 4);
    ctx.stroke();
  }

  ctx.fillStyle = isBrute ? '#FEF08A' : '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = isBrute ? 2.1 : 2.4;
  ctx.beginPath();
  ctx.arc(-5, 6.5, isBrute ? 4.2 : 4, 0, Math.PI * 2);
  ctx.arc(5, 7, isBrute ? 3.8 : 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5, 7.6, 1.7, 0, Math.PI * 2);
  ctx.arc(5, 8, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isBrute ? '#1F2D14' : '#283618';
  ctx.lineWidth = isBrute ? 2.5 : 2.2;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-6.5, -13.5);
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -15.5);
  ctx.moveTo(4, -8);
  ctx.lineTo(6.5, -13.5);
  if (isBrute) {
    ctx.moveTo(-8, -5);
    ctx.lineTo(-11.5, -9.5);
    ctx.moveTo(8, -5);
    ctx.lineTo(11.5, -9.5);
  }
  ctx.stroke();

  ctx.restore();

  if (z.hp < z.maxHp) {
    const ratio = Math.max(0, z.hp / z.maxHp);
    const barW = isBrute ? 52 : 40;
    const barY = isBrute ? -37 : -29;
    ctx.fillStyle = 'rgba(241, 237, 228, 0.92)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -barW / 2, barY, barW, isBrute ? 7 : 6, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isBrute ? '#EA580C' : '#DC2626';
    roundRectPath(
      ctx,
      -barW / 2 + 1.2,
      barY + 1.2,
      Math.max(0, (barW - 2.4) * ratio),
      isBrute ? 4.6 : 3.6,
      2
    );
    ctx.fill();
  }

  ctx.restore();
}

function drawSurvivorTopDown(ctx: CanvasRenderingContext2D, s: SurvivorState, time: number) {
  if (s.retreatTimer > 0) return;

  const stepOffset = s.moving ? Math.sin(s.walkPhase) * 2.5 : 0;

  ctx.save();
  ctx.translate(s.x, s.y);

  ctx.fillStyle = 'rgba(16, 22, 17, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 19, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(s.angle);

  if (s.meleeSwing > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(248, 250, 252, ${0.8 * s.meleeSwing})`;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(10, 0, 25, -1.0, 1.0);
    ctx.stroke();
    ctx.restore();
  }

  // Canvas survival backpack
  ctx.fillStyle = '#785A3C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -19, -11, 11, 22, 4);
  ctx.fill();
  ctx.stroke();

  // Tactical olive-slate vest
  ctx.fillStyle = s.hurtFlash > 0 ? '#EF4444' : '#35605A';
  roundRectPath(ctx, -10, -18, 20, 36, 9);
  ctx.fill();
  ctx.stroke();

  // Improvised heavy pipe wrench / crowbar
  ctx.save();
  ctx.translate(4, 13);
  const swingAngle =
    s.meleeSwing > 0
      ? -1.2 + (1 - s.meleeSwing) * 2.2
      : s.working
      ? Math.sin(time * 18) * 0.55
      : stepOffset * 0.08;
  ctx.rotate(swingAngle);
  ctx.fillStyle = '#E7C1A0';
  roundRectPath(ctx, -2, -4, 15, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  roundRectPath(ctx, 10, -9, 6, 18, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#E7C1A0';
  roundRectPath(ctx, -2, -19, 13, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E7C1A0';
  ctx.beginPath();
  ctx.arc(2, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4A3121';
  ctx.beginPath();
  ctx.arc(0, 0, 13, Math.PI * 0.55, Math.PI * 1.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tactical amber-brass goggles
  ctx.fillStyle = '#B47B2B';
  roundRectPath(ctx, 4, -9.5, 7, 19, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#93C5FD';
  ctx.fillRect(6, -7.5, 3.5, 5.5);
  ctx.fillRect(6, 2, 3.5, 5.5);

  ctx.restore();

  // Mini HP bar above survivor when wounded
  if (s.hp < s.maxHp) {
    const ratio = Math.max(0, s.hp / s.maxHp);
    const barW = 40;
    ctx.fillStyle = 'rgba(241, 237, 228, 0.92)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -barW / 2, -28, barW, 6, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ratio > 0.45 ? '#10B981' : '#EF4444';
    roundRectPath(ctx, -barW / 2 + 1.2, -26.8, Math.max(0, (barW - 2.4) * ratio), 3.6, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBallProjectile(ctx: CanvasRenderingContext2D, p: ProjectileEntity) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.spin);

  ctx.fillStyle = '#9E3126';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D6C7A9';
  ctx.fillRect(-6.5, -2, 13, 4);

  ctx.restore();
}

function drawMetallicScrapLoot(
  ctx: CanvasRenderingContext2D,
  item: LootEntity,
  isHovered: boolean,
  time: number,
  nightFactor: number
) {
  const bob = Math.sin(time * 3.8 + item.bobPhase) * 2;

  ctx.save();
  ctx.translate(item.x, item.y + bob);

  const ringR = isHovered ? 24 : 19 + Math.sin(time * 4.5 + item.bobPhase) * 1.8;
  ctx.fillStyle = isHovered
    ? 'rgba(248, 250, 252, 0.62)'
    : `rgba(226, 232, 240, ${0.34 + nightFactor * 0.2})`;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isHovered
    ? 'rgba(248, 250, 252, 0.9)'
    : `rgba(241, 245, 249, ${0.45 + nightFactor * 0.25})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, ringR - 2, 0, Math.PI * 2);
  ctx.stroke();

  if (isHovered) {
    ctx.scale(1.16, 1.16);
  }

  ctx.fillStyle = 'rgba(16, 22, 17, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (item.kind === 'bolt') {
    ctx.save();
    ctx.rotate(-0.45);
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -4, -12, 8, 24, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    roundRectPath(ctx, -8, -14, 16, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8F5129';
    roundRectPath(ctx, -7, 2, 14, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (item.kind === 'spring') {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -13, -10, 26, 20, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(-8, -5, 2, 0, Math.PI * 2);
    ctx.arc(8, 5, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.lineTo(-3, -5);
    ctx.lineTo(1, 4);
    ctx.lineTo(5, -5);
    ctx.lineTo(8, 4);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a1 = (i / 8) * Math.PI * 2;
      const a2 = ((i + 0.45) / 8) * Math.PI * 2;
      const rOut = 14;
      const rIn = 10;
      if (i === 0) ctx.moveTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      else ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8F5129';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawBlueprintTask(ctx: CanvasRenderingContext2D, survivor: SurvivorState, time: number) {
  if (!survivor.task || survivor.retreatTimer > 0) return;

  if (survivor.task.kind === 'move') {
    const pulse = 10 + Math.sin(time * 9) * 2.5;
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(survivor.task.x, survivor.task.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.5)';
    ctx.beginPath();
    ctx.arc(survivor.task.x, survivor.task.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (survivor.task.kind !== 'build' && survivor.task.kind !== 'repair') return;

  const center = getCellCenter(FRONT_YARD_CONFIG, survivor.task.row, survivor.task.col);
  const pulse = 0.5 + Math.sin(time * 8) * 0.25;

  ctx.save();
  ctx.strokeStyle = `rgba(56, 189, 248, ${pulse + 0.2})`;
  ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.2})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  roundRectPath(ctx, center.x - 38, center.y - 34, 76, 68, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: FloatingEffect[]) {
  for (const fx of effects) {
    const alpha = Math.max(0, fx.life / fx.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.label) {
      ctx.font = '700 15px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#141B15';
      ctx.lineWidth = 3.5;
      ctx.strokeText(fx.label, fx.x, fx.y);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.label, fx.x, fx.y);
    } else {
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 4 + (1 - alpha) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawDayNightAtmosphere(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  nightFactor: number,
  morningWarmth: number,
  duskWarmth: number
) {
  if (morningWarmth > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 232, 180, ${0.14 * morningWarmth})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  if (duskWarmth > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(232, 118, 58, ${0.16 * duskWarmth})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  if (nightFactor > 0.01) {
    ctx.save();
    // Cool nocturnal shadow wash — dark & tense while keeping all units readable
    ctx.fillStyle = `rgba(12, 20, 42, ${0.44 * nightFactor})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle warm house porch lantern spill
    const porchGrad = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      774,
      10,
      CANVAS_WIDTH / 2,
      755,
      165
    );
    porchGrad.addColorStop(0, `rgba(253, 224, 130, ${0.26 * nightFactor})`);
    porchGrad.addColorStop(1, 'rgba(253, 224, 130, 0)');
    ctx.fillStyle = porchGrad;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2, 755, 165, 0, Math.PI * 2);
    ctx.fill();

    // Survivor tactical light aura when outside in the yard
    if (state.survivor.retreatTimer <= 0) {
      const survGrad = ctx.createRadialGradient(
        state.survivor.x,
        state.survivor.y,
        6,
        state.survivor.x,
        state.survivor.y,
        95
      );
      survGrad.addColorStop(0, `rgba(254, 243, 199, ${0.22 * nightFactor})`);
      survGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = survGrad;
      ctx.beginPath();
      ctx.arc(state.survivor.x, state.survivor.y, 95, 0, Math.PI * 2);
      ctx.fill();
    }

    // Turret indicator glow in the dark
    for (const s of state.structures) {
      if (s.type === 'scrap_launcher') {
        const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);
        const ledColor = s.powered
          ? `rgba(34, 197, 94, ${0.24 * nightFactor})`
          : `rgba(239, 68, 68, ${0.24 * nightFactor})`;
        const g = ctx.createRadialGradient(center.x, center.y, 4, center.x, center.y, 46);
        g.addColorStop(0, ledColor);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(center.x, center.y, 46, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

function drawHordeArrivalWarning(
  ctx: CanvasRenderingContext2D,
  time: number,
  warningTimer: number,
  warningDuration: number
) {
  if (warningTimer <= 0 || warningDuration <= 0) return;

  const progress = 1 - Math.max(0, Math.min(1, warningTimer / warningDuration));
  const fadeIn = Math.min(1, progress / 0.14);
  const fadeOut = Math.min(1, warningTimer / 0.35);
  const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
  const pulse = 0.5 + 0.5 * Math.sin(time * 16);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Expanding soundwave arcs radiating downward from the top street gate
  const gateX = CANVAS_WIDTH / 2;
  const gateY = 46;
  for (let i = 0; i < 3; i++) {
    const wavePhase = (time * 1.45 + i * 0.33) % 1;
    const radius = 28 + wavePhase * 105;
    const waveAlpha = (1 - wavePhase) * 0.55;
    ctx.strokeStyle = `rgba(239, 68, 68, ${waveAlpha})`;
    ctx.lineWidth = 3 - wavePhase * 1.5;
    ctx.beginPath();
    ctx.arc(gateX, gateY, radius, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
  }

  // Subtle vibration ticks near the upper fence posts
  const jitter = Math.sin(time * 42) * 2.5;
  ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 + pulse * 0.35})`;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const sign of [-1, 1]) {
    const bx = gateX + sign * 86 + jitter * 0.5;
    ctx.beginPath();
    ctx.moveTo(bx, 56);
    ctx.lineTo(bx + sign * 10, 48);
    ctx.moveTo(bx + sign * 4, 66);
    ctx.lineTo(bx + sign * 15, 62);
    ctx.stroke();
  }

  // Compact high-contrast warning badge near the gate
  const bannerW = 266;
  const bannerH = 34;
  const bannerX = CANVAS_WIDTH / 2 - bannerW / 2 + jitter * 0.45;
  const bannerY = 74;

  ctx.fillStyle = `rgba(127, 29, 29, ${0.88 + pulse * 0.08})`;
  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 2;
  roundRectPath(ctx, bannerX, bannerY, bannerW, bannerH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 15px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#141B15';
  ctx.lineWidth = 3;
  const text = 'Barulho de horda chegando!';
  ctx.strokeText(text, CANVAS_WIDTH / 2 + jitter * 0.45, bannerY + bannerH / 2 + 1);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillText(text, CANVAS_WIDTH / 2 + jitter * 0.45, bannerY + bannerH / 2 + 1);

  ctx.restore();
}

export function renderGameScene(ctx: CanvasRenderingContext2D, state: RenderContextState) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const cycle = getDayCycleInfo(state.cycleElapsed);

  // Subtle camera vibration during the 2-3s horde arrival noise warning
  const hasHordeShake = state.hordeWarningTimer > 0;
  ctx.save();
  if (hasHordeShake) {
    const envelope = Math.sin(
      Math.min(1, state.hordeWarningTimer / Math.max(0.1, state.hordeWarningDuration)) * Math.PI
    );
    const thud = 0.55 + 0.45 * Math.sin(state.time * 18);
    const amp = (1.6 + envelope * 1.8) * thud;
    const shakeX = Math.sin(state.time * 53) * amp;
    const shakeY = Math.cos(state.time * 47) * amp * 0.75;
    ctx.translate(shakeX, shakeY);
  }

  drawCorridorsAndFrontYard(ctx);
  drawTopStreetAndGate(ctx);
  drawHouseTopDown(ctx, state.houseHp, state.houseAttackFlash, state.time);
  drawScavengeSpots(ctx, state.scavengeSpots, state.hoveredSpotId, state.survivor, state.time);
  drawGridOverlay(ctx, state);
  drawBlueprintTask(ctx, state.survivor, state.time);

  for (const s of state.structures) {
    drawStructure(
      ctx,
      s,
      state.time,
      state.hoveredStructureId === s.id,
      state.selectedTool,
      cycle.solarMultiplier
    );
  }

  for (const item of state.loot) {
    drawMetallicScrapLoot(
      ctx,
      item,
      state.hoveredLootId === item.id,
      state.time,
      cycle.nightFactor
    );
  }

  const targetedZombieId =
    state.survivor.task?.kind === 'attack' ? state.survivor.task.zombieId : null;
  const sortedZombies = [...state.zombies].sort((a, b) => a.y - b.y);
  for (const z of sortedZombies) {
    drawOriginalZombieTopDown(
      ctx,
      z,
      targetedZombieId === z.id,
      state.hoveredZombieId === z.id
    );
  }

  for (const p of state.projectiles) {
    drawBallProjectile(ctx, p);
  }

  drawSurvivorTopDown(ctx, state.survivor, state.time);
  drawDayNightAtmosphere(
    ctx,
    state,
    cycle.nightFactor,
    cycle.morningWarmth,
    cycle.duskWarmth
  );
  drawEffects(ctx, state.effects);
  drawHordeArrivalWarning(
    ctx,
    state.time,
    state.hordeWarningTimer,
    state.hordeWarningDuration
  );

  ctx.restore();
}
