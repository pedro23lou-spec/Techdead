import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FRONT_YARD_CONFIG,
  HOUSE_MAX_HP,
  SCAVENGE_DURATION,
  STRUCTURE_CATALOG,
  getCellCenter,
} from './catalog';
import {
  FloatingEffect,
  LootEntity,
  ProjectileEntity,
  ScavengeSpot,
  StructureEntity,
  SurvivorState,
  WorkbenchTool,
  ZombieEntity,
} from './types';

export interface RenderContextState {
  time: number;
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
}

const INK = '#263325';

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

  ctx.fillStyle = '#CFD8DC';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 46);

  ctx.fillStyle = '#FCD34D';
  for (let sx = 18; sx < CANVAS_WIDTH; sx += 66) {
    roundRectPath(ctx, sx, 19, 34, 6, 3);
    ctx.fill();
  }

  ctx.fillStyle = '#F4ECDA';
  ctx.fillRect(0, 46, CANVAS_WIDTH, 46);

  ctx.fillStyle = '#E2D6BC';
  ctx.fillRect(0, 44, CANVAS_WIDTH, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(CANVAS_WIDTH, 46);
  ctx.stroke();

  ctx.strokeStyle = '#DDD0B5';
  ctx.lineWidth = 2;
  for (let sx = 64; sx < CANVAS_WIDTH; sx += 76) {
    ctx.beginPath();
    ctx.moveTo(sx, 50);
    ctx.lineTo(sx, 92);
    ctx.stroke();
  }

  ctx.fillStyle = '#53B445';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  roundRectPath(ctx, 16, 84, gridX - 20, 18, 6);
  ctx.fill();
  ctx.stroke();

  roundRectPath(ctx, yardRight + 4, 84, CANVAS_WIDTH - yardRight - 20, 18, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D97706';
  roundRectPath(ctx, gridX - 10, 81, 14, 22, 4);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, yardRight - 4, 81, 14, 22, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5F7F0';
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

  ctx.fillStyle = '#7CD855';
  ctx.fillRect(62, 92, CANVAS_WIDTH - 124, 710);

  ctx.fillStyle = '#4CA93D';
  ctx.fillRect(0, 92, 16, CANVAS_HEIGHT - 92);
  ctx.fillRect(CANVAS_WIDTH - 16, 92, 16, CANVAS_HEIGHT - 92);

  // Narrow Left & Right Side Corridors reserved for future expansions
  ctx.fillStyle = '#EAE2CF';
  ctx.fillRect(16, 92, 46, CANVAS_HEIGHT - 92);
  ctx.fillRect(CANVAS_WIDTH - 62, 92, 46, CANVAS_HEIGHT - 92);

  ctx.strokeStyle = '#D5C9AE';
  ctx.lineWidth = 1.8;
  for (let y = 120; y < CANVAS_HEIGHT; y += 48) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(62, y);
    ctx.moveTo(CANVAS_WIDTH - 62, y);
    ctx.lineTo(CANVAS_WIDTH - 16, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#D9CEB4';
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

  ctx.fillStyle = '#F4ECDA';
  ctx.fillRect(gridX, 92, yardWidth, 26);

  for (let c = 0; c < cols; c++) {
    const colX = gridX + c * cellW;
    ctx.fillStyle = c % 2 === 0 ? '#87E15D' : '#73CF4C';
    ctx.fillRect(colX, gridY, cellW, yardHeight);

    ctx.strokeStyle = c % 2 === 0 ? '#68C241' : '#5AB735';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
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

  ctx.fillStyle = '#6AC445';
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
    const ready = spot.cooldown <= 0;
    const isHovered = hoveredSpotId === spot.id;
    const activeScavenge =
      survivor.task?.kind === 'scavenge' && survivor.task.spotId === spot.id;

    ctx.save();
    ctx.translate(spot.x, spot.y);

    if (ready) {
      const haloR = isHovered ? 28 : 23 + Math.sin(time * 4) * 2;
      ctx.fillStyle = isHovered ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.65;
    }

    if (isHovered && ready) {
      ctx.scale(1.1, 1.1);
    }

    if (spot.kind === 'crate') {
      ctx.fillStyle = '#C98A54';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, -16, -16, 32, 32, 5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#925B2F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(12, 12);
      ctx.moveTo(12, -12);
      ctx.lineTo(-12, 12);
      ctx.stroke();
    } else if (spot.kind === 'bush') {
      ctx.fillStyle = '#43A037';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-6, -4, 13, 0, Math.PI * 2);
      ctx.arc(7, -2, 12, 0, Math.PI * 2);
      ctx.arc(0, 7, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#6AE058';
      ctx.beginPath();
      ctx.arc(-2, -2, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      roundRectPath(ctx, -5, -4, 10, 8, 2);
      ctx.fill();
      ctx.stroke();
    }

    // Small ready glint dot
    if (ready && !activeScavenge) {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(13, -13, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Scavenging progress ring
    if (activeScavenge && survivor.task?.kind === 'scavenge') {
      const ratio = Math.min(1, survivor.task.progress / SCAVENGE_DURATION);
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 4;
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

  ctx.fillStyle = '#F4ECDA';
  ctx.fillRect(62, 742, CANVAS_WIDTH - 124, 68);

  ctx.strokeStyle = '#DDD0B5';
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

  const drawFlowerPot = (px: number, py: number, blossom: string) => {
    ctx.fillStyle = '#B47B48';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = blossom;
    ctx.beginPath();
    ctx.arc(px - 3, py - 2, 3.8, 0, Math.PI * 2);
    ctx.arc(px + 3.5, py + 2.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawFlowerPot(centerX - 82, 792, '#F472B6');
  drawFlowerPot(centerX + 82, 792, '#FACC15');

  ctx.fillStyle = '#C98A54';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 114, 794, 150, 12, 3);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, CANVAS_WIDTH - 264, 794, 150, 12, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3B82A6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, centerX - 44, 784, 88, 22, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D97706';
  roundRectPath(ctx, centerX - 28, 766, 56, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(centerX - 20, 771, 40, 8);

  ctx.fillStyle = '#E06D53';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRectPath(ctx, 62, 806, CANVAS_WIDTH - 124, 124, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#BF513A';
  ctx.lineWidth = 2.2;
  for (let rx = 96; rx < CANVAS_WIDTH - 88; rx += 34) {
    ctx.beginPath();
    ctx.moveTo(rx, 808);
    ctx.lineTo(rx, 918);
    ctx.stroke();
  }

  ctx.fillStyle = '#C85339';
  ctx.fillRect(64, 882, CANVAS_WIDTH - 128, 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(64, 882, CANVAS_WIDTH - 128, 10);

  ctx.fillStyle = '#B85D49';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, CANVAS_WIDTH - 184, 834, 46, 38, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#475569';
  roundRectPath(ctx, CANVAS_WIDTH - 173, 844, 24, 18, 2);
  ctx.fill();
  ctx.stroke();

  if (hpRatio < 0.72) {
    ctx.strokeStyle = '#5B4636';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(centerX - 30, 806);
    ctx.lineTo(centerX - 14, 824);
    ctx.lineTo(centerX - 22, 842);
    ctx.stroke();
  }
  if (hpRatio < 0.4) {
    ctx.strokeStyle = '#3F2E21';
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
    ctx.fillStyle = `rgba(239, 68, 68, ${0.25 * attackFlash})`;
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
      roundRectPath(ctx, cx + 5, cy + 5, cellW - 10, cellH - 10, 12);

      if (selectedTool === 'dismantle') {
        if (occupied) {
          ctx.fillStyle = isHovered ? 'rgba(239, 68, 68, 0.36)' : 'rgba(239, 68, 68, 0.14)';
          ctx.strokeStyle = isHovered ? '#DC2626' : 'rgba(220, 38, 38, 0.7)';
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        }
      } else {
        const def = STRUCTURE_CATALOG[selectedTool];
        const canAfford = scrap >= def.scrapCost;
        const valid = !occupied && canAfford;

        if (isHovered) {
          ctx.fillStyle = valid ? 'rgba(255, 255, 255, 0.35)' : 'rgba(239, 68, 68, 0.25)';
          ctx.strokeStyle = valid ? '#FFFFFF' : '#EF4444';
        } else {
          ctx.fillStyle = occupied ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.16)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        }
      }

      ctx.lineWidth = isHovered ? 3 : 2;
      if (!isHovered) {
        ctx.setLineDash([7, 5]);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (isHovered && selectedTool !== 'dismantle' && !occupied) {
        const center = getCellCenter(FRONT_YARD_CONFIG, r, c);
        ctx.save();
        ctx.globalAlpha = 0.58;
        if (selectedTool === 'solar_panel') {
          drawSolarPanelTopDown(ctx, center.x, center.y, state.time, 0, 'perfect');
        } else {
          drawBallLauncherTopDown(ctx, center.x, center.y, state.time, 0, true, 'perfect');
        }
        ctx.restore();
      }
    }
  }
}

function drawSolarPanelTopDown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  hitFlash: number,
  quality: 'perfect' | 'rough'
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(38, 51, 37, 0.2)';
  roundRectPath(ctx, -30, -23, 62, 50, 9);
  ctx.fill();

  if (quality === 'rough') {
    ctx.rotate(0.08);
  }

  const coilGlow = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -11, 17, 22, 11, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = `rgba(254, 240, 138, ${coilGlow})`;
  ctx.beginPath();
  ctx.arc(0, 22.5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hitFlash > 0 ? '#FCA5A5' : '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, -31, -25, 62, 46, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2563EB';
  roundRectPath(ctx, -26, -20, 52, 36, 4);
  ctx.fill();

  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-9, -20);
  ctx.lineTo(-9, 16);
  ctx.moveTo(9, -20);
  ctx.lineTo(9, 16);
  ctx.moveTo(-26, -2);
  ctx.lineTo(26, -2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.moveTo(-22, -19);
  ctx.lineTo(-7, -19);
  ctx.lineTo(-18, 15);
  ctx.lineTo(-26, 15);
  ctx.closePath();
  ctx.fill();

  if (quality === 'perfect') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(23, -17, 5, 0, Math.PI * 2);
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
  recoil: number,
  powered: boolean,
  quality: 'perfect' | 'rough',
  hitFlash = 0
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(38, 51, 37, 0.22)';
  ctx.beginPath();
  ctx.arc(2, 4, 29, 0, Math.PI * 2);
  ctx.fill();

  // Base frame
  ctx.fillStyle = '#3B82F6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -24, -19, 48, 44, 12);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, recoil * 8);
  if (quality === 'rough') {
    ctx.rotate(-0.07);
  }

  // Wide ball launcher tube pointing UP (-y)
  ctx.fillStyle = '#475569';
  roundRectPath(ctx, -11, -36, 22, 16, 5);
  ctx.fill();
  ctx.stroke();

  // Main bright orange housing
  ctx.fillStyle = hitFlash > 0 ? '#FCA5A5' : powered ? '#F97316' : '#B47B56';
  roundRectPath(ctx, -16, -24, 32, 42, 10);
  ctx.fill();
  ctx.stroke();

  // Visible ball loaded in top hopper
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-6, -5.5, 12, 3);

  // Side spinning flywheel
  ctx.save();
  ctx.translate(14, 4);
  ctx.rotate(powered ? time * 4 : 0);
  ctx.fillStyle = powered ? '#FACC15' : '#94A3B8';
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Power LED
  const ledBlink = !powered && Math.sin(time * 10) > 0;
  ctx.fillStyle = powered ? '#4ADE80' : ledBlink ? '#EF4444' : '#7F1D1D';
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
    ctx.arc(-10, -14, 4.2, 0, Math.PI * 2);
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
  selectedTool: WorkbenchTool
) {
  const center = getCellCenter(FRONT_YARD_CONFIG, s.row, s.col);

  ctx.save();
  if (isHovered && !selectedTool && s.hp < s.maxHp) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(center.x, center.y, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  if (s.type === 'solar_panel') {
    drawSolarPanelTopDown(ctx, center.x, center.y, time, s.hitFlash, s.quality);
  } else {
    drawBallLauncherTopDown(
      ctx,
      center.x,
      center.y,
      time,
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
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, bx, by, barW, 7, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ratio > 0.5 ? '#22C55E' : ratio > 0.25 ? '#F59E0B' : '#EF4444';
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
  const laneCenter = getCellCenter(FRONT_YARD_CONFIG, 0, z.col);
  const x = laneCenter.x;
  const swayX = Math.sin(z.walkPhase) * 2.5;
  const tilt = Math.sin(z.walkPhase) * 0.08;
  const lungeY = z.attackSwing > 0 ? Math.sin(z.attackSwing * Math.PI) * 7 : 0;

  ctx.save();
  ctx.translate(x + swayX, z.y + lungeY);

  // Subtle melee target halo when hovered or actively targeted by survivor
  if (isTargeted || isHovered) {
    ctx.strokeStyle = isTargeted ? '#EF4444' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 2, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = 'rgba(38, 51, 37, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(tilt);

  const skinColor = z.hitFlash > 0 ? '#FECACA' : '#8CD17D';
  const jacketColor = z.hitFlash > 0 ? '#FCA5A5' : '#E86A58';

  // Outstretched zombie arms reaching downward (+y)
  const armReach = Math.sin(z.walkPhase * 1.1) * 3;
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -18, 4 + armReach, 8, 20, 4);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, 10, 4 - armReach, 8, 20, 4);
  ctx.fill();
  ctx.stroke();

  // Tattered shirt shoulders
  ctx.fillStyle = jacketColor;
  roundRectPath(ctx, -19, -11, 38, 22, 10);
  ctx.fill();
  ctx.stroke();

  // Clean bare zombie head (NO hat, NO helmet, NO object on head!)
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Goofy eyes facing downward (+y)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-5, 6.5, 4.3, 0, Math.PI * 2);
  ctx.arc(5, 7, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5, 7.6, 1.7, 0, Math.PI * 2);
  ctx.arc(5, 8, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Natural dark hair strands
  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-6.5, -13);
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -14.5);
  ctx.moveTo(4, -8);
  ctx.lineTo(6.5, -13);
  ctx.stroke();

  ctx.restore();

  if (z.hp < z.maxHp) {
    const ratio = Math.max(0, z.hp / z.maxHp);
    const barW = 40;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -barW / 2, -29, barW, 6, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    roundRectPath(ctx, -barW / 2 + 1.2, -27.8, Math.max(0, (barW - 2.4) * ratio), 3.6, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSurvivorTopDown(ctx: CanvasRenderingContext2D, s: SurvivorState, time: number) {
  const stepOffset = s.moving ? Math.sin(s.walkPhase) * 2.5 : 0;

  ctx.save();
  ctx.translate(s.x, s.y);

  ctx.fillStyle = 'rgba(38, 51, 37, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 19, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(s.angle);

  // Melee swing motion arc in front of survivor
  if (s.meleeSwing > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * s.meleeSwing})`;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(10, 0, 26, -1.05, 1.05);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#D97706';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -19, -11, 11, 22, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14B8A6';
  roundRectPath(ctx, -10, -18, 20, 36, 9);
  ctx.fill();
  ctx.stroke();

  // Right arm holding improvised crowbar/wrench
  ctx.save();
  ctx.translate(4, 13);
  const swingAngle =
    s.meleeSwing > 0
      ? -1.2 + (1 - s.meleeSwing) * 2.2
      : s.working
      ? Math.sin(time * 18) * 0.55
      : stepOffset * 0.08;
  ctx.rotate(swingAngle);
  ctx.fillStyle = '#FCD5B5';
  roundRectPath(ctx, -2, -4, 15, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  roundRectPath(ctx, 10, -9, 6, 18, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#FCD5B5';
  roundRectPath(ctx, -2, -19, 13, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FCD5B5';
  ctx.beginPath();
  ctx.arc(2, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7C4A2D';
  ctx.beginPath();
  ctx.arc(0, 0, 13, Math.PI * 0.55, Math.PI * 1.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FBBF24';
  roundRectPath(ctx, 4, -9.5, 7, 19, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(6, -7.5, 3.5, 5.5);
  ctx.fillRect(6, 2, 3.5, 5.5);

  ctx.restore();
}

function drawBallProjectile(ctx: CanvasRenderingContext2D, p: ProjectileEntity) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.spin);

  // Expressive striped ball projectile
  ctx.fillStyle = '#EF4444';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-7, -2, 14, 4);

  ctx.restore();
}

function drawMetallicScrapLoot(
  ctx: CanvasRenderingContext2D,
  item: LootEntity,
  isHovered: boolean,
  time: number
) {
  const bob = Math.sin(time * 4 + item.bobPhase) * 2.5;

  ctx.save();
  ctx.translate(item.x, item.y + bob);

  const ringR = isHovered ? 23 : 18 + Math.sin(time * 5 + item.bobPhase) * 1.6;
  ctx.fillStyle = isHovered ? 'rgba(255, 255, 255, 0.55)' : 'rgba(226, 232, 240, 0.34)';
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.fill();

  if (isHovered) {
    ctx.scale(1.16, 1.16);
  }

  ctx.fillStyle = 'rgba(38, 51, 37, 0.24)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (item.kind === 'bolt') {
    ctx.save();
    ctx.rotate(-0.45);
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -4, -12, 8, 24, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    roundRectPath(ctx, -8, -14, 16, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B87333';
    roundRectPath(ctx, -7, 2, 14, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (item.kind === 'spring') {
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -13, -10, 26, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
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
    ctx.fillStyle = '#475569';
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

    ctx.fillStyle = '#B87333';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawBlueprintTask(ctx: CanvasRenderingContext2D, survivor: SurvivorState, time: number) {
  if (!survivor.task) return;
  if (survivor.task.kind !== 'build' && survivor.task.kind !== 'repair') return;

  const center = getCellCenter(FRONT_YARD_CONFIG, survivor.task.row, survivor.task.col);
  const pulse = 0.5 + Math.sin(time * 8) * 0.25;

  ctx.save();
  ctx.strokeStyle = `rgba(37, 99, 235, ${pulse + 0.2})`;
  ctx.fillStyle = `rgba(59, 130, 246, ${pulse * 0.25})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  roundRectPath(ctx, center.x - 38, center.y - 34, 76, 68, 12);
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
      ctx.strokeStyle = '#1F2D24';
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

export function renderGameScene(ctx: CanvasRenderingContext2D, state: RenderContextState) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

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
      state.selectedTool
    );
  }

  for (const item of state.loot) {
    drawMetallicScrapLoot(ctx, item, state.hoveredLootId === item.id, state.time);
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
  drawEffects(ctx, state.effects);
}
