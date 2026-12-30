import { useCallback, useEffect, useRef } from 'react';
import { ArrowRight, Layers, Mic, MicOff, Volume2 } from 'lucide-react';
import { DynamicIsland } from './components/DynamicIsland';
import { FloatingWidget } from './components/FloatingWidget';
import { useSpeechAssistant } from './hooks/useSpeechAssistant';
import { executeProviderPrompt } from './services/providerAdapter';
import { createInitialTaskRun } from './services/taskPlanner';
import { useJarvisStore } from './store/useJarvisStore';
import { isValidLocalBridgeUrl, parseWakeWord } from './utils/wakeWord';

const QUICK_PROMPTS = [
  'Build a portfolio website',
  'Search YouTube for Akshay Kumar comedy movie',
  'Explain 60 Hz frame pacing',
];

export default function App() {
  const {
    expanded,
    activeTab,
    menuOpen,
    activeModal,
    phase,
    lastIgnored,
    voiceStatus,
    sessions,
    activeSessionId,
    activeTask,
    settings,
    historySearch,
    lastLatencyMs,
    setExpanded,
    toggleExpanded,
    setActiveTab,
    toggleMenu,
    openModal,
    closeModal,
    setPhase,
    setInterimText,
    setLastIgnored,
    setCommandError,
    setVoiceStatus,
    setHistorySearch,
    setLastLatencyMs,
    newChat,
    selectSession,
    deleteSession,
    appendMessage,
    clearActiveSession,
    clearAllSessions,
    setActiveTask,
    updateActiveTask,
    appendTaskLog,
    archiveTask,
    updateSettings,
  } = useJarvisStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
  const pipelineTimersRef = useRef<number[]>([]);
  const awakeWindowRef = useRef<number | null>(null);
  const speakFnRef = useRef<
    (text: string, engine: typeof settings.voiceEngine) => Promise<'elevenlabs' | 'gemini' | 'browser' | 'none'>
  >(async () => 'none');

  // Sync dynamic glow intensity CSS variable cleanly
  useEffect(() => {
    document.documentElement.style.setProperty('--hud-glow-strength', String(settings.glowIntensity));
  }, [settings.glowIntensity]);

  // Load server provider configuration status once on mount
  useEffect(() => {
    fetch('/api/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setVoiceStatus(data);
      })
      .catch(() => {
        // offline or standalone prototype mode
      });
  }, [setVoiceStatus]);

  const clearPipelineTimers = useCallback(() => {
    for (const id of pipelineTimersRef.current) {
      window.clearTimeout(id);
    }
    pipelineTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearPipelineTimers();
  }, [clearPipelineTimers]);

  const runBridgeTask = useCallback(async (taskText: string) => {
    const current = useJarvisStore.getState().settings;
    if (!current.bridgeEnabled || !isValidLocalBridgeUrl(current.bridgeUrl)) return;
    try {
      await fetch(current.bridgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: taskText }),
      });
    } catch {
      // bridge offline — local jarvis_desktop.py handles execution
    }
  }, []);

  const submitPrompt = useCallback(
    async (rawPrompt: string, source: 'voice' | 'text', attachmentName?: string) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed) return;

      const state = useJarvisStore.getState();
      let commandToRun = trimmed;
      const checkWake = source === 'voice' || state.settings.requireWakeWordOnText;

      if (checkWake) {
        const parsed = parseWakeWord(trimmed);
        if (!parsed.triggered) {
          if (source === 'voice' && awakeWindowRef.current && Date.now() < awakeWindowRef.current) {
            awakeWindowRef.current = null;
          } else {
            setLastIgnored(trimmed);
            setPhase('ignored');
            window.setTimeout(() => {
              if (useJarvisStore.getState().phase === 'ignored') {
                setPhase('listening');
              }
            }, 2400);
            return;
          }
        } else if (parsed.awakeOnly) {
          awakeWindowRef.current = Date.now() + 8000;
          setPhase('awake');
          setExpanded(true);
          if (state.settings.autoSpeak) {
            void speakFnRef.current('Yes Sir, I am listening.', state.settings.voiceEngine);
          }
          return;
        } else {
          commandToRun = parsed.command;
          awakeWindowRef.current = null;
        }
      }

      clearPipelineTimers();
      setCommandError(null);
      setLastIgnored('');
      setExpanded(true);
      setActiveTab('tasks');
      setPhase('running');

      appendMessage({
        role: 'user',
        content: commandToRun,
        attachmentName,
      });

      const providerLabel =
        state.settings.providerMode === 'demo'
          ? 'Demo Simulation'
          : state.settings.providerMode === 'server-proxy'
            ? 'Server Proxy'
            : state.settings.customModel || 'Custom Endpoint';

      const { run, plan } = createInitialTaskRun(commandToRun, providerLabel);
      setActiveTask(run);

      const started = performance.now();

      // Drive step-by-step live demo / pipeline visualization smoothly
      const stepMs = state.settings.animationSpeed === 'reduced' ? 280 : state.settings.animationSpeed === 'snappy' ? 580 : 880;
      const providerPromise = executeProviderPrompt({
        prompt: attachmentName ? `${commandToRun}\n[Attached file: ${attachmentName}]` : commandToRun,
        history: (state.sessions.find((s) => s.id === state.activeSessionId)?.messages ?? []).slice(-state.settings.memoryTurns),
        settings: state.settings,
      });

      plan.forEach((tpl, idx) => {
        const midTimer = window.setTimeout(() => {
          updateActiveTask((prev) => {
            const pct = Math.round(((idx + 0.55) / plan.length) * 100);
            const steps = prev.steps.map((s, i) => {
              if (i < idx) return { ...s, status: 'done' as const, progress: 100 };
              if (i === idx) return { ...s, status: 'active' as const, progress: 55 };
              if (i === idx + 1) return { ...s, status: 'queued' as const, progress: 0 };
              return { ...s, status: 'pending' as const, progress: 0 };
            });
            return {
              ...prev,
              completionPct: pct,
              etaSeconds: Math.max(1, Math.ceil(((plan.length - idx - 0.5) * stepMs) / 1000)),
              cpuPct: tpl.cpuPeak,
              ramPct: tpl.ramPeak,
              tokensEst: prev.tokensEst + Math.round(tpl.estTokens * 0.45),
              steps,
              trend: [...prev.trend, { step: idx + 1, completion: pct, label: `S${idx + 1}` }],
            };
          });
          if (idx > 0) {
            appendTaskLog('step', tpl.logStart);
          }
        }, idx * stepMs + Math.round(stepMs * 0.35));

        const doneTimer = window.setTimeout(() => {
          updateActiveTask((prev) => {
            const pct = Math.round(((idx + 1) / plan.length) * 100);
            const steps = prev.steps.map((s, i) => {
              if (i <= idx) return { ...s, status: 'done' as const, progress: 100 };
              if (i === idx + 1) return { ...s, status: 'active' as const, progress: 15 };
              if (i === idx + 2) return { ...s, status: 'queued' as const, progress: 0 };
              return s;
            });
            return {
              ...prev,
              completionPct: pct,
              etaSeconds: Math.max(0, Math.ceil(((plan.length - idx - 1) * stepMs) / 1000)),
              steps,
            };
          });
          appendTaskLog('done', tpl.logDone);
        }, (idx + 1) * stepMs);

        pipelineTimersRef.current.push(midTimer, doneTimer);
      });

      const finalWaitMs = plan.length * stepMs + 120;
      const finishTimer = window.setTimeout(async () => {
        try {
          const result = await providerPromise;
          const elapsed = Math.round(performance.now() - started);
          setLastLatencyMs(elapsed);

          if (result.windowsUseTask) {
            void runBridgeTask(result.windowsUseTask);
          }

          appendMessage({
            role: 'assistant',
            content: result.reply,
            intent: result.intent,
            provider: result.providerLabel,
          });

          updateActiveTask((prev) => {
            const finished = {
              ...prev,
              status: 'completed' as const,
              completionPct: 100,
              etaSeconds: 0,
              providerLabel: result.providerLabel,
              tokensEst: result.tokensEst,
              summary: result.reply,
              steps: prev.steps.map((s) => ({ ...s, status: 'done' as const, progress: 100 })),
            };
            archiveTask(finished);
            return finished;
          });
          appendTaskLog('done', `Reply ready (${elapsed}ms): ${result.reply.slice(0, 120)}`);

          if (useJarvisStore.getState().settings.autoSpeak) {
            setPhase('speaking');
            await speakFnRef.current(result.reply, useJarvisStore.getState().settings.voiceEngine);
          }
          setPhase('idle');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Provider request failed.';
          setCommandError(msg);
          updateActiveTask((prev) => ({ ...prev, status: 'error', etaSeconds: 0 }));
          appendTaskLog('err', msg);
          appendMessage({ role: 'system', content: `Error: ${msg}` });
          setPhase('error');
        }
      }, finalWaitMs);

      pipelineTimersRef.current.push(finishTimer);
    },
    [
      appendMessage,
      appendTaskLog,
      archiveTask,
      clearPipelineTimers,
      runBridgeTask,
      setActiveTab,
      setActiveTask,
      setCommandError,
      setExpanded,
      setLastIgnored,
      setLastLatencyMs,
      setPhase,
      updateActiveTask,
    ]
  );

  const handleVoiceFinal = useCallback(
    (transcript: string) => {
      void submitPrompt(transcript, 'voice');
    },
    [submitPrompt]
  );

  const speech = useSpeechAssistant({
    lang: settings.speechLang,
    onFinalTranscript: handleVoiceFinal,
    onInterimTranscript: setInterimText,
  });

  useEffect(() => {
    speakFnRef.current = speech.speakText;
  }, [speech.speakText]);

  const handleToggleMic = useCallback(() => {
    if (speech.isListening) {
      speech.stopListening();
      setInterimText('');
      setPhase('idle');
    } else {
      speech.startListening();
      setPhase('listening');
    }
  }, [speech, setInterimText, setPhase]);

  const lastSummary =
    phase === 'ignored' && lastIgnored
      ? `No wake word in "${lastIgnored}"`
      : activeTask.status === 'running'
        ? activeTask.prompt
        : activeSession.messages.length > 0
          ? activeSession.messages[activeSession.messages.length - 1].content
          : 'Click pill to expand HUD';

  return (
    <main className="hud-schematic-grid min-h-screen text-[#E8F7FF] relative overflow-x-hidden">
      {/* Top-Center Collapsible Dynamic Island / Holographic HUD */}
      <DynamicIsland
        expanded={expanded}
        activeTab={activeTab}
        menuOpen={menuOpen}
        activeModal={activeModal}
        phase={phase}
        isListening={speech.isListening}
        isSpeaking={speech.isSpeaking}
        sessions={sessions}
        activeSession={activeSession}
        activeTask={activeTask}
        settings={settings}
        voiceStatus={voiceStatus}
        historySearch={historySearch}
        lastLatencyMs={lastLatencyMs}
        onToggleExpand={toggleExpanded}
        onTabChange={setActiveTab}
        onToggleMenu={toggleMenu}
        onNewChat={newChat}
        onOpenModal={openModal}
        onCloseModal={closeModal}
        onSearchChange={setHistorySearch}
        onSelectSession={selectSession}
        onDeleteSession={deleteSession}
        onClearActive={clearActiveSession}
        onClearAll={clearAllSessions}
        onToggleMic={handleToggleMic}
        onUpdateSettings={updateSettings}
        onSubmitPrompt={(prompt, attachmentName) => {
          void submitPrompt(prompt, 'text', attachmentName);
        }}
      />

      {/* Calm Holographic Landing Workspace Behind the Dynamic Island */}
      <section
        className={`mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-5 pt-24 pb-24 transition-opacity duration-200 ${
          expanded ? 'opacity-15 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        <div className="space-y-8">
          <div className="space-y-3 text-center">
            <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-[0.12em] text-[#E8F7FF] text-balance">
              J.A.R.V.I.S. Holographic HUD
            </h1>
            <p className="mx-auto max-w-xl text-base sm:text-lg leading-relaxed text-[#E8F7FF]/70">
              Top-center Dynamic Island assistant engineered for smooth 60 Hz motion, live task pipelines, voice commands, and Tauri v2 desktop overlay integration.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setExpanded(true);
                setActiveTab('overview');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4BD6FF] px-5 py-2.5 text-sm font-semibold uppercase tracking-[0.08em] text-[#060B10] transition-colors hover:bg-[#7CE2FF] cursor-pointer whitespace-nowrap"
            >
              Open HUD Overview
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setExpanded(true);
                setActiveTab('tasks');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#4BD6FF]/35 bg-[#122B38]/55 px-5 py-2.5 text-sm font-semibold uppercase tracking-[0.08em] text-[#E8F7FF] transition-colors hover:bg-[#122B38]/85 cursor-pointer whitespace-nowrap"
            >
              <Layers className="h-4 w-4 text-[#F09D58]" />
              Tasks & Projection
            </button>
            <button
              type="button"
              onClick={handleToggleMic}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap ${
                speech.isListening
                  ? 'border-[#F09D58]/55 bg-[#F09D58]/15 text-[#F09D58]'
                  : 'border-[#4BD6FF]/22 text-[#E8F7FF]/80 hover:border-[#4BD6FF]/45'
              }`}
            >
              {speech.isListening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              {speech.isListening ? 'Listening' : 'Start Mic'}
            </button>
          </div>

          {/* Interactive Demo Launch Prompts */}
          <div className="space-y-2.5 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4BD6FF]/75">
              Launch Live Demo Pipeline
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void submitPrompt(prompt, 'text')}
                  className="hud-card rounded-xl px-3.5 py-2 text-xs font-medium text-[#E8F7FF]/85 transition-colors hover:border-[#4BD6FF]/50 hover:text-[#E8F7FF] cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Recent Session Messages */}
          {activeSession.messages.length > 0 && (
            <div className="hud-card mx-auto max-w-2xl rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#4BD6FF]">
                  Active Session · {activeSession.title}
                </h2>
                <button
                  type="button"
                  onClick={() => openModal('history')}
                  className="text-xs text-[#E8F7FF]/60 hover:text-[#4BD6FF] cursor-pointer"
                >
                  All sessions ({sessions.length})
                </button>
              </div>
              <div className="divide-y divide-[#4BD6FF]/12">
                {activeSession.messages.slice(-4).map((msg) => (
                  <div key={msg.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F09D58]">
                        {msg.role === 'user' ? 'Sir' : msg.role === 'assistant' ? 'J.A.R.V.I.S.' : 'System'}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#E8F7FF]/85">{msg.content}</p>
                    </div>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => void speech.speakText(msg.content, settings.voiceEngine)}
                        aria-label="Replay spoken reply"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#4BD6FF]/80 hover:bg-[#4BD6FF]/15 cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Draggable Floating Quick Widget */}
      <FloatingWidget
        phase={phase}
        isListening={speech.isListening}
        isSpeaking={speech.isSpeaking}
        lastSummary={lastSummary}
        onToggleMic={handleToggleMic}
        onOpenIsland={() => {
          setExpanded(true);
          setActiveTab('overview');
        }}
      />
    </main>
  );
}
