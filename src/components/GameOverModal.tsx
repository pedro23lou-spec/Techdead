import { Home, RotateCcw, ShieldAlert } from 'lucide-react';
import { GameStats } from '../game/types';

interface GameOverModalProps {
  stats: GameStats;
  onRestart: () => void;
  onMainMenu: () => void;
}

function formatDuration(seconds: number): string {
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function GameOverModal({ stats, onRestart, onMainMenu }: GameOverModalProps) {
  const survivorDied = stats.deathCause === 'survivor_killed';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#141B15]/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-[#F1EDE4] border-2 border-[#1B241B] rounded-2xl shadow-2xl p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-red-100 text-red-700 flex items-center justify-center mx-auto mb-3 border border-red-300">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <h2 className="font-display text-2xl font-bold text-[#1B241B]">
          {survivorDied ? 'Sobrevivente Abatido' : 'A Casa Foi Invadida'}
        </h2>
        <p className="text-sm text-slate-700 mt-1 mb-5">
          {survivorDied
            ? 'Os ferimentos no quintal foram fatais. Sem sobrevivente para defender o abrigo, a partida encerrou.'
            : 'Os zumbis romperam a entrada da casa. Sua partida encerrou aqui.'}
        </p>

        <div className="grid grid-cols-2 gap-3 text-left bg-[#E6E0D2] rounded-xl p-4 border border-[#1B241B]/20 mb-5">
          <div>
            <div className="text-xs text-slate-600 font-semibold">Dias Sobrevividos</div>
            <div className="font-mono-num text-lg font-bold text-[#1B241B]">Dia {stats.day}</div>
          </div>
          <div>
            <div className="text-xs text-slate-600 font-semibold">Tempo Total</div>
            <div className="font-mono-num text-lg font-bold text-[#1B241B]">
              {formatDuration(stats.elapsedSeconds)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600 font-semibold">Zumbis Derrotados</div>
            <div className="font-mono-num text-lg font-bold text-[#1B241B]">
              {stats.zombiesDefeated}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600 font-semibold">Estruturas Montadas</div>
            <div className="font-mono-num text-lg font-bold text-[#1B241B]">
              {stats.structuresBuilt}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600 font-semibold">Montagens Perfeitas</div>
            <div className="font-mono-num text-lg font-bold text-emerald-800">
              {stats.perfectAssemblies}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600 font-semibold">Sucata Coletada</div>
            <div className="font-mono-num text-lg font-bold text-amber-800">
              {stats.scrapCollected}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 rounded-xl bg-[#35605A] hover:bg-[#2B4F4A] text-white font-display text-base font-bold flex items-center justify-center gap-2 border-2 border-[#1B241B] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Nova Partida</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-2.5 rounded-xl bg-[#FAF8F4] hover:bg-white text-[#1B241B] font-semibold text-sm flex items-center justify-center gap-2 border border-[#1B241B]/25 cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Menu Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
}
