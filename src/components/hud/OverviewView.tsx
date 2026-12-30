import { Activity, Cpu, Mic, Radar } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AssistantPhase, ChatSession, IslandSettings, VoiceStatusResponse } from '../../types';
import { ArcEmblem } from './ArcEmblem';

interface OverviewViewProps {
  phase: AssistantPhase;
  settings: IslandSettings;
  voiceStatus: VoiceStatusResponse;
  activeSession: ChatSession;
  lastLatencyMs: number;
  isListening: boolean;
  isSpeaking: boolean;
  onOpenTasks: () => void;
  onToggleMic: () => void;
}

export function OverviewView({
  phase,
  settings,
  voiceStatus,
  activeSession,
  lastLatencyMs,
  isListening,
  isSpeaking,
  onOpenTasks,
  onToggleMic,
}: OverviewViewProps) {
  const reduced = settings.animationSpeed === 'reduced';
  const msgCount = activeSession.messages.length;
  const providerName =
    settings.providerMode === 'demo'
      ? 'Demo Sim'
      : settings.providerMode === 'server-proxy'
        ? voiceStatus.geminiConfigured
          ? 'Gemini Proxy'
          : voiceStatus.groqConfigured
            ? 'Groq Proxy'
            : 'Proxy (No Key)'
        : settings.customModel || 'Custom API';

  const voiceModeLabel = isSpeaking
    ? 'Speaking'
    : isListening
      ? 'Listening'
      : settings.autoSpeak
        ? 'Ready'
        : 'Muted';

  const bars = [0.4, 0.72, 0.55, 0.96, 0.65, 0.85, 0.45, 0.78, 0.52, 0.9, 0.62, 0.38];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
        {/* Card 1: Arc Power Core */}
        <motion.div
          whileHover={reduced ? undefined : { y: -2 }}
          transition={{ duration: 0.18 }}
          className="hud-card flex flex-col justify-between rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Arc Power Core
            </h3>
            <Activity className="h-3.5 w-3.5 text-[#4BD6FF]/80" />
          </div>
          <div className="my-3 flex items-center justify-center">
            <ArcEmblem size={64} active={phase === 'running' || phase === 'thinking'} reduced={reduced} />
          </div>
          <div className="space-y-1 text-center">
            <p className="text-lg font-semibold text-[#E8F7FF] tabular-nums">100% Stable</p>
            <p className="text-xs text-[#E8F7FF]/60">
              {settings.animationSpeed === '60hz' ? '60 Hz Locked' : settings.animationSpeed === 'snappy' ? 'Snappy Springs' : 'Reduced Motion'}
            </p>
          </div>
        </motion.div>

        {/* Card 2: Neural Net */}
        <motion.button
          type="button"
          onClick={onOpenTasks}
          whileHover={reduced ? undefined : { y: -2 }}
          transition={{ duration: 0.18 }}
          className="hud-card flex flex-col justify-between rounded-xl p-4 text-left cursor-pointer transition-colors hover:border-[#4BD6FF]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BD6FF]"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Neural Net
            </h3>
            <Cpu className="h-3.5 w-3.5 text-[#F09D58]" />
          </div>
          <div className="my-3 flex h-16 items-center justify-center">
            <svg viewBox="0 0 120 60" className="h-full w-full max-w-[140px]" aria-hidden="true">
              {[
                [18, 15, 58, 12], [18, 15, 58, 30], [18, 30, 58, 12], [18, 30, 58, 48],
                [18, 45, 58, 30], [18, 45, 58, 48],
                [58, 12, 102, 22], [58, 30, 102, 22], [58, 30, 102, 40], [58, 48, 102, 40],
              ].map(([x1, y1, x2, y2], idx) => (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#4BD6FF"
                  strokeOpacity={phase === 'thinking' || phase === 'running' ? '0.68' : '0.3'}
                  strokeWidth="1.2"
                />
              ))}
              {[
                [18, 15], [18, 30], [18, 45],
                [58, 12], [58, 30], [58, 48],
                [102, 22], [102, 40],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={idx >= 6 ? 4 : 3.2}
                  fill={idx >= 6 ? '#F09D58' : '#E8F7FF'}
                />
              ))}
            </svg>
          </div>
          <div className="space-y-1 text-center">
            <p className="text-lg font-semibold text-[#E8F7FF] truncate">{providerName}</p>
            <p className="text-xs text-[#E8F7FF]/60 tabular-nums">
              {msgCount} msgs · {lastLatencyMs > 0 ? `${lastLatencyMs}ms` : 'Ready'}
            </p>
          </div>
        </motion.button>

        {/* Card 3: Voice Synthesizer */}
        <motion.button
          type="button"
          onClick={onToggleMic}
          whileHover={reduced ? undefined : { y: -2 }}
          transition={{ duration: 0.18 }}
          className="hud-card flex flex-col justify-between rounded-xl p-4 text-left cursor-pointer transition-colors hover:border-[#4BD6FF]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BD6FF]"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Voice Synth
            </h3>
            <Mic className="h-3.5 w-3.5 text-[#4BD6FF]" />
          </div>
          <div className="my-3 flex h-16 items-center justify-center gap-1.5" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                className={isListening || isSpeaking ? 'jarvis-wave-bar w-1 rounded-full' : 'w-1 rounded-full'}
                style={{
                  height: `${Math.round(h * 46)}px`,
                  background: i % 3 === 0 ? '#F09D58' : '#4BD6FF',
                  opacity: isListening || isSpeaking ? 0.95 : 0.42,
                  animationDelay: `${i * 70}ms`,
                }}
              />
            ))}
          </div>
          <div className="space-y-1 text-center">
            <p className="text-lg font-semibold text-[#E8F7FF]">{voiceModeLabel}</p>
            <p className="text-xs text-[#E8F7FF]/60">
              {settings.speechLang} · {settings.voiceEngine}
            </p>
          </div>
        </motion.button>

        {/* Card 4: HUD Sensor Matrix */}
        <motion.div
          whileHover={reduced ? undefined : { y: -2 }}
          transition={{ duration: 0.18 }}
          className="hud-card flex flex-col justify-between rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
              Sensor Matrix
            </h3>
            <Radar className="h-3.5 w-3.5 text-[#4BD6FF]" />
          </div>
          <div className="my-3 flex h-16 items-center justify-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#4BD6FF]/35">
              <div className="h-10 w-10 rounded-full border border-[#4BD6FF]/25" />
              <motion.div
                className="absolute inset-0 rounded-full border-t-2 border-r border-[#F09D58]/80 border-l-transparent border-b-transparent"
                animate={reduced ? undefined : { rotate: 360 }}
                transition={reduced ? undefined : { repeat: Infinity, ease: 'linear', duration: 4.2 }}
                style={{ willChange: 'transform' }}
              />
              <span className="h-2 w-2 rounded-full bg-[#F09D58]" />
            </div>
          </div>
          <div className="space-y-1 text-center">
            <p className="text-lg font-semibold text-[#E8F7FF]">
              {settings.useVision ? 'Vision On' : 'UI Tree Only'}
            </p>
            <p className="text-xs text-[#E8F7FF]/60">
              {settings.bridgeEnabled ? 'Bridge Enabled' : 'Standalone Mode'}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Bottom Diagnostics Bar */}
      <div className="hud-card flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl px-5 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#E8F7FF]/85">
            Diagnostics
          </span>
          <span className="text-[#4BD6FF] tabular-nums">
            Refresh: 60 Hz
          </span>
          <span className="text-[#E8F7FF]/35" aria-hidden="true">·</span>
          <span className="text-[#E8F7FF]/75">
            Memory: {settings.memoryTurns} turns
          </span>
          <span className="text-[#E8F7FF]/35" aria-hidden="true">·</span>
          <span className="text-[#E8F7FF]/75">
            Capture: {settings.useVision ? 'UI Tree + PNG' : 'UI Tree Only'}
          </span>
        </div>
        <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#F09D58]">
          {phase === 'error' ? 'Threat Level: Elevated' : 'Thermal Stability: Optimal'}
        </div>
      </div>
    </div>
  );
}
