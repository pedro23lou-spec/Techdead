import { Hammer, Trash2, X } from 'lucide-react';
import { STRUCTURE_CATALOG, WORKBENCH_ITEMS } from '../game/catalog';
import { StructureType, WorkbenchTool } from '../game/types';

interface WorkbenchProps {
  selectedTool: WorkbenchTool;
  scrap: number;
  buildBusy: boolean;
  retreatSeconds: number;
  onSelectTool: (tool: WorkbenchTool) => void;
  onCancelAction: () => void;
}

function StructureIcon({ type }: { type: StructureType }) {
  if (type === 'solar_panel') {
    return (
      <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
        <rect x="16" y="31" width="12" height="7" rx="2" fill="#D97706" stroke="#1B241B" strokeWidth="2" />
        <rect x="6" y="8" width="32" height="24" rx="4" fill="#BAC4CE" stroke="#1B241B" strokeWidth="2.2" />
        <rect x="9" y="11" width="26" height="18" rx="2" fill="#1E3A8A" />
        <line x1="18" y1="11" x2="18" y2="29" stroke="#60A5FA" strokeWidth="1.4" />
        <line x1="26" y1="11" x2="26" y2="29" stroke="#60A5FA" strokeWidth="1.4" />
        <line x1="9" y1="20" x2="35" y2="20" stroke="#60A5FA" strokeWidth="1.4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
      <rect x="9" y="13" width="26" height="24" rx="5" fill="#3E5669" stroke="#1B241B" strokeWidth="2" />
      <rect x="16" y="4" width="12" height="9" rx="2" fill="#334155" stroke="#1B241B" strokeWidth="2" />
      <rect x="14" y="10" width="16" height="24" rx="4" fill="#C2592A" stroke="#1B241B" strokeWidth="2.2" />
      <circle cx="22" cy="21" r="5" fill="#9E3126" stroke="#1B241B" strokeWidth="1.8" />
    </svg>
  );
}

export function Workbench({
  selectedTool,
  scrap,
  buildBusy,
  retreatSeconds,
  onSelectTool,
  onCancelAction,
}: WorkbenchProps) {
  const retreating = retreatSeconds > 0;
  const locked = buildBusy || retreating;

  return (
    <footer className="w-full bg-[#EAE4D5] border-t-2 border-[#1B241B]/20 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4 shrink-0 z-10">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <div className="hidden sm:flex items-center gap-1.5 text-[#3F362B] pr-1 shrink-0">
          <Hammer className="w-4 h-4" />
          <span className="font-display text-sm font-bold whitespace-nowrap">Bancada</span>
        </div>

        <div className="flex flex-wrap items-stretch gap-2 flex-1 sm:flex-initial">
          {WORKBENCH_ITEMS.map((itemId, index) => {
            const def = STRUCTURE_CATALOG[itemId];
            const isSelected = selectedTool === itemId;
            const canAfford = scrap >= def.scrapCost;

            return (
              <button
                key={def.id}
                type="button"
                disabled={locked && !isSelected}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onSelectTool(isSelected ? null : def.id);
                }}
                className={`flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2 rounded-xl border-2 text-left transition-all cursor-pointer flex-1 sm:flex-initial min-w-[144px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 ${
                  isSelected
                    ? 'bg-[#FAF8F4] border-slate-800 shadow-sm -translate-y-0.5'
                    : canAfford && !locked
                    ? 'bg-[#F5F2EB] border-[#1B241B]/25 hover:border-[#1B241B]/55 hover:bg-white'
                    : 'bg-[#E3DDD0] border-[#1B241B]/10 opacity-60 cursor-not-allowed'
                }`}
              >
                <StructureIcon type={def.id} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-xs sm:text-sm font-bold text-[#1B241B] truncate">
                      {def.name}
                    </span>
                    <span className="font-mono-num text-[10px] font-semibold text-slate-500 hidden md:inline">
                      [{index + 1}]
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-700 leading-tight">
                    <span className={scrap < def.scrapCost ? 'text-red-700 font-bold' : 'font-semibold'}>
                      {def.scrapCost} Sucata
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        def.energyUpkeepPerSecond > 0
                          ? 'font-semibold text-amber-800'
                          : 'font-semibold text-emerald-800'
                      }
                    >
                      {def.shortDesc}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-auto">
        {retreating && (
          <span className="font-mono-num text-xs font-bold text-amber-900 whitespace-nowrap px-2">
            Recuado na casa ({Math.ceil(retreatSeconds)}s)
          </span>
        )}

        <button
          type="button"
          disabled={locked}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onSelectTool(selectedTool === 'dismantle' ? null : 'dismantle');
          }}
          className={`px-3 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${
            selectedTool === 'dismantle'
              ? 'bg-red-700 text-white border-red-800 shadow-sm'
              : 'bg-[#FAF8F4] text-slate-800 border-[#1B241B]/25 hover:border-red-400 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>Desmontar</span>
        </button>

        {(selectedTool !== null || buildBusy) && !retreating && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onCancelAction();
            }}
            className="px-3 py-2.5 rounded-xl border-2 border-[#1B241B]/25 bg-[#FAF8F4] hover:bg-white text-[#1B241B] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4 shrink-0" />
            <span>Cancelar</span>
          </button>
        )}
      </div>
    </footer>
  );
}
