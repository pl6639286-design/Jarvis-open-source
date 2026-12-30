import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp, GripHorizontal, MoreVertical } from 'lucide-react';
import { useRef, useState } from 'react';
import { BridgePanel } from './BridgePanel';
import { ArcEmblem } from './hud/ArcEmblem';
import { DropdownMenu } from './hud/DropdownMenu';
import { HudModals } from './hud/HudModals';
import { OverviewView } from './hud/OverviewView';
import { TasksView } from './hud/TasksView';
import { Waveform } from './Waveform';
import type {
  AssistantPhase,
  ChatSession,
  HudTab,
  IslandSettings,
  ModalKind,
  TaskRun,
  VoiceStatusResponse,
} from '../types';

interface DynamicIslandProps {
  expanded: boolean;
  activeTab: HudTab;
  menuOpen: boolean;
  activeModal: ModalKind;
  phase: AssistantPhase;
  isListening: boolean;
  isSpeaking: boolean;
  sessions: ChatSession[];
  activeSession: ChatSession;
  activeTask: TaskRun;
  settings: IslandSettings;
  voiceStatus: VoiceStatusResponse;
  historySearch: string;
  lastLatencyMs: number;
  onToggleExpand: () => void;
  onTabChange: (tab: HudTab) => void;
  onToggleMenu: () => void;
  onNewChat: () => void;
  onOpenModal: (kind: ModalKind) => void;
  onCloseModal: () => void;
  onSearchChange: (q: string) => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onClearActive: () => void;
  onClearAll: () => void;
  onToggleMic: () => void;
  onUpdateSettings: (patch: Partial<IslandSettings>) => void;
  onSubmitPrompt: (prompt: string, attachmentName?: string) => void;
}

export function DynamicIsland({
  expanded,
  activeTab,
  menuOpen,
  activeModal,
  phase,
  isListening,
  isSpeaking,
  sessions,
  activeSession,
  activeTask,
  settings,
  voiceStatus,
  historySearch,
  lastLatencyMs,
  onToggleExpand,
  onTabChange,
  onToggleMenu,
  onNewChat,
  onOpenModal,
  onCloseModal,
  onSearchChange,
  onSelectSession,
  onDeleteSession,
  onClearActive,
  onClearAll,
  onToggleMic,
  onUpdateSettings,
  onSubmitPrompt,
}: DynamicIslandProps) {
  const reduced = settings.animationSpeed === 'reduced';
  const springTransition = reduced
    ? { duration: 0.12 }
    : settings.animationSpeed === 'snappy'
      ? { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.8 }
      : { type: 'spring' as const, stiffness: 280, damping: 28, mass: 0.9 };

  const statusColor =
    phase === 'running' || phase === 'speaking' || phase === 'awake'
      ? '#F09D58'
      : phase === 'error'
        ? '#FB7185'
        : '#4BD6FF';

  const modeBadge =
    phase === 'running'
      ? 'Executing'
      : phase === 'thinking'
        ? 'Thinking'
        : phase === 'speaking'
          ? 'Speaking'
          : isListening
            ? 'Listening'
            : settings.providerMode === 'demo'
              ? 'Demo Mode'
              : settings.providerMode === 'server-proxy'
                ? 'Server Proxy'
                : 'Custom API';

  const tabs: Array<{ id: HudTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'bridge', label: 'Bridge' },
  ];

  const [hudOffset, setHudOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; active: boolean }>({
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
    active: false,
  });

  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, [role="tab"], input, select, textarea, a')) return;
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: hudOffset.x,
      oy: hudOffset.y,
      active: true,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const maxX = Math.max(80, Math.floor(window.innerWidth * 0.42));
    const maxY = Math.max(60, Math.floor(window.innerHeight * 0.65));
    const nx = Math.max(-maxX, Math.min(maxX, dragRef.current.ox + (e.clientX - dragRef.current.sx)));
    const ny = Math.max(0, Math.min(maxY, dragRef.current.oy + (e.clientY - dragRef.current.sy)));
    setHudOffset({ x: nx, y: ny });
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

  return (
    <>
      <div
        className="fixed top-3 left-1/2 z-30 w-[calc(100%-24px)] max-w-[1040px] flex justify-center pointer-events-none"
        style={{
          transform: `translate(calc(-50% + ${expanded ? hudOffset.x : 0}px), ${expanded ? hudOffset.y : 0}px)`,
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!expanded ? (
            <motion.button
              key="pill"
              type="button"
              layout
              onClick={onToggleExpand}
              aria-expanded={false}
              aria-label="Expand J.A.R.V.I.S. Dynamic Island"
              initial={{ opacity: 0, scale: 0.92, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -6 }}
              transition={springTransition}
              style={{ willChange: 'transform, opacity' }}
              className="pointer-events-auto hud-pill-glow inline-flex items-center gap-3 rounded-full px-4 py-2 cursor-pointer transition-colors hover:border-[#4BD6FF]/65"
            >
              <ArcEmblem size={22} active={phase === 'running' || phase === 'thinking'} reduced={reduced} />
              <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#E8F7FF] whitespace-nowrap">
                J.A.R.V.I.S.
              </span>
              <Waveform phase={phase} compact />
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{
                  backgroundColor: statusColor,
                  boxShadow: `0 0 8px ${statusColor}`,
                }}
                aria-hidden="true"
              />
            </motion.button>
          ) : (
            <motion.div
              key="hud"
              layout
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={springTransition}
              style={{ willChange: 'transform, opacity' }}
              className={`pointer-events-auto hud-glass relative w-full rounded-2xl ${
                settings.compactMode ? 'p-3 sm:p-4' : 'p-4 sm:p-5'
              }`}
            >
              {/* Draggable Header (double-click to re-center) */}
              <div
                onPointerDown={onHeaderPointerDown}
                onPointerMove={onHeaderPointerMove}
                onPointerUp={onHeaderPointerUp}
                onPointerCancel={onHeaderPointerUp}
                onDoubleClick={() => setHudOffset({ x: 0, y: 0 })}
                title="Drag to move · Double-click to re-center"
                className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#4BD6FF]/16 pb-3 cursor-grab active:cursor-grabbing select-none"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripHorizontal className="h-4 w-4 text-[#4BD6FF]/45 shrink-0 hidden sm:block" aria-hidden="true" />
                  <ArcEmblem
                    size={30}
                    active={phase === 'running' || phase === 'thinking'}
                    tone={phase === 'running' ? 'amber' : 'cyan'}
                    reduced={reduced}
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.18em] text-[#E8F7FF] leading-none">
                      J.A.R.V.I.S.
                    </h2>
                    <p className="mt-1 text-xs text-[#4BD6FF]/85 whitespace-nowrap">
                      {modeBadge} · 60 Hz
                    </p>
                  </div>
                </div>

                {/* Centered Tab Switcher */}
                <div
                  role="tablist"
                  aria-label="J.A.R.V.I.S. views"
                  className="flex items-center gap-1 rounded-xl border border-[#4BD6FF]/18 bg-[#060B10]/70 p-1"
                >
                  {tabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onTabChange(tab.id)}
                        className={`relative whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#4BD6FF] text-[#060B10]'
                            : 'text-[#E8F7FF]/70 hover:text-[#E8F7FF]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Right Controls: Collapse + ⋮ Vertical Menu */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onToggleExpand}
                    aria-label="Collapse J.A.R.V.I.S. Dynamic Island"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#4BD6FF]/20 text-[#E8F7FF]/75 transition-colors hover:bg-[#4BD6FF]/12 hover:text-[#E8F7FF] cursor-pointer"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMenu}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-label="Open J.A.R.V.I.S. options menu"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#4BD6FF]/35 bg-[#4BD6FF]/10 text-[#4BD6FF] transition-colors hover:bg-[#4BD6FF]/22 cursor-pointer"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Zero-overlap Floating Glass Dropdown Menu */}
              <DropdownMenu
                open={menuOpen}
                onNewChat={onNewChat}
                onOpenModal={onOpenModal}
              />

              {/* Active View Content */}
              <div className="hud-scroll max-h-[calc(100vh-140px)] overflow-y-auto pr-0.5">
                {activeTab === 'overview' && (
                  <OverviewView
                    phase={phase}
                    settings={settings}
                    voiceStatus={voiceStatus}
                    activeSession={activeSession}
                    lastLatencyMs={lastLatencyMs}
                    isListening={isListening}
                    isSpeaking={isSpeaking}
                    onOpenTasks={() => onTabChange('tasks')}
                    onToggleMic={onToggleMic}
                  />
                )}
                {activeTab === 'tasks' && (
                  <TasksView
                    task={activeTask}
                    isListening={isListening}
                    reduced={reduced}
                    onToggleMic={onToggleMic}
                    onSubmitPrompt={onSubmitPrompt}
                  />
                )}
                {activeTab === 'bridge' && (
                  <BridgePanel
                    settings={settings}
                    onUpdateSettings={onUpdateSettings}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <HudModals
        activeModal={activeModal}
        sessions={sessions}
        activeSession={activeSession}
        settings={settings}
        voiceStatus={voiceStatus}
        historySearch={historySearch}
        onClose={onCloseModal}
        onSearchChange={onSearchChange}
        onSelectSession={onSelectSession}
        onDeleteSession={onDeleteSession}
        onClearActive={onClearActive}
        onClearAll={onClearAll}
        onUpdateSettings={onUpdateSettings}
      />
    </>
  );
}
