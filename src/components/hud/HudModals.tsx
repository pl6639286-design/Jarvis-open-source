import { AnimatePresence, motion } from 'framer-motion';
import { Download, GripHorizontal, Search, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatSessionAsJson, formatSessionAsMarkdown } from '../../services/storage';
import type {
  ChatSession,
  IslandSettings,
  ModalKind,
  ProviderMode,
  VoiceStatusResponse,
} from '../../types';
import { formatShortTime } from '../../utils/history';

interface HudModalsProps {
  activeModal: ModalKind;
  sessions: ChatSession[];
  activeSession: ChatSession;
  settings: IslandSettings;
  voiceStatus: VoiceStatusResponse;
  historySearch: string;
  onClose: () => void;
  onSearchChange: (q: string) => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onClearActive: () => void;
  onClearAll: () => void;
  onUpdateSettings: (patch: Partial<IslandSettings>) => void;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const MODAL_TITLES: Record<Exclude<ModalKind, null>, string> = {
  history: 'Chat History',
  endpoints: 'API Keys & Endpoints',
  models: 'Model Selector',
  voice: 'Voice & Mic Settings',
  memory: 'Memory & System Prompt',
  export: 'Export / Clear Chat',
  preferences: 'Preferences & Theme',
};

export function HudModals({
  activeModal,
  sessions,
  activeSession,
  settings,
  voiceStatus,
  historySearch,
  onClose,
  onSearchChange,
  onSelectSession,
  onDeleteSession,
  onClearActive,
  onClearAll,
  onUpdateSettings,
}: HudModalsProps) {
  const [promptDraft, setPromptDraft] = useState(settings.systemPrompt);
  const [endpointDraft, setEndpointDraft] = useState(settings.customEndpointUrl);
  const [customModelDraft, setCustomModelDraft] = useState(settings.customModel);
  const [exportNote, setExportNote] = useState('');
  const [modalOffset, setModalOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; active: boolean }>({
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
    active: false,
  });

  useEffect(() => {
    setModalOffset({ x: 0, y: 0 });
  }, [activeModal]);

  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: modalOffset.x,
      oy: modalOffset.y,
      active: true,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const maxX = Math.max(80, Math.floor(window.innerWidth * 0.4));
    const maxY = Math.max(60, Math.floor(window.innerHeight * 0.35));
    setModalOffset({
      x: Math.max(-maxX, Math.min(maxX, dragRef.current.ox + (e.clientX - dragRef.current.sx))),
      y: Math.max(-maxY, Math.min(maxY, dragRef.current.oy + (e.clientY - dragRef.current.sy))),
    });
  };

  const onHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  };

  const filteredSessions = sessions.filter((s) => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  return (
    <AnimatePresence>
      {activeModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ transform: `translate(${modalOffset.x}px, ${modalOffset.y}px)` }}
            className="w-full max-w-lg"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={MODAL_TITLES[activeModal]}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="hud-glass flex max-h-[82vh] w-full flex-col overflow-hidden rounded-2xl"
            >
            <div
              onPointerDown={onHeaderPointerDown}
              onPointerMove={onHeaderPointerMove}
              onPointerUp={onHeaderPointerUp}
              onPointerCancel={onHeaderPointerUp}
              onDoubleClick={() => setModalOffset({ x: 0, y: 0 })}
              title="Drag to move · Double-click to re-center"
              className="flex items-center justify-between border-b border-[#4BD6FF]/18 px-5 py-3.5 cursor-grab active:cursor-grabbing select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <GripHorizontal className="h-4 w-4 text-[#4BD6FF]/45 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#E8F7FF]">
                  {MODAL_TITLES[activeModal]}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#E8F7FF]/70 transition-colors hover:bg-[#4BD6FF]/14 hover:text-[#E8F7FF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="hud-scroll overflow-y-auto p-5 space-y-4 text-sm text-[#E8F7FF]/90">
              {activeModal === 'history' && (
                <>
                  <div className="flex items-center gap-2 rounded-lg border border-[#4BD6FF]/20 bg-[#060B10]/70 px-3 py-2">
                    <Search className="h-4 w-4 text-[#4BD6FF]/75" />
                    <input
                      type="search"
                      value={historySearch}
                      onChange={(e) => onSearchChange(e.target.value)}
                      placeholder="Search saved conversations..."
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#E8F7FF] placeholder:text-[#E8F7FF]/40 outline-none"
                    />
                  </div>
                  <div className="divide-y divide-[#4BD6FF]/12">
                    {filteredSessions.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                        <button
                          type="button"
                          onClick={() => onSelectSession(s.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer hover:text-[#4BD6FF] transition-colors"
                        >
                          <p className="truncate font-semibold">
                            {s.id === activeSession.id ? '● ' : ''}
                            {s.title}
                          </p>
                          <p className="text-xs text-[#E8F7FF]/55 tabular-nums">
                            {s.messages.length} msgs · {formatShortTime(s.updatedAt)}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          aria-label={`Delete session ${s.title}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#E8F7FF]/50 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {filteredSessions.length === 0 && (
                      <p className="py-6 text-center text-xs text-[#E8F7FF]/55">No matching sessions found.</p>
                    )}
                  </div>
                </>
              )}

              {activeModal === 'endpoints' && (
                <>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4BD6FF]">
                      Provider Mode
                    </p>
                    {(
                      [
                        ['demo', 'Demo Simulation', 'Instant local pipeline preview without any API key'],
                        ['server-proxy', 'Server Proxy (/api/command)', 'Calls Gemini / Groq via server .env secrets safely'],
                        ['custom-openai', 'Custom OpenAI-Compatible / Local', 'Ollama, LM Studio, or local HTTP proxy URL'],
                      ] as Array<[ProviderMode, string, string]>
                    ).map(([mode, title, desc]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateSettings({ providerMode: mode })}
                        className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          settings.providerMode === mode
                            ? 'border-[#4BD6FF] bg-[#4BD6FF]/12'
                            : 'border-[#4BD6FF]/16 bg-[#060B10]/55 hover:border-[#4BD6FF]/35'
                        }`}
                      >
                        <p className="font-semibold text-[#E8F7FF]">{title}</p>
                        <p className="text-xs text-[#E8F7FF]/60">{desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#4BD6FF]/16 bg-[#060B10]/60 p-3 text-xs space-y-1">
                    <p className="font-semibold text-[#E8F7FF]">Server Proxy Status</p>
                    <p className="text-[#E8F7FF]/70">
                      Gemini: {voiceStatus.geminiConfigured ? 'Configured' : 'Not set'} · Groq: {voiceStatus.groqConfigured ? 'Configured' : 'Not set'} · ElevenLabs: {voiceStatus.elevenLabsConfigured ? 'Configured' : 'Not set'}
                    </p>
                    <p className="text-[#E8F7FF]/50">
                      Cloud API keys stay inside server <span className="font-mono">.env</span> (or local <span className="font-mono">jarvis_desktop.py</span> <span className="font-mono">.env</span>) and are never hardcoded in browser code.
                    </p>
                  </div>

                  {settings.providerMode === 'custom-openai' && (
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs text-[#E8F7FF]/75">Endpoint URL</span>
                        <input
                          type="url"
                          value={endpointDraft}
                          onChange={(e) => setEndpointDraft(e.target.value)}
                          placeholder="http://localhost:11434/v1/chat/completions"
                          className="w-full rounded-lg border border-[#4BD6FF]/22 bg-[#060B10]/80 px-3 py-2 font-mono text-xs text-[#E8F7FF] outline-none focus:border-[#4BD6FF]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs text-[#E8F7FF]/75">Model Name</span>
                        <input
                          type="text"
                          value={customModelDraft}
                          onChange={(e) => setCustomModelDraft(e.target.value)}
                          placeholder="llama3.2"
                          className="w-full rounded-lg border border-[#4BD6FF]/22 bg-[#060B10]/80 px-3 py-2 font-mono text-xs text-[#E8F7FF] outline-none focus:border-[#4BD6FF]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSettings({
                            customEndpointUrl: endpointDraft.trim(),
                            customModel: customModelDraft.trim() || 'llama3.2',
                          });
                          onClose();
                        }}
                        className="rounded-lg bg-[#4BD6FF] px-4 py-2 text-xs font-semibold text-[#060B10] hover:bg-[#7BE2FF] cursor-pointer"
                      >
                        Save Endpoint
                      </button>
                    </div>
                  )}
                </>
              )}

              {activeModal === 'models' && (
                <div className="space-y-2">
                  {[
                    ['gemini-3.5-flash-lite', 'Fast primary reasoning & Hinglish replies'],
                    ['gemini-3.8-flash', 'Latest Flash for complex agentic planning'],
                    ['gemini-3.6-flash', 'Balanced fast multimodal workhorse'],
                    ['llama-3.3-70b-versatile', 'Groq free-tier fallback model'],
                    ['llama-3.1-8b-instant', 'Ultra-fast Groq responses'],
                  ].map(([model, desc]) => (
                    <button
                      key={model}
                      type="button"
                      onClick={() => onUpdateSettings({ selectedModel: model })}
                      className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        settings.selectedModel === model
                          ? 'border-[#4BD6FF] bg-[#4BD6FF]/12'
                          : 'border-[#4BD6FF]/16 bg-[#060B10]/55 hover:border-[#4BD6FF]/35'
                      }`}
                    >
                      <p className="font-mono text-xs font-semibold text-[#E8F7FF]">{model}</p>
                      <p className="text-xs text-[#E8F7FF]/60">{desc}</p>
                    </button>
                  ))}
                  <label className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#F09D58]/25 bg-[#F09D58]/8 p-3 cursor-pointer">
                    <div>
                      <p className="text-sm font-semibold text-[#F09D58]">Desktop Vision Screenshot Mode</p>
                      <p className="text-xs text-[#E8F7FF]/60">
                        OFF = UI-tree text only (fast). ON = attach PNG screenshot in desktop script.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.useVision}
                      onChange={(e) => onUpdateSettings({ useVision: e.target.checked })}
                      className="h-4 w-4 accent-[#F09D58]"
                    />
                  </label>
                </div>
              )}

              {activeModal === 'voice' && (
                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span>Auto-speak J.A.R.V.I.S. replies</span>
                    <input
                      type="checkbox"
                      checked={settings.autoSpeak}
                      onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
                      className="h-4 w-4 accent-[#4BD6FF]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span>Require wake word on typed commands</span>
                    <input
                      type="checkbox"
                      checked={settings.requireWakeWordOnText}
                      onChange={(e) => onUpdateSettings({ requireWakeWordOnText: e.target.checked })}
                      className="h-4 w-4 accent-[#4BD6FF]"
                    />
                  </label>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4BD6FF]">
                      Speech Recognition Language
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['en-IN', 'hi-IN', 'en-US'] as const).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => onUpdateSettings({ speechLang: lang })}
                          className={`rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                            settings.speechLang === lang
                              ? 'border-[#4BD6FF] bg-[#4BD6FF]/16 text-[#E8F7FF]'
                              : 'border-[#4BD6FF]/18 text-[#E8F7FF]/65'
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4BD6FF]">
                      TTS Voice Engine
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(['auto', 'elevenlabs', 'gemini', 'browser'] as const).map((eng) => (
                        <button
                          key={eng}
                          type="button"
                          onClick={() => onUpdateSettings({ voiceEngine: eng })}
                          className={`rounded-lg border py-2 text-xs font-semibold capitalize cursor-pointer ${
                            settings.voiceEngine === eng
                              ? 'border-[#4BD6FF] bg-[#4BD6FF]/16 text-[#E8F7FF]'
                              : 'border-[#4BD6FF]/18 text-[#E8F7FF]/65'
                          }`}
                        >
                          {eng}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeModal === 'memory' && (
                <div className="space-y-3">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#4BD6FF]">
                      Rolling Memory Turns: {settings.memoryTurns}
                    </p>
                    <input
                      type="range"
                      min={6}
                      max={60}
                      step={2}
                      value={settings.memoryTurns}
                      onChange={(e) => onUpdateSettings({ memoryTurns: Number(e.target.value) })}
                      className="w-full accent-[#4BD6FF]"
                    />
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#4BD6FF]">
                      System Prompt
                    </span>
                    <textarea
                      rows={6}
                      value={promptDraft}
                      onChange={(e) => setPromptDraft(e.target.value)}
                      className="w-full rounded-xl border border-[#4BD6FF]/22 bg-[#060B10]/80 p-3 text-xs leading-relaxed text-[#E8F7FF] outline-none focus:border-[#4BD6FF]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ systemPrompt: promptDraft.trim() || settings.systemPrompt });
                      onClose();
                    }}
                    className="rounded-lg bg-[#4BD6FF] px-4 py-2 text-xs font-semibold text-[#060B10] hover:bg-[#7BE2FF] cursor-pointer"
                  >
                    Save Memory Prompt
                  </button>
                </div>
              )}

              {activeModal === 'export' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#E8F7FF]/70">
                    Active session <span className="font-semibold text-[#E8F7FF]">{activeSession.title}</span> has{' '}
                    <span className="tabular-nums">{activeSession.messages.length}</span> messages.
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadFile(
                          `${activeSession.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase() || 'jarvis'}.json`,
                          formatSessionAsJson(activeSession),
                          'application/json'
                        );
                        setExportNote('Exported JSON successfully.');
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#4BD6FF]/28 bg-[#4BD6FF]/10 py-2.5 text-xs font-semibold text-[#E8F7FF] hover:bg-[#4BD6FF]/20 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        downloadFile(
                          `${activeSession.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase() || 'jarvis'}.md`,
                          formatSessionAsMarkdown(activeSession),
                          'text/markdown'
                        );
                        setExportNote('Exported Markdown successfully.');
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#4BD6FF]/28 bg-[#4BD6FF]/10 py-2.5 text-xs font-semibold text-[#E8F7FF] hover:bg-[#4BD6FF]/20 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Markdown
                    </button>
                  </div>
                  {exportNote && <p className="text-xs text-[#4BD6FF]">{exportNote}</p>}
                  <div className="border-t border-[#4BD6FF]/15 pt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearActive();
                        setExportNote('Active session cleared.');
                      }}
                      className="rounded-lg border border-[#F09D58]/35 px-3 py-2 text-xs font-semibold text-[#F09D58] hover:bg-[#F09D58]/10 cursor-pointer"
                    >
                      Clear Current Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setExportNote('All local chat history cleared.');
                      }}
                      className="rounded-lg border border-rose-500/35 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/12 cursor-pointer"
                    >
                      Delete All History
                    </button>
                  </div>
                </div>
              )}

              {activeModal === 'preferences' && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-semibold text-[#4BD6FF]">Glow Intensity</span>
                      <span className="font-mono tabular-nums">{Math.round(settings.glowIntensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={1.0}
                      step={0.05}
                      value={settings.glowIntensity}
                      onChange={(e) => onUpdateSettings({ glowIntensity: Number(e.target.value) })}
                      className="w-full accent-[#4BD6FF]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4BD6FF]">
                      Refresh Rate & Animation
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['60hz', '60 Hz Smooth'],
                          ['snappy', 'Snappy'],
                          ['reduced', 'Reduced'],
                        ] as const
                      ).map(([val, lbl]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onUpdateSettings({ animationSpeed: val })}
                          className={`rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                            settings.animationSpeed === val
                              ? 'border-[#4BD6FF] bg-[#4BD6FF]/16 text-[#E8F7FF]'
                              : 'border-[#4BD6FF]/18 text-[#E8F7FF]/65'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span>Compact Mode (tighter card padding)</span>
                    <input
                      type="checkbox"
                      checked={settings.compactMode}
                      onChange={(e) => onUpdateSettings({ compactMode: e.target.checked })}
                      className="h-4 w-4 accent-[#4BD6FF]"
                    />
                  </label>
                </div>
              )}
            </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
