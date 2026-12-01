import { ComponentType } from 'react';
import { StructureType } from '../../game/types';
import { ScrapLauncherMinigame } from './ScrapLauncherMinigame';
import { SolarPanelMinigame } from './SolarPanelMinigame';
import { MinigameComponentProps } from './types';

export const MINIGAME_REGISTRY: Record<StructureType, ComponentType<MinigameComponentProps>> = {
  solar_panel: SolarPanelMinigame,
  scrap_launcher: ScrapLauncherMinigame,
};
