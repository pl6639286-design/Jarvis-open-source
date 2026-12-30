import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Mic, MicOff } from 'lucide-react';
import type { AssistantPhase } from '../types';
import { WIDGET_POS_STORAGE_KEY } from '../utils/history';
import { Waveform } from './Waveform';

interface FloatingWidgetProps {
  phase: AssistantPhase;
  isListening: boolean;
  isSpeaking: boolean;
  lastSummary: string;
  onToggleMic: () => void;
  onOpenIsland: () => void;
}

interface WidgetPosition {
  x: number;
  y: number;
}

function getDefaultPosition(): WidgetPosition {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  return {
    x: Math.max(16, window.innerWidth - 284),
    y: Math.max(16, window.innerHeight - 86),
  };
}

function clampPosition(pos: WidgetPosition): WidgetPosition {
  if (typeof window === 'undefined') return pos;
  const maxX = Math.max(12, window.innerWidth - 270);
  const maxY = Math.max(12, window.innerHeight - 70);
  return {
    x: Math.min(Math.max(12, pos.x), maxX),
    y: Math.min(Math.max(12, pos.y), maxY),
  };
}

export function FloatingWidget({
  phase,
  isListening,
  isSpeaking,
  lastSummary,
  onToggleMic,
  onOpenIsland,
}: FloatingWidgetProps) {
  const [position, setPosition] = useState<WidgetPosition>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    try {
      const saved = localStorage.getItem(WIDGET_POS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WidgetPosition;
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return clampPosition(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
    return getDefaultPosition();
  });

  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  useEffect(() => {
    const onResize = () => setPosition((prev) => clampPosition(prev));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WIDGET_POS_STORAGE_KEY, JSON.stringify(position));
    } catch {
      // ignore errors
    }
  }, [position]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest('button')) return;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        originX: position.x,
        originY: position.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [position.x, position.y]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setPosition(
      clampPosition({
        x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
      })
    );
  }, []);

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const label = isSpeaking
    ? 'Speaking'
    : isListening
      ? 'Listening'
      : phase === 'running'
        ? 'Running Task'
        : phase === 'thinking'
          ? 'Thinking'
          : 'Standby';

  return (
    <div
      role="region"
      aria-label="Floating J.A.R.V.I.S. quick widget"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        willChange: 'transform',
      }}
      className="hud-pill-glow fixed top-0 left-0 z-20 hidden sm:flex w-[258px] items-center gap-2.5 rounded-full px-3 py-2 cursor-grab active:cursor-grabbing select-none"
    >
      <Waveform phase={phase} compact />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4BD6FF] leading-none">
          {label}
        </p>
        <p className="mt-1 truncate text-xs text-[#E8F7FF]/75 leading-none">{lastSummary}</p>
      </div>
      <button
        type="button"
        onClick={onToggleMic}
        aria-label={isListening ? 'Pause microphone' : 'Start microphone'}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
          isListening
            ? 'bg-[#F09D58]/20 text-[#F09D58]'
            : 'bg-[#4BD6FF]/12 text-[#4BD6FF] hover:bg-[#4BD6FF]/25'
        }`}
      >
        {isListening ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        onClick={onOpenIsland}
        aria-label="Open Dynamic Island"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#E8F7FF]/70 transition-colors hover:bg-[#4BD6FF]/15 hover:text-[#E8F7FF] cursor-pointer"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
