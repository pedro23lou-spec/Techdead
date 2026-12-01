import { useCallback, useEffect, useRef, useState } from 'react';
import { gameAudio } from '../../game/audio';
import { MinigameComponentProps } from './types';

export function ScrapLauncherMinigame({ isFinished, onFinish }: MinigameComponentProps) {
  const [needlePos, setNeedlePos] = useState(0.15);
  const [hits, setHits] = useState(0);
  const [missShake, setMissShake] = useState(false);
  const needleRef = useRef({ pos: 0.15, dir: 1 });
  const hitsRef = useRef(0);

  const greenStart = 0.37;
  const greenEnd = 0.63;

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!isFinished) {
        const st = needleRef.current;
        const speed = 1.6;
        st.pos += st.dir * speed * dt;
        if (st.pos >= 1) {
          st.pos = 1;
          st.dir = -1;
        } else if (st.pos <= 0) {
          st.pos = 0;
          st.dir = 1;
        }
        setNeedlePos(st.pos);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isFinished]);

  const handleLock = useCallback(() => {
    if (isFinished) return;
    const pos = needleRef.current.pos;
    if (pos >= greenStart && pos <= greenEnd) {
      gameAudio.playTimingHit();
      const next = hitsRef.current + 1;
      hitsRef.current = next;
      setHits(next);
      if (next >= 2) {
        onFinish('perfect');
      }
    } else {
      gameAudio.playTimingMiss();
      setMissShake(true);
      window.setTimeout(() => setMissShake(false), 220);
    }
  }, [isFinished, onFinish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleLock();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleLock]);

  return (
    <div>
      <div className="flex items-center justify-between text-sm text-slate-600 mb-3">
        <span>Pare o ponteiro na zona verde 2 vezes:</span>
        <span className="font-mono-num font-bold text-[#1F2D24]">{hits}/2 travas</span>
      </div>

      <div
        className={`relative h-12 rounded-xl bg-slate-200 border-2 border-[#263325] overflow-hidden mb-4 transition-transform ${
          missShake ? 'translate-x-1' : ''
        }`}
      >
        <div
          className="absolute top-0 bottom-0 bg-emerald-400/85 border-x-2 border-emerald-700"
          style={{
            left: `${greenStart * 100}%`,
            width: `${(greenEnd - greenStart) * 100}%`,
          }}
        />

        <div
          className="absolute top-1 bottom-1 w-2.5 -ml-1.5 bg-[#1F2D24] rounded-full shadow-sm"
          style={{ left: `${needlePos * 100}%` }}
        />
      </div>

      <button
        type="button"
        onClick={handleLock}
        className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white font-display text-base font-bold border-2 border-[#263325] cursor-pointer transition-all"
      >
        Travar Peça (Espaço)
      </button>
    </div>
  );
}
