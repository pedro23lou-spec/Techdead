import { RotateCcw, ShieldAlert } from 'lucide-react';
import { GameStats } from '../game/types';

interface GameOverModalProps {
  stats: GameStats;
  onRestart: () => void;
}

function formatDuration(seconds: number): string {
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function GameOverModal({ stats, onRestart }: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1F2D24]/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-[#FFFDF7] border-2 border-[#263325] rounded-2xl shadow-2xl p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3 border border-red-200">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <h2 className="font-display text-2xl font-bold text-[#1F2D24]">
          A Casa Foi Invadida
        </h2>
        <p className="text-sm text-slate-600 mt-1 mb-5">
          Os zumbis romperam a entrada do quintal. Sua partida encerrou aqui.
        </p>

        <div className="grid grid-cols-2 gap-3 text-left bg-[#F6EFE0] rounded-xl p-4 border border-[#263325]/15 mb-5">
          <div>
            <div className="text-xs text-slate-500 font-semibold">Dias Sobrevividos</div>
            <div className="font-mono-num text-lg font-bold text-[#1F2D24]">Dia {stats.day}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Tempo Total</div>
            <div className="font-mono-num text-lg font-bold text-[#1F2D24]">
              {formatDuration(stats.elapsedSeconds)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Zumbis Derrotados</div>
            <div className="font-mono-num text-lg font-bold text-[#1F2D24]">
              {stats.zombiesDefeated}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Estruturas Montadas</div>
            <div className="font-mono-num text-lg font-bold text-[#1F2D24]">
              {stats.structuresBuilt}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Montagens Perfeitas</div>
            <div className="font-mono-num text-lg font-bold text-emerald-700">
              {stats.perfectAssemblies}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Sucata Coletada</div>
            <div className="font-mono-num text-lg font-bold text-amber-700">
              {stats.scrapCollected}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-display text-base font-bold flex items-center justify-center gap-2 border-2 border-[#263325] cursor-pointer transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Nova Partida</span>
        </button>
      </div>
    </div>
  );
}
