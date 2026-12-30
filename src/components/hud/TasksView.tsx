import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Clock, Loader2, Mic, MicOff, Paperclip, Send, X } from 'lucide-react';
import type { TaskRun } from '../../types';
import { WireframeProjection } from './WireframeProjection';

interface TasksViewProps {
  task: TaskRun;
  isListening: boolean;
  reduced: boolean;
  onToggleMic: () => void;
  onSubmitPrompt: (prompt: string, attachmentName?: string) => void;
}

export function TasksView({
  task,
  isListening,
  reduced,
  onToggleMic,
  onSubmitPrompt,
}: TasksViewProps) {
  const [input, setInput] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [task.logs.length, reduced]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSubmitPrompt(trimmed, attachmentName ?? undefined);
    setInput('');
    setAttachmentName(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachmentName(`${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
    }
    e.target.value = '';
  };

  const statusBadge = (status: string, progress: number) => {
    if (status === 'done') return 'DONE';
    if (status === 'active') return `ACTIVE ${progress}%`;
    if (status === 'queued') return 'QUEUED';
    return 'PENDING';
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-stretch">
        {/* Left Card: TASK PIPELINE */}
        <section className="hud-card flex flex-col rounded-xl p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Task Pipeline
            </h3>
            <span className="font-mono text-[11px] text-[#E8F7FF]/75 tabular-nums">
              {task.completionPct}%
            </span>
          </div>

          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#122B38]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4BD6FF] to-[#F09D58] transition-transform duration-300 origin-left"
              style={{ transform: `scaleX(${Math.max(0.02, task.completionPct / 100)})` }}
            />
          </div>

          <ul className="space-y-2.5 flex-1">
            {task.steps.map((step) => (
              <li
                key={step.id}
                className="flex items-start justify-between gap-2.5 border-b border-[#4BD6FF]/10 pb-2 last:border-b-0 last:pb-0"
              >
                <div className="flex min-w-0 items-start gap-2">
                  {step.status === 'done' ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4BD6FF]" />
                  ) : step.status === 'active' ? (
                    <Loader2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F09D58] ${reduced ? '' : 'animate-spin'}`} />
                  ) : step.status === 'queued' ? (
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8F7FF]/55" />
                  ) : (
                    <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8F7FF]/30" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#E8F7FF] truncate">{step.title}</p>
                    <p className="text-[11px] leading-snug text-[#E8F7FF]/55">{step.detail}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap font-mono text-[10px] font-medium tabular-nums ${
                    step.status === 'done'
                      ? 'text-[#4BD6FF]'
                      : step.status === 'active'
                        ? 'text-[#F09D58]'
                        : 'text-[#E8F7FF]/45'
                  }`}
                >
                  {statusBadge(step.status, step.progress)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Center Hero Card: HOLOGRAPHIC PROJECTION */}
        <section className="hud-card flex flex-col rounded-xl p-4 lg:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Holographic Projection
            </h3>
            <span className="truncate text-[11px] text-[#E8F7FF]/60">{task.providerLabel}</span>
          </div>
          <p className="mb-2 line-clamp-2 text-xs text-[#E8F7FF]/75">{task.prompt}</p>
          <div className="flex-1">
            <WireframeProjection
              completionPct={task.completionPct}
              etaSeconds={task.etaSeconds}
              status={task.status}
              trend={task.trend}
              reduced={reduced}
            />
          </div>
        </section>

        {/* Right Card: LIVE AGENT LOGS */}
        <section className="hud-card flex flex-col rounded-xl p-4 lg:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Live Agent Logs
            </h3>
            <span className="font-mono text-[11px] text-[#E8F7FF]/55 tabular-nums">
              {task.logs.length} events
            </span>
          </div>
          <div className="hud-scroll max-h-[260px] flex-1 overflow-y-auto rounded-lg bg-[#060B10]/70 p-2.5 font-mono text-[11px] leading-relaxed">
            {task.logs.map((entry) => (
              <div key={entry.id} className="mb-1.5 last:mb-0">
                <span className="text-[#E8F7FF]/40 tabular-nums">[{entry.time}]</span>{' '}
                <span
                  className={
                    entry.level === 'done'
                      ? 'text-[#4BD6FF]'
                      : entry.level === 'step'
                        ? 'text-[#F09D58]'
                        : entry.level === 'err'
                          ? 'text-rose-400'
                          : 'text-[#E8F7FF]/80'
                  }
                >
                  {entry.message}
                </span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </section>
      </div>

      {/* Bottom Row: RESOURCE PROJECTION + Glowing Command Input Bar */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-center">
        <div className="hud-card rounded-xl px-4 py-3 lg:col-span-4">
          <h4 className="mb-2 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#E8F7FF]/80">
            Resource Projection
          </h4>
          <div className="space-y-1.5 text-xs">
            {[
              { label: 'CPU', pct: task.cpuPct, text: `${task.cpuPct}%`, color: 'bg-[#4BD6FF]' },
              { label: 'RAM', pct: task.ramPct, text: `${task.ramPct}%`, color: 'bg-[#F09D58]' },
              {
                label: 'Tokens',
                pct: Math.min(100, Math.round((task.tokensEst / 5000) * 100)),
                text: `${task.tokensEst.toLocaleString()} est`,
                color: 'bg-[#E8F7FF]',
              },
            ].map((bar) => (
              <div key={bar.label} className="grid grid-cols-[52px_1fr_64px] items-center gap-2">
                <span className="text-[#E8F7FF]/65">{bar.label}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#122B38]">
                  <div
                    className={`h-full rounded-full ${bar.color} transition-transform duration-300 origin-left`}
                    style={{ transform: `scaleX(${Math.max(0.03, bar.pct / 100)})` }}
                  />
                </div>
                <span className="text-right font-mono text-[11px] text-[#E8F7FF]/85 tabular-nums">
                  {bar.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="hud-card flex flex-col gap-2 rounded-xl px-3.5 py-2.5 lg:col-span-8">
          {attachmentName && (
            <div className="flex items-center justify-between gap-2 text-xs text-[#4BD6FF]">
              <span className="truncate">Attached: {attachmentName}</span>
              <button
                type="button"
                onClick={() => setAttachmentName(null)}
                aria-label="Remove attachment"
                className="text-[#E8F7FF]/60 hover:text-[#E8F7FF] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Attach file"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Attach file to command"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#E8F7FF]/70 transition-colors hover:bg-[#4BD6FF]/12 hover:text-[#4BD6FF] cursor-pointer"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMic}
              aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isListening
                  ? 'bg-[#F09D58]/20 text-[#F09D58]'
                  : 'text-[#E8F7FF]/70 hover:bg-[#4BD6FF]/12 hover:text-[#4BD6FF]'
              }`}
            >
              {isListening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask J.A.R.V.I.S. — try "Build a portfolio website"'
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-[15px] text-[#E8F7FF] placeholder:text-[#E8F7FF]/40 outline-none"
            />
            <button
              type="submit"
              aria-label="Send command"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#4BD6FF] text-[#060B10] transition-colors hover:bg-[#7BE2FF] cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
