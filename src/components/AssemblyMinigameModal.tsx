import { useCallback, useEffect, useRef, useState } from 'react';
import { Wrench, Zap } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { STRUCTURE_CATALOG } from '../game/catalog';
import { AssemblyQuality, MinigameRequest } from '../game/types';
import { MINIGAME_REGISTRY } from './minigames/registry';

interface AssemblyMinigameModalProps {
  request: MinigameRequest;
  onComplete: (quality: AssemblyQuality) => void;
}

export function AssemblyMinigameModal({ request, onComplete }: AssemblyMinigameModalProps) {
  const def = STRUCTURE_CATALOG[request.structureType];
  const duration = Math.max(0.5, request.duration || 3.2);
  const MinigameComponent = MINIGAME_REGISTRY[request.structureType];

  const [timeLeft, setTimeLeft] = useState(duration);
  const [outcome, setOutcome] = useState<AssemblyQuality | null>(null);
  const finishedRef = useRef(false);
  const timeLeftRef = useRef(duration);
  const completeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  const finishMinigame = useCallback(
    (quality: AssemblyQuality) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setOutcome(quality);
      if (quality === 'perfect') {
        gameAudio.playBuildSuccess();
      } else {
        gameAudio.playBuildRough();
      }
      completeTimerRef.current = window.setTimeout(() => {
        completeTimerRef.current = null;
        onComplete(quality);
      }, 600);
    },
    [onComplete]
  );

  useEffect(() => {
    if (!def || !MinigameComponent) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (!finishedRef.current) {
        const next = Math.max(0, timeLeftRef.current - dt);
        timeLeftRef.current = next;
        setTimeLeft(next);
        if (next <= 0) {
          finishMinigame('rough');
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [def, MinigameComponent, finishMinigame]);

  if (!def || !MinigameComponent) {
    return null;
  }

  const timerRatio = Math.max(0, timeLeft / duration);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1F2D24]/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md bg-[#FFFDF7] border-2 border-[#263325] rounded-2xl shadow-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-2">
            {request.structureType === 'solar_panel' ? (
              <Zap className="w-5 h-5 text-amber-500 fill-amber-400" />
            ) : (
              <Wrench className="w-5 h-5 text-orange-600" />
            )}
            <h2 className="font-display text-lg font-bold text-[#1F2D24]">
              {request.mode === 'repair' ? `Reparando ${def.name}` : `Montando ${def.name}`}
            </h2>
          </div>

          <span
            className={`font-mono-num text-sm font-bold ${
              timeLeft <= 1.2 ? 'text-red-600' : 'text-slate-700'
            }`}
          >
            {timeLeft.toFixed(1)}s
          </span>
        </div>

        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mb-4 border border-[#263325]/15">
          <div
            className={`h-full transition-none ${
              timeLeft <= 1.2 ? 'bg-red-500' : 'bg-teal-500'
            }`}
            style={{ width: `${timerRatio * 100}%` }}
          />
        </div>

        {outcome ? (
          <div
            className={`py-6 px-4 rounded-xl text-center border-2 ${
              outcome === 'perfect'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : 'bg-amber-50 border-amber-500 text-amber-900'
            }`}
          >
            <p className="font-display text-xl font-bold">
              {outcome === 'perfect' ? 'Montagem Perfeita!' : 'Montagem Improvisada'}
            </p>
            <p className="text-sm font-semibold mt-1">
              {outcome === 'perfect'
                ? '+20% de durabilidade extra aplicada'
                : 'Instalado sem bônus (80% de durabilidade)'}
            </p>
          </div>
        ) : (
          <MinigameComponent
            request={request}
            isFinished={Boolean(outcome)}
            onFinish={finishMinigame}
          />
        )}
      </div>
    </div>
  );
}
