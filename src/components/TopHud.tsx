import {
  Heart,
  Home,
  Moon,
  Nut,
  RotateCcw,
  Save,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { HOUSE_MAX_HP, SURVIVOR_MAX_HP } from '../game/catalog';
import { getDayCycleInfo } from '../game/dayCycle';

interface TopHudProps {
  energy: number;
  energyGen: number;
  energyUpkeep: number;
  hasUnpowered: boolean;
  scrap: number;
  houseHp: number;
  houseUnderAttack: boolean;
  survivorHp: number;
  survivorRetreatTimer: number;
  day: number;
  cycleElapsed: number;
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
  survivorHp,
  survivorRetreatTimer,
  day,
  cycleElapsed,
  elapsedSeconds,
  muted,
  justSaved,
  onSave,
  onReset,
  onToggleMute,
}: TopHudProps) {
  const hpPercent = Math.max(0, Math.min(100, (houseHp / HOUSE_MAX_HP) * 100));
  const formattedGen = Number.isInteger(energyGen) ? String(energyGen) : energyGen.toFixed(1);
  const deficit = energyUpkeep > energyGen;
  const retreating = survivorRetreatTimer > 0;
  const cycleInfo = getDayCycleInfo(cycleElapsed);

  return (
    <header className="w-full bg-[#F1EDE4] border-b-2 border-[#1B241B]/20 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 shrink-0 z-10 shadow-xs">
      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1.5 min-w-0">
        <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#1B241B] whitespace-nowrap shrink-0 hidden lg:block">
          Guardião do Quintal
        </h1>

        <div className="h-5 w-px bg-[#1B241B]/15 hidden lg:block" />

        {/* Energia + geração contínua vs consumo */}
        <div
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title="Energia acumulada (+geração / -consumo por segundo)"
        >
          <Zap
            className={`w-4 h-4 shrink-0 ${
              hasUnpowered
                ? 'text-red-600 fill-red-500 animate-pulse'
                : 'text-amber-600 fill-amber-500'
            }`}
          />
          <span className="font-mono-num text-xs sm:text-sm font-bold text-[#1B241B]">
            {Math.floor(energy)}
          </span>
          <span
            className={`font-mono-num text-[11px] sm:text-xs font-semibold ${
              hasUnpowered
                ? 'text-red-700'
                : deficit
                ? 'text-amber-800'
                : 'text-emerald-800'
            }`}
          >
            +{formattedGen}/-{energyUpkeep}/s
          </span>
        </div>

        <div className="h-4 w-px bg-[#1B241B]/15" />

        {/* Sucata metálica */}
        <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0" title="Sucata metálica">
          <Nut className="w-4 h-4 text-slate-700 shrink-0" />
          <span className="text-[11px] sm:text-xs font-semibold text-slate-600 hidden sm:inline">
            Sucata
          </span>
          <span className="font-mono-num text-xs sm:text-sm font-bold text-[#1B241B]">{scrap}</span>
        </div>

        <div className="h-4 w-px bg-[#1B241B]/15" />

        {/* Sobrevivente HP ou Recuo de 60s */}
        <div
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title="Saúde do Sobrevivente"
        >
          <Heart
            className={`w-4 h-4 shrink-0 ${
              retreating
                ? 'text-amber-600'
                : survivorHp <= 40
                ? 'text-red-600 fill-red-500'
                : 'text-emerald-700 fill-emerald-600'
            }`}
          />
          {retreating ? (
            <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-800">
              Recuo {Math.ceil(survivorRetreatTimer)}s
            </span>
          ) : (
            <span
              className={`font-mono-num text-xs sm:text-sm font-bold ${
                survivorHp <= 40 ? 'text-red-700' : 'text-[#1B241B]'
              }`}
            >
              {Math.ceil(survivorHp)}/{SURVIVOR_MAX_HP}
            </span>
          )}
        </div>

        <div className="h-4 w-px bg-[#1B241B]/15" />

        {/* Vida da Casa */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <Home
            className={`w-4 h-4 shrink-0 ${
              houseUnderAttack ? 'text-red-700 animate-bounce' : 'text-slate-700'
            }`}
          />
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs leading-none">
              <span className="font-semibold text-slate-700">
                {houseUnderAttack ? 'Sob Ataque' : 'Casa'}
              </span>
              <span
                className={`font-mono-num font-bold ${
                  houseHp <= 35 ? 'text-red-700' : 'text-[#1B241B]'
                }`}
              >
                {Math.ceil(houseHp)}/{HOUSE_MAX_HP}
              </span>
            </div>
            <div className="w-20 sm:w-24 h-2 bg-[#D6CFC0] rounded-full overflow-hidden border border-[#1B241B]/20">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPercent > 55
                    ? 'bg-emerald-600'
                    : hpPercent > 28
                    ? 'bg-amber-600'
                    : 'bg-red-600'
                }`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Dia / Período / Ciclo (3m dia + 3m noite) + Salvar / Resetar */}
      <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
        <div
          className="flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg bg-[#E6E0D2] border border-[#1B241B]/15"
          title={`Ciclo de 24h em 6 minutos (3 min dia + 3 min noite) · Tempo total: ${formatClock(elapsedSeconds)}`}
        >
          {cycleInfo.period === 'morning' ? (
            <Sunrise className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600 shrink-0" />
          ) : cycleInfo.period === 'day' ? (
            <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 fill-amber-400 shrink-0" />
          ) : (
            <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-700 fill-indigo-600 shrink-0" />
          )}
          <span className="font-semibold text-[#1B241B]">Dia {day}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num font-bold text-slate-900 tabular-nums">
            {cycleInfo.clockTime}
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span
            className={`font-semibold ${
              cycleInfo.period === 'night'
                ? 'text-indigo-900'
                : cycleInfo.period === 'morning'
                ? 'text-orange-800'
                : 'text-amber-900'
            }`}
          >
            {cycleInfo.label}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onSave();
          }}
          aria-label="Salvar partida"
          className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-[#1B241B]/25 bg-[#FAF8F4] hover:bg-white text-[#1B241B] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
        >
          <Save className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{justSaved ? 'Salvo' : 'Salvar'}</span>
        </button>

        <button
          type="button"
          onKeyDown={(e) => {
            if (e.key === ' ') {
              e.preventDefault();
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onReset();
          }}
          aria-label="Resetar partida"
          className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-[#1B241B]/25 bg-[#FAF8F4] hover:bg-red-50 hover:border-red-300 hover:text-red-800 text-[#1B241B] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Resetar</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="p-1.5 sm:p-2 rounded-lg border border-[#1B241B]/25 bg-[#FAF8F4] hover:bg-white text-[#1B241B] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
