export type AssistantPhase =
  | 'idle'
  | 'listening'
  | 'awake'
  | 'thinking'
  | 'running'
  | 'speaking'
  | 'ignored'
  | 'error';

export type HudTab = 'overview' | 'tasks' | 'bridge';

export type ModalKind =
  | null
  | 'history'
  | 'endpoints'
  | 'models'
  | 'voice'
  | 'memory'
  | 'export'
  | 'preferences';

export type ProviderMode = 'demo' | 'server-proxy' | 'custom-openai';

export type CommandIntent =
  | 'open_app'
  | 'web_search'
  | 'media_control'
  | 'screen_query'
  | 'system_command'
  | 'conversation';

export type TtsEngine = 'elevenlabs' | 'gemini' | 'browser' | 'auto';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  intent?: CommandIntent;
  provider?: string;
  attachmentName?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type PipelineStepStatus = 'done' | 'active' | 'queued' | 'pending';

export interface PipelineStep {
  id: string;
  title: string;
  detail: string;
  status: PipelineStepStatus;
  progress: number;
}

export interface AgentLogEntry {
  id: string;
  time: string;
  level: 'info' | 'step' | 'warn' | 'done' | 'err';
  message: string;
}

export interface ProjectionPoint {
  step: number;
  completion: number;
  label: string;
}

export interface TaskRun {
  id: string;
  prompt: string;
  startedAt: string;
  status: 'idle' | 'running' | 'completed' | 'error';
  completionPct: number;
  etaSeconds: number;
  providerLabel: string;
  steps: PipelineStep[];
  logs: AgentLogEntry[];
  trend: ProjectionPoint[];
  cpuPct: number;
  ramPct: number;
  tokensEst: number;
  summary?: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  rawTranscript: string;
  command: string;
  reply: string;
  intent: CommandIntent;
  actionSummary: string;
  windowsUseTask: string;
  shellHint?: string;
  openUrl?: string;
  source: 'voice' | 'text';
  bridgeStatus?: 'sent' | 'offline' | 'not_enabled';
  voiceProvider?: 'elevenlabs' | 'gemini' | 'browser' | 'none';
  errorMessage?: string;
}

export interface CommandApiResponse {
  reply: string;
  intent: CommandIntent;
  actionSummary: string;
  windowsUseTask: string;
  shellHint?: string;
  openUrl?: string;
  model: string;
}

export interface VoiceStatusResponse {
  geminiConfigured: boolean;
  groqConfigured?: boolean;
  elevenLabsConfigured: boolean;
  elevenLabsVoiceId: string;
}

export interface IslandSettings {
  requireWakeWordOnText: boolean;
  autoSpeak: boolean;
  voiceEngine: TtsEngine;
  speechLang: 'en-IN' | 'hi-IN' | 'en-US';
  bridgeEnabled: boolean;
  bridgeUrl: string;
  continuousListening: boolean;
  providerMode: ProviderMode;
  customEndpointUrl: string;
  customModel: string;
  selectedModel: string;
  memoryTurns: number;
  systemPrompt: string;
  glowIntensity: number; // 0.25 .. 1.0
  animationSpeed: '60hz' | 'snappy' | 'reduced';
  compactMode: boolean;
  useVision: boolean;
}
