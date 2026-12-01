import { Hammer, Trash2, X } from 'lucide-react';
import { STRUCTURE_CATALOG, WORKBENCH_ITEMS } from '../game/catalog';
import { StructureType, WorkbenchTool } from '../game/types';

interface WorkbenchProps {
  selectedTool: WorkbenchTool;
  scrap: number;
  buildBusy: boolean;
  onSelectTool: (tool: WorkbenchTool) => void;
  onCancelAction: () => void;
}

function StructureIcon({ type }: { type: StructureType }) {
  if (type === 'solar_panel') {
    return (
      <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
        <rect x="16" y="31" width="12" height="7" rx="2" fill="#F59E0B" stroke="#263325" strokeWidth="2" />
        <rect x="6" y="8" width="32" height="24" rx="4" fill="#E2E8F0" stroke="#263325" strokeWidth="2.2" />
        <rect x="9" y="11" width="26" height="18" rx="2" fill="#2563EB" />
        <line x1="18" y1="11" x2="18" y2="29" stroke="#93C5FD" strokeWidth="1.4" />
        <line x1="26" y1="11" x2="26" y2="29" stroke="#93C5FD" strokeWidth="1.4" />
        <line x1="9" y1="20" x2="35" y2="20" stroke="#93C5FD" strokeWidth="1.4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
      <rect x="9" y="13" width="26" height="24" rx="5" fill="#3B82F6" stroke="#263325" strokeWidth="2" />
      <rect x="16" y="4" width="12" height="9" rx="2" fill="#475569" stroke="#263325" strokeWidth="2" />
      <rect x="14" y="10" width="16" height="24" rx="4" fill="#F97316" stroke="#263325" strokeWidth="2.2" />
      <circle cx="22" cy="21" r="5" fill="#EF4444" stroke="#263325" strokeWidth="1.8" />
    </svg>
  );
}

export function Workbench({
  selectedTool,
  scrap,
  buildBusy,
  onSelectTool,
  onCancelAction,
}: WorkbenchProps) {
  return (
    <footer className="w-full bg-[#FBF4E4] border-t-2 border-[#263325]/15 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4 shrink-0 z-10">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <div className="hidden sm:flex items-center gap-1.5 text-[#5E462C] pr-1 shrink-0">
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
                disabled={buildBusy && !isSelected}
                onClick={() => onSelectTool(isSelected ? null : def.id)}
                className={`flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2 rounded-xl border-2 text-left transition-all cursor-pointer flex-1 sm:flex-initial min-w-[144px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                  isSelected
                    ? 'bg-white border-teal-600 shadow-sm -translate-y-0.5'
                    : canAfford && !buildBusy
                    ? 'bg-white/90 border-[#263325]/20 hover:border-[#263325]/45 hover:bg-white'
                    : 'bg-white/50 border-[#263325]/10 opacity-60 cursor-not-allowed'
                }`}
              >
                <StructureIcon type={def.id} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-xs sm:text-sm font-bold text-[#1F2D24] truncate">
                      {def.name}
                    </span>
                    <span className="font-mono-num text-[10px] font-semibold text-slate-400 hidden md:inline">
                      [{index + 1}]
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-600 leading-tight">
                    <span className={scrap < def.scrapCost ? 'text-red-600 font-bold' : 'font-semibold'}>
                      {def.scrapCost} Sucata
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        def.energyUpkeepPerSecond > 0
                          ? 'font-semibold text-amber-700'
                          : 'font-semibold text-emerald-700'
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
        <button
          type="button"
          disabled={buildBusy}
          onClick={() => onSelectTool(selectedTool === 'dismantle' ? null : 'dismantle')}
          className={`px-3 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
            selectedTool === 'dismantle'
              ? 'bg-red-600 text-white border-red-700 shadow-sm'
              : 'bg-white text-slate-700 border-[#263325]/20 hover:border-red-300 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>Desmontar</span>
        </button>

        {(selectedTool !== null || buildBusy) && (
          <button
            type="button"
            onClick={onCancelAction}
            className="px-3 py-2.5 rounded-xl border-2 border-[#263325]/20 bg-white hover:bg-slate-100 text-[#1F2D24] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4 shrink-0" />
            <span>Cancelar</span>
          </button>
        )}
      </div>
    </footer>
  );
}
