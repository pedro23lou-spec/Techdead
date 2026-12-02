import { useState } from 'react';
import { Check, Home, Play, RotateCcw, Save, Volume2, VolumeX, X } from 'lucide-react';

interface PauseMenuModalProps {
  day: number;
  clockTime: string;
  periodLabel: string;
  muted: boolean;
  justSaved: boolean;
  onResume: () => void;
  onToggleMute: () => void;
  onSave: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseMenuModal({
  day,
  clockTime,
  periodLabel,
  muted,
  justSaved,
  onResume,
  onToggleMute,
  onSave,
  onRestart,
  onMainMenu,
}: PauseMenuModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#141B15]/60 backdrop-blur-xs p-4"
      onClick={onResume}
    >
      <div
        className="w-full max-w-sm bg-[#F1EDE4] border-2 border-[#1B241B] rounded-2xl shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1B241B] leading-tight">
              Menu da Partida
            </h2>
            <p className="font-mono-num text-xs text-slate-600 mt-0.5">
              Dia {day} · {clockTime} · {periodLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label="Fechar menu"
            className="p-2 rounded-lg border border-[#1B241B]/20 bg-[#FAF8F4] hover:bg-white text-[#1B241B] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmReset ? (
          <div className="bg-[#FAF8F4] border-2 border-red-700/40 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-[#1B241B]">
              Reiniciar a partida do zero? O progresso atual no quintal será perdido.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onRestart();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-red-700 hover:bg-red-800 text-white font-display text-sm font-bold border-2 border-[#1B241B] cursor-pointer transition-colors"
              >
                Confirmar Reinício
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-2.5 px-3.5 rounded-xl bg-[#E6E0D2] hover:bg-[#DBD3C1] text-[#1B241B] text-sm font-semibold border border-[#1B241B]/25 cursor-pointer transition-colors"
              >
                Voltar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 px-4 rounded-xl bg-[#35605A] hover:bg-[#2B4F4A] text-white font-display text-base font-bold flex items-center justify-center gap-2 border-2 border-[#1B241B] cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Continuar</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FAF8F4] hover:bg-white text-[#1B241B] text-sm font-semibold flex items-center justify-between border border-[#1B241B]/25 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                {muted ? (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-700" />
                )}
                <span>Som</span>
              </span>
              <span className="text-xs font-bold text-slate-600">
                {muted ? 'Desligado' : 'Ligado'}
              </span>
            </button>

            <button
              type="button"
              onClick={onSave}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FAF8F4] hover:bg-white text-[#1B241B] text-sm font-semibold flex items-center justify-between border border-[#1B241B]/25 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                {justSaved ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <Save className="w-4 h-4 text-slate-700" />
                )}
                <span>{justSaved ? 'Progresso Salvo!' : 'Salvar Progresso'}</span>
              </span>
              {justSaved && (
                <span className="text-xs font-bold text-emerald-700">Navegador</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FAF8F4] hover:bg-red-50 hover:border-red-300 hover:text-red-800 text-[#1B241B] text-sm font-semibold flex items-center gap-2 border border-[#1B241B]/25 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar Partida</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-2.5 px-4 rounded-xl bg-[#E6E0D2] hover:bg-[#DBD3C1] text-[#1B241B] text-sm font-semibold flex items-center gap-2 border border-[#1B241B]/25 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Menu Principal</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
