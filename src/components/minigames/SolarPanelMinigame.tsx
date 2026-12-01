import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { gameAudio } from '../../game/audio';
import { MinigameComponentProps } from './types';

interface WirePair {
  id: 'red' | 'blue' | 'yellow' | 'green';
  label: string;
  hex: string;
  ring: string;
}

const WIRE_COLORS: WirePair[] = [
  { id: 'red', label: 'Vermelho', hex: '#EF4444', ring: 'ring-red-400' },
  { id: 'blue', label: 'Azul', hex: '#2563EB', ring: 'ring-blue-400' },
  { id: 'yellow', label: 'Amarelo', hex: '#F59E0B', ring: 'ring-amber-400' },
  { id: 'green', label: 'Verde', hex: '#10B981', ring: 'ring-emerald-400' },
];

function shuffleWithoutIdentity<T extends { id: string }>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Ensure at least 2 positions differ from original order
  if (copy.every((item, idx) => item.id === items[idx].id)) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy;
}

export function SolarPanelMinigame({ isFinished, onFinish }: MinigameComponentProps) {
  const rightOrder = useMemo(() => shuffleWithoutIdentity(WIRE_COLORS), []);
  const [selectedLeft, setSelectedLeft] = useState<WirePair['id'] | null>(null);
  const [connectedWires, setConnectedWires] = useState<WirePair['id'][]>([]);
  const [errorShake, setErrorShake] = useState(false);

  const handleRightSocketClick = (socketId: WirePair['id']) => {
    if (isFinished || !selectedLeft) return;

    if (selectedLeft === socketId) {
      gameAudio.playWireSnap();
      const updated = [...connectedWires, socketId];
      setConnectedWires(updated);
      setSelectedLeft(null);
      if (updated.length === WIRE_COLORS.length) {
        onFinish('perfect');
      }
    } else {
      gameAudio.playTimingMiss();
      setSelectedLeft(null);
      setErrorShake(true);
      window.setTimeout(() => setErrorShake(false), 200);
    }
  };

  return (
    <div>
      <p className="text-sm text-slate-600 mb-3">
        Conecte os 4 fios antes do tempo acabar ({connectedWires.length}/4):
      </p>

      <div
        className={`relative bg-slate-100 rounded-xl border border-[#263325]/15 p-3.5 transition-transform ${
          errorShake ? 'translate-x-1' : ''
        }`}
      >
        <svg
          viewBox="0 0 360 192"
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
        >
          {connectedWires.map((id) => {
            const leftIdx = WIRE_COLORS.findIndex((w) => w.id === id);
            const rightIdx = rightOrder.findIndex((w) => w.id === id);
            const y1 = 26 + leftIdx * 46;
            const y2 = 26 + rightIdx * 46;
            const color = WIRE_COLORS[leftIdx].hex;
            return (
              <path
                key={id}
                d={`M 96 ${y1} C 180 ${y1}, 180 ${y2}, 264 ${y2}`}
                stroke={color}
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </svg>

        <div className="relative flex justify-between items-center gap-10">
          <div className="flex flex-col gap-2.5">
            {WIRE_COLORS.map((wire) => {
              const isDone = connectedWires.includes(wire.id);
              const isSelected = selectedLeft === wire.id;
              return (
                <button
                  key={wire.id}
                  type="button"
                  disabled={isDone || isFinished}
                  onClick={() => {
                    gameAudio.playSelect();
                    setSelectedLeft(wire.id);
                  }}
                  className={`w-28 h-9 rounded-lg border-2 font-bold text-xs flex items-center justify-between px-3 transition-all cursor-pointer ${
                    isDone
                      ? 'bg-white/70 border-slate-300 text-slate-400 cursor-default'
                      : isSelected
                      ? `bg-white border-[#263325] ring-2 ${wire.ring} scale-[1.03]`
                      : 'bg-white border-[#263325]/25 hover:border-[#263325]'
                  }`}
                >
                  <span className="text-[#1F2D24]">{wire.label}</span>
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#263325]/40"
                    style={{ backgroundColor: wire.hex }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5">
            {rightOrder.map((wire) => {
              const isDone = connectedWires.includes(wire.id);
              return (
                <button
                  key={wire.id}
                  type="button"
                  disabled={isDone || !selectedLeft || isFinished}
                  onClick={() => handleRightSocketClick(wire.id)}
                  className={`w-28 h-9 rounded-lg border-2 font-bold text-xs flex items-center justify-between px-3 transition-all ${
                    isDone
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                      : selectedLeft
                      ? 'bg-white border-[#263325]/35 hover:border-[#263325] cursor-pointer'
                      : 'bg-white/80 border-[#263325]/15 cursor-not-allowed'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#263325]/40"
                    style={{ backgroundColor: wire.hex }}
                  />
                  <span>{isDone ? <Check className="w-4 h-4" /> : wire.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
