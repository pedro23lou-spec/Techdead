import { AssemblyQuality, MinigameRequest } from '../../game/types';

export interface MinigameComponentProps {
  request: MinigameRequest;
  isFinished: boolean;
  onFinish: (quality: AssemblyQuality) => void;
}
