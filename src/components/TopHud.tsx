import { Clock, Home, Nut, RotateCcw, Save, Volume2, VolumeX, Zap } from 'lucide-react';
import { HOUSE_MAX_HP } from '../game/catalog';

interface TopHudProps {
  energy: number;
  energyGen: number;
  energyUpkeep: number;
  hasUnpowered: boolean;
  scrap: number;
  houseHp: number;
  houseUnderAttack: boolean;
  day: number;
  elapsedSeconds: number;
  muted: boolean;
  justSaved: boolean;
  onSave: () => void;
  onReset: () => void;
  onToggleMute: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TopHud({
  energy,
  energyGen,
  energyUpkeep,
  hasUnpowered,
  scrap,
  houseHp,
  houseUnderAttack,
  day,
  elapsedSeconds,
  muted,
  justSaved,
  onSave,
  onReset,
  onToggleMute,
}: TopHudProps) {
  const hpPercent = Math.max(0, Math.min(100, (houseHp / HOUSE_MAX_HP) * 100));
  const deficit = energyUpkeep > energyGen;

  return (
    <header className="w-full bg-[#FFFDF7] border-b-2 border-[#263325]/15 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 shrink-0 z-10 shadow-xs">
      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1.5 min-w-0">
        <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#263325] whitespace-nowrap shrink-0 hidden md:block">
          Guardião do Quintal
        </h1>

        <div className="h-5 w-px bg-[#263325]/15 hidden md:block" />

        {/* Energia + geração contínua vs consumo */}
        <div
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title="Energia acumulada (+geração / -consumo por segundo)"
        >
          <Zap
            className={`w-4 h-4 shrink-0 ${
              hasUnpowered
                ? 'text-red-500 fill-red-400 animate-pulse'
                : 'text-amber-500 fill-amber-400'
            }`}
          />
          <span className="font-mono-num text-xs sm:text-sm font-bold text-[#1F2D24]">
            {Math.floor(energy)}
          </span>
          <span
            className={`font-mono-num text-[11px] sm:text-xs font-semibold ${
              hasUnpowered
                ? 'text-red-600'
                : deficit
                ? 'text-amber-700'
                : 'text-emerald-700'
            }`}
          >
            +{energyGen}/-{energyUpkeep}/s
          </span>
        </div>

        <div className="h-4 w-px bg-[#263325]/15" />

        {/* Sucata metálica */}
        <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0" title="Sucata metálica">
          <Nut className="w-4 h-4 text-slate-600 shrink-0" />
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500 hidden sm:inline">
            Sucata
          </span>
          <span className="font-mono-num text-xs sm:text-sm font-bold text-[#1F2D24]">{scrap}</span>
        </div>

        <div className="h-4 w-px bg-[#263325]/15" />

        {/* Vida da Casa */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <Home
            className={`w-4 h-4 shrink-0 ${
              houseUnderAttack ? 'text-red-600 animate-bounce' : 'text-teal-700'
            }`}
          />
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs leading-none">
              <span className="font-semibold text-slate-600">
                {houseUnderAttack ? 'Sob Ataque' : 'Casa'}
              </span>
              <span
                className={`font-mono-num font-bold ${
                  houseHp <= 35 ? 'text-red-600' : 'text-[#1F2D24]'
                }`}
              >
                {Math.ceil(houseHp)}/{HOUSE_MAX_HP}
              </span>
            </div>
            <div className="w-20 sm:w-28 h-2 bg-slate-200 rounded-full overflow-hidden border border-[#263325]/15">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPercent > 55
                    ? 'bg-emerald-500'
                    : hpPercent > 28
                    ? 'bg-amber-500'
                    : 'bg-red-500'
                }`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Dia / Tempo ativo + Salvar / Resetar */}
      <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
        <div className="flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-700 shrink-0" />
          <span className="font-semibold text-[#1F2D24]">Dia {day}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num font-bold text-sky-900">
            {formatClock(elapsedSeconds)}
          </span>
        </div>

        <button
          type="button"
          onClick={onSave}
          aria-label="Salvar partida"
          className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-[#263325]/20 bg-white hover:bg-slate-50 text-[#1F2D24] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <Save className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{justSaved ? 'Salvo' : 'Salvar'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label="Resetar partida"
          className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-[#263325]/20 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[#1F2D24] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Resetar</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="p-1.5 sm:p-2 rounded-lg border border-[#263325]/20 bg-white hover:bg-slate-50 text-[#1F2D24] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
