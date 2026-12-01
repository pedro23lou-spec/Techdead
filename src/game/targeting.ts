import { WeaponTargetingConfig, ZombieEntity, ZoneConfig } from './types';

export interface TargetAcquisition {
  zombie: ZombieEntity;
  aimAngle: number;
  maxRangePx: number;
}

export function getWeaponMaxRangePx(
  config: WeaponTargetingConfig,
  zone: ZoneConfig
): number {
  if (config.pattern === 'disparo-lateral') {
    return (config.maxLateralTiles ?? 2) * zone.cellW + zone.cellW * 0.25;
  }
  return config.maxTilesForward * zone.cellH + zone.cellH * 0.2;
}

export function clampAimAngle(
  angle: number,
  config: WeaponTargetingConfig
): number {
  if (!config.canRotate) {
    return -Math.PI / 2;
  }
  if (config.pattern === 'cone-frontal-curto') {
    const front = -Math.PI / 2;
    const minAngle = front - config.halfAngleRad;
    const maxAngle = front + config.halfAngleRad;
    return Math.max(minAngle, Math.min(maxAngle, angle));
  }
  return angle;
}

export function acquireWeaponTarget(
  origin: { x: number; y: number },
  zombies: ZombieEntity[],
  config: WeaponTargetingConfig,
  zone: ZoneConfig
): TargetAcquisition | null {
  const maxRangePx = getWeaponMaxRangePx(config, zone);
  let chosen: ZombieEntity | null = null;
  let chosenAngle = -Math.PI / 2;
  let bestScore = Infinity;

  for (const z of zombies) {
    const dx = z.x - origin.x;
    const dy = origin.y - z.y; // positive dy = strictly ahead (toward the top gate)

    if (config.pattern === 'cone-frontal-curto') {
      // Strictly block rear 180 degrees and anything past the 3-tile V-cone
      if (dy <= 6) continue;

      const dist = Math.hypot(dx, dy);
      if (dist > maxRangePx) continue;

      const angleFromFront = Math.abs(Math.atan2(dx, dy));
      if (angleFromFront > config.halfAngleRad) continue;

      // Prioritize zombies closer to breaching while staying within range
      const score = dist * 0.65 - z.y * 0.35;
      if (score < bestScore) {
        bestScore = score;
        chosen = z;
        chosenAngle = clampAimAngle(Math.atan2(z.y - origin.y, z.x - origin.x), config);
      }
    } else if (config.pattern === 'linha-reta-longa') {
      if (dy <= 6 || dy > maxRangePx) continue;
      if (Math.abs(dx) > zone.cellW * 0.46) continue;

      if (dy < bestScore) {
        bestScore = dy;
        chosen = z;
        chosenAngle = -Math.PI / 2;
      }
    } else if (config.pattern === 'disparo-lateral') {
      if (Math.abs(dy) > zone.cellH * 0.72) continue;
      const absDx = Math.abs(dx);
      if (absDx < 12 || absDx > maxRangePx) continue;

      if (absDx < bestScore) {
        bestScore = absDx;
        chosen = z;
        chosenAngle = dx >= 0 ? 0 : Math.PI;
      }
    }
  }

  if (!chosen) return null;

  return {
    zombie: chosen,
    aimAngle: chosenAngle,
    maxRangePx,
  };
}
