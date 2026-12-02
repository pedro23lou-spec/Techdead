import { useState } from 'react';
import { Hammer, Play, RotateCcw, Shield, Sun, Volume2, VolumeX, Wrench } from 'lucide-react';
import { SavedGameSummary } from '../game/save';

interface StartMenuScreenProps {
  savedSummary: SavedGameSummary | null;
  muted: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onToggleMute: () => void;
}

export function StartMenuScreen({
  savedSummary,
  muted,
  onContinue,
  onNewGame,
  onToggleMute,
}: StartMenuScreenProps) {
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const handleNewGameClick = () => {
    if (savedSummary && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }
    setConfirmOverwrite(false);
    onNewGame();
  };

  return (
    <div className="min-h-[100dvh] w-screen bg-[#435B35] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-y-auto">
      {/* Subtle tactical yard grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(to right, #1B241B 1px, transparent 1px), linear-gradient(to bottom, #1B241B 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      <div className="relative z-10 w-full max-w-lg bg-[#F1EDE4] border-2 border-[#1B241B] rounded-2xl shadow-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#35605A] border-2 border-[#1B241B] flex items-center justify-center shrink-0 shadow-xs">
              <Shield className="w-6 h-6 text-[#FEF3C7]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B241B] leading-tight tracking-tight">
                Guardião do Quintal
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
                Sobrevivência tática e defesa da casa
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            title={muted ? 'Som desligado' : 'Som ligado'}
            className="p-2.5 rounded-xl border border-[#1B241B]/25 bg-[#FAF8F4] hover:bg-white text-[#1B241B] transition-colors cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Concise tactical overview */}
        <div className="bg-[#E6E0D2] border border-[#1B241B]/20 rounded-xl p-4 mb-5 space-y-2.5 text-xs sm:text-sm text-slate-800">
          <div className="flex items-start gap-2.5">
            <Wrench className="w-4 h-4 text-[#1B241B] shrink-0 mt-0.5" />
            <span>
              Lute com cautela para conseguir sucata, recue ao sofrer ferimentos e monte estruturas na bancada.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <Sun className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Painéis Solares geram energia durante o dia para manter seus Atiradores de Bolas ativos à noite.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <Hammer className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>
              Se a casa ou o sobrevivente chegarem a 0 HP, a partida termina. O progresso é salvo automaticamente.
            </span>
          </div>
        </div>

        {confirmOverwrite && savedSummary ? (
          <div className="bg-[#FAF8F4] border-2 border-amber-700/50 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-[#1B241B]">
              Iniciar um novo jogo apagará a partida salva ({`Dia ${savedSummary.day} · ${savedSummary.clockTime}`}). Deseja continuar?
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleNewGameClick}
                className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white font-display text-sm font-bold border-2 border-[#1B241B] cursor-pointer transition-colors whitespace-nowrap"
              >
                Confirmar Novo Jogo
              </button>
              <button
                type="button"
                onClick={() => setConfirmOverwrite(false)}
                className="py-2.5 px-4 rounded-xl bg-[#E6E0D2] hover:bg-[#DBD3C1] text-[#1B241B] font-semibold text-sm border border-[#1B241B]/25 cursor-pointer transition-colors whitespace-nowrap"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {savedSummary && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full py-3 px-4 rounded-xl bg-[#35605A] hover:bg-[#2B4F4A] text-white border-2 border-[#1B241B] cursor-pointer transition-colors flex flex-col items-center justify-center gap-0.5 shadow-sm"
              >
                <span className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
                  <Play className="w-4 h-4 fill-current" />
                  <span>Continuar</span>
                </span>
                <span className="font-mono-num text-xs text-emerald-100/95">
                  Dia {savedSummary.day} · {savedSummary.clockTime} ({savedSummary.periodLabel}) · Casa{' '}
                  {savedSummary.houseHp} HP · {savedSummary.scrap} Sucata
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNewGameClick}
              className={`w-full py-3 px-4 rounded-xl font-display text-base font-bold border-2 border-[#1B241B] cursor-pointer transition-colors flex items-center justify-center gap-2 ${
                savedSummary
                  ? 'bg-[#FAF8F4] hover:bg-white text-[#1B241B]'
                  : 'bg-[#35605A] hover:bg-[#2B4F4A] text-white shadow-sm'
              }`}
            >
              {savedSummary ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>Novo Jogo</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
