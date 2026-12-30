import type { CommandIntent, HistoryEntry, IslandSettings } from '../types';

export const HISTORY_STORAGE_KEY = 'jarvis_dynamic_island_history_v1';
export const SETTINGS_STORAGE_KEY = 'jarvis_dynamic_island_settings_v1';
export const WIDGET_POS_STORAGE_KEY = 'jarvis_floating_widget_pos_v1';
export const MAX_HISTORY_ITEMS = 80;

export const DEFAULT_SYSTEM_PROMPT =
  'You are J.A.R.V.I.S., a calm, sharp, loyal personal AI assistant inspired by an intelligent cockpit OS. Always address the user respectfully as "Sir". Remember conversation context across turns, respond concisely in the user language (Hinglish or English), and keep spoken answers clear.';

export const DEFAULT_SETTINGS: IslandSettings = {
  requireWakeWordOnText: false,
  autoSpeak: true,
  voiceEngine: 'auto',
  speechLang: 'en-IN',
  bridgeEnabled: false,
  bridgeUrl: 'http://127.0.0.1:8765/run',
  continuousListening: false,
  providerMode: 'demo',
  customEndpointUrl: 'http://localhost:11434/v1/chat/completions',
  customModel: 'llama3.2',
  selectedModel: 'gemini-3.5-flash-lite',
  memoryTurns: 24,
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  glowIntensity: 0.72,
  animationSpeed: '60hz',
  compactMode: false,
  useVision: false,
};

const VALID_INTENTS: ReadonlySet<CommandIntent> = new Set([
  'open_app',
  'web_search',
  'media_control',
  'screen_query',
  'system_command',
  'conversation',
]);

export function createHistoryEntry(
  partial: Omit<HistoryEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): HistoryEntry {
  return {
    id:
      partial.id ??
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    timestamp: partial.timestamp ?? new Date().toISOString(),
    rawTranscript: partial.rawTranscript,
    command: partial.command,
    reply: partial.reply,
    intent: VALID_INTENTS.has(partial.intent) ? partial.intent : 'conversation',
    actionSummary: partial.actionSummary,
    windowsUseTask: partial.windowsUseTask,
    shellHint: partial.shellHint,
    openUrl: partial.openUrl,
    source: partial.source,
    bridgeStatus: partial.bridgeStatus,
    voiceProvider: partial.voiceProvider,
    errorMessage: partial.errorMessage,
  };
}

export function appendHistoryEntry(
  existing: HistoryEntry[],
  next: HistoryEntry,
  maxItems = MAX_HISTORY_ITEMS
): HistoryEntry[] {
  return [next, ...existing].slice(0, maxItems);
}

export function filterHistory(
  entries: HistoryEntry[],
  query: string,
  intentFilter: CommandIntent | 'all' = 'all'
): HistoryEntry[] {
  const normalized = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (intentFilter !== 'all' && entry.intent !== intentFilter) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return (
      entry.command.toLowerCase().includes(normalized) ||
      entry.rawTranscript.toLowerCase().includes(normalized) ||
      entry.reply.toLowerCase().includes(normalized) ||
      entry.actionSummary.toLowerCase().includes(normalized)
    );
  });
}

export function parseStoredHistory(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HistoryEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.command === 'string' &&
          typeof item.reply === 'string' &&
          typeof item.timestamp === 'string'
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function parseStoredSettings(raw: string | null): IslandSettings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_SETTINGS };
    }
    return {
      requireWakeWordOnText:
        typeof parsed.requireWakeWordOnText === 'boolean'
          ? parsed.requireWakeWordOnText
          : DEFAULT_SETTINGS.requireWakeWordOnText,
      autoSpeak:
        typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : DEFAULT_SETTINGS.autoSpeak,
      voiceEngine:
        parsed.voiceEngine === 'elevenlabs' ||
        parsed.voiceEngine === 'gemini' ||
        parsed.voiceEngine === 'browser' ||
        parsed.voiceEngine === 'auto'
          ? parsed.voiceEngine
          : DEFAULT_SETTINGS.voiceEngine,
      speechLang:
        parsed.speechLang === 'en-IN' ||
        parsed.speechLang === 'hi-IN' ||
        parsed.speechLang === 'en-US'
          ? parsed.speechLang
          : DEFAULT_SETTINGS.speechLang,
      bridgeEnabled:
        typeof parsed.bridgeEnabled === 'boolean'
          ? parsed.bridgeEnabled
          : DEFAULT_SETTINGS.bridgeEnabled,
      bridgeUrl:
        typeof parsed.bridgeUrl === 'string' && parsed.bridgeUrl.trim()
          ? parsed.bridgeUrl.trim()
          : DEFAULT_SETTINGS.bridgeUrl,
      continuousListening:
        typeof parsed.continuousListening === 'boolean'
          ? parsed.continuousListening
          : DEFAULT_SETTINGS.continuousListening,
      providerMode:
        parsed.providerMode === 'demo' ||
        parsed.providerMode === 'server-proxy' ||
        parsed.providerMode === 'custom-openai'
          ? parsed.providerMode
          : DEFAULT_SETTINGS.providerMode,
      customEndpointUrl:
        typeof parsed.customEndpointUrl === 'string' && parsed.customEndpointUrl.trim()
          ? parsed.customEndpointUrl.trim()
          : DEFAULT_SETTINGS.customEndpointUrl,
      customModel:
        typeof parsed.customModel === 'string' && parsed.customModel.trim()
          ? parsed.customModel.trim()
          : DEFAULT_SETTINGS.customModel,
      selectedModel:
        typeof parsed.selectedModel === 'string' && parsed.selectedModel.trim()
          ? parsed.selectedModel.trim()
          : DEFAULT_SETTINGS.selectedModel,
      memoryTurns:
        typeof parsed.memoryTurns === 'number' && parsed.memoryTurns >= 4 && parsed.memoryTurns <= 80
          ? Math.round(parsed.memoryTurns)
          : DEFAULT_SETTINGS.memoryTurns,
      systemPrompt:
        typeof parsed.systemPrompt === 'string' && parsed.systemPrompt.trim()
          ? parsed.systemPrompt
          : DEFAULT_SETTINGS.systemPrompt,
      glowIntensity:
        typeof parsed.glowIntensity === 'number' &&
        parsed.glowIntensity >= 0.2 &&
        parsed.glowIntensity <= 1.0
          ? parsed.glowIntensity
          : DEFAULT_SETTINGS.glowIntensity,
      animationSpeed:
        parsed.animationSpeed === '60hz' ||
        parsed.animationSpeed === 'snappy' ||
        parsed.animationSpeed === 'reduced'
          ? parsed.animationSpeed
          : DEFAULT_SETTINGS.animationSpeed,
      compactMode:
        typeof parsed.compactMode === 'boolean'
          ? parsed.compactMode
          : DEFAULT_SETTINGS.compactMode,
      useVision:
        typeof parsed.useVision === 'boolean' ? parsed.useVision : DEFAULT_SETTINGS.useVision,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatIntentLabel(intent: CommandIntent): string {
  switch (intent) {
    case 'open_app':
      return 'App Launch';
    case 'web_search':
      return 'Web Search';
    case 'media_control':
      return 'Media';
    case 'screen_query':
      return 'Screen Query';
    case 'system_command':
      return 'System';
    default:
      return 'Chat';
  }
}
