import type { AssistantPhase } from '../types';

interface WaveformProps {
  phase: AssistantPhase;
  compact?: boolean;
}

const BARS = [0.42, 0.78, 1, 0.62, 0.45];

export function Waveform({ phase, compact = false }: WaveformProps) {
  const animated =
    phase === 'listening' ||
    phase === 'awake' ||
    phase === 'thinking' ||
    phase === 'running' ||
    phase === 'speaking';

  const barColor =
    phase === 'speaking' || phase === 'awake' || phase === 'running'
      ? 'bg-[#F09D58]'
      : phase === 'error'
        ? 'bg-rose-400'
        : phase === 'ignored'
          ? 'bg-[#E8F7FF]/40'
          : animated
            ? 'bg-[#4BD6FF]'
            : 'bg-[#4BD6FF]/65';

  const maxHeight = compact ? 14 : 18;

  return (
    <div
      className="flex items-center justify-center gap-[3px]"
      style={{ height: maxHeight }}
      aria-hidden="true"
    >
      {BARS.map((scale, index) => (
        <span
          key={index}
          className={`w-[2px] rounded-full transition-colors duration-200 ${barColor} ${
            animated ? 'jarvis-wave-bar' : ''
          }`}
          style={{
            height: `${Math.round(maxHeight * (animated ? scale : 0.36))}px`,
            animationDelay: `${index * 95}ms`,
            animationDuration: phase === 'thinking' || phase === 'running' ? '640ms' : '960ms',
          }}
        />
      ))}
    </div>
  );
}
