import { create } from 'zustand';
import type {
  AgentLogEntry,
  AssistantPhase,
  ChatMessage,
  ChatSession,
  HudTab,
  IslandSettings,
  ModalKind,
  TaskRun,
  VoiceStatusResponse,
} from '../types';
import {
  createEmptySession,
  HUD_SETTINGS_STORAGE_KEY,
  loadSessions,
  loadTaskHistory,
  saveHudSettings,
  saveSessions,
  saveTaskHistory,
  storageService,
} from '../services/storage';
import { createIdleTaskRun } from '../services/taskPlanner';
import { DEFAULT_SETTINGS, parseStoredSettings } from '../utils/history';

interface JarvisStoreState {
  expanded: boolean;
  activeTab: HudTab;
  menuOpen: boolean;
  activeModal: ModalKind;
  phase: AssistantPhase;
  interimText: string;
  lastIgnored: string;
  commandError: string | null;
  voiceStatus: VoiceStatusResponse;

  sessions: ChatSession[];
  activeSessionId: string;
  activeTask: TaskRun;
  taskHistory: TaskRun[];
  settings: IslandSettings;
  historySearch: string;
  lastLatencyMs: number;

  setExpanded: (v: boolean) => void;
  toggleExpanded: () => void;
  setActiveTab: (tab: HudTab) => void;
  setMenuOpen: (v: boolean) => void;
  toggleMenu: () => void;
  openModal: (kind: ModalKind) => void;
  closeModal: () => void;
  setPhase: (phase: AssistantPhase) => void;
  setInterimText: (text: string) => void;
  setLastIgnored: (text: string) => void;
  setCommandError: (err: string | null) => void;
  setVoiceStatus: (status: VoiceStatusResponse) => void;
  setHistorySearch: (q: string) => void;
  setLastLatencyMs: (ms: number) => void;

  newChat: () => void;
  selectSession: (id: string) => void;
  deleteSession: (id: string) => void;
  appendMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearActiveSession: () => void;
  clearAllSessions: () => void;

  setActiveTask: (task: TaskRun) => void;
  updateActiveTask: (updater: (prev: TaskRun) => TaskRun) => void;
  appendTaskLog: (level: AgentLogEntry['level'], message: string) => void;
  archiveTask: (task: TaskRun) => void;

  updateSettings: (patch: Partial<IslandSettings>) => void;
}

const initialSessions = loadSessions();
const initialSettings =
  typeof window === 'undefined'
    ? { ...DEFAULT_SETTINGS }
    : parseStoredSettings(storageService.getItem(HUD_SETTINGS_STORAGE_KEY));

export const useJarvisStore = create<JarvisStoreState>((set, get) => ({
  expanded: false,
  activeTab: 'overview',
  menuOpen: false,
  activeModal: null,
  phase: 'idle',
  interimText: '',
  lastIgnored: '',
  commandError: null,
  voiceStatus: {
    geminiConfigured: false,
    groqConfigured: false,
    elevenLabsConfigured: false,
    elevenLabsVoiceId: '',
  },

  sessions: initialSessions,
  activeSessionId: initialSessions[0].id,
  activeTask: createIdleTaskRun(),
  taskHistory: loadTaskHistory(),
  settings: initialSettings,
  historySearch: '',
  lastLatencyMs: 0,

  setExpanded: (v) => set({ expanded: v, menuOpen: v ? get().menuOpen : false }),
  toggleExpanded: () =>
    set((s) => ({
      expanded: !s.expanded,
      menuOpen: !s.expanded ? false : s.menuOpen,
    })),
  setActiveTab: (tab) => set({ activeTab: tab, menuOpen: false }),
  setMenuOpen: (v) => set({ menuOpen: v }),
  toggleMenu: () => set((s) => ({ menuOpen: !s.menuOpen })),
  openModal: (kind) => set({ activeModal: kind, menuOpen: false, expanded: true }),
  closeModal: () => set({ activeModal: null }),
  setPhase: (phase) => set({ phase }),
  setInterimText: (interimText) => set({ interimText }),
  setLastIgnored: (lastIgnored) => set({ lastIgnored }),
  setCommandError: (commandError) => set({ commandError }),
  setVoiceStatus: (voiceStatus) => set({ voiceStatus }),
  setHistorySearch: (historySearch) => set({ historySearch }),
  setLastLatencyMs: (lastLatencyMs) => set({ lastLatencyMs }),

  newChat: () => {
    const fresh = createEmptySession();
    const nextSessions = [fresh, ...get().sessions].slice(0, 30);
    saveSessions(nextSessions);
    set({
      sessions: nextSessions,
      activeSessionId: fresh.id,
      menuOpen: false,
      activeModal: null,
      expanded: true,
      activeTab: 'overview',
      commandError: null,
    });
  },

  selectSession: (id) => {
    const found = get().sessions.find((s) => s.id === id);
    if (!found) return;
    set({
      activeSessionId: found.id,
      activeModal: null,
      expanded: true,
    });
  },

  deleteSession: (id) => {
    const remaining = get().sessions.filter((s) => s.id !== id);
    const nextSessions = remaining.length > 0 ? remaining : [createEmptySession()];
    const nextActiveId = nextSessions.some((s) => s.id === get().activeSessionId)
      ? get().activeSessionId
      : nextSessions[0].id;
    saveSessions(nextSessions);
    set({ sessions: nextSessions, activeSessionId: nextActiveId });
  },

  appendMessage: (msg) => {
    const id = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const timestamp = new Date().toISOString();
    const full: ChatMessage = { ...msg, id, timestamp };
    const nextSessions = get().sessions.map((s) => {
      if (s.id !== get().activeSessionId) return s;
      const isDefaultTitle = s.title === 'New Session';
      const title =
        isDefaultTitle && msg.role === 'user'
          ? msg.content.slice(0, 42) + (msg.content.length > 42 ? '…' : '')
          : s.title;
      return {
        ...s,
        title,
        updatedAt: timestamp,
        messages: [...s.messages, full],
      };
    });
    saveSessions(nextSessions);
    set({ sessions: nextSessions });
  },

  clearActiveSession: () => {
    const now = new Date().toISOString();
    const nextSessions = get().sessions.map((s) =>
      s.id === get().activeSessionId
        ? { ...s, title: 'New Session', updatedAt: now, messages: [] }
        : s
    );
    saveSessions(nextSessions);
    set({ sessions: nextSessions, commandError: null });
  },

  clearAllSessions: () => {
    const fresh = createEmptySession();
    saveSessions([fresh]);
    set({
      sessions: [fresh],
      activeSessionId: fresh.id,
      commandError: null,
      taskHistory: [],
    });
    saveTaskHistory([]);
  },

  setActiveTask: (activeTask) => set({ activeTask }),
  updateActiveTask: (updater) => set((s) => ({ activeTask: updater(s.activeTask) })),
  appendTaskLog: (level, message) =>
    set((s) => ({
      activeTask: {
        ...s.activeTask,
        logs: [
          ...s.activeTask.logs,
          {
            id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            time: new Date().toTimeString().slice(0, 8),
            level,
            message,
          },
        ].slice(-80),
      },
    })),
  archiveTask: (task) => {
    const next = [task, ...get().taskHistory.filter((t) => t.id !== task.id)].slice(0, 12);
    saveTaskHistory(next);
    set({ taskHistory: next });
  },

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    saveHudSettings(next);
    set({ settings: next });
  },
}));
