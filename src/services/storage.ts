import type { ChatSession, IslandSettings, TaskRun } from '../types';

/**
 * Storage abstraction layer.
 * Uses localStorage in the web prototype and can be swapped with
 * a SQLite / Tauri v2 plugin adapter without changing UI or store code.
 */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class LocalStorageAdapter implements StorageAdapter {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // ignore storage quota errors
    }
  }

  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore errors
    }
  }
}

export const storageService: StorageAdapter = new LocalStorageAdapter();

export const SESSIONS_STORAGE_KEY = 'jarvis_hud_sessions_v4';
export const TASK_HISTORY_STORAGE_KEY = 'jarvis_hud_tasks_v4';
export const HUD_SETTINGS_STORAGE_KEY = 'jarvis_hud_settings_v4';

export function createEmptySession(): ChatSession {
  const id = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    title: 'New Session',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

export function loadSessions(): ChatSession[] {
  const raw = storageService.getItem(SESSIONS_STORAGE_KEY);
  if (!raw) return [createEmptySession()];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (s): s is ChatSession =>
          Boolean(s) && typeof s.id === 'string' && typeof s.title === 'string' && Array.isArray(s.messages)
      );
    }
  } catch {
    // ignore corrupt storage
  }
  return [createEmptySession()];
}

export function saveSessions(sessions: ChatSession[]): void {
  storageService.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions.slice(0, 30)));
}

export function loadTaskHistory(): TaskRun[] {
  const raw = storageService.getItem(TASK_HISTORY_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, 12);
    }
  } catch {
    // ignore corrupt storage
  }
  return [];
}

export function saveTaskHistory(tasks: TaskRun[]): void {
  storageService.setItem(TASK_HISTORY_STORAGE_KEY, JSON.stringify(tasks.slice(0, 12)));
}

export function saveHudSettings(settings: IslandSettings): void {
  storageService.setItem(HUD_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function formatSessionAsMarkdown(session: ChatSession): string {
  const header = `# ${session.title}\n\nUpdated: ${session.updatedAt}\n\n---\n\n`;
  if (session.messages.length === 0) {
    return `${header}_No messages in this session._\n`;
  }
  const body = session.messages
    .map((m) => {
      const label = m.role === 'user' ? 'User' : m.role === 'assistant' ? 'J.A.R.V.I.S.' : 'System';
      const attach = m.attachmentName ? ` _(attached: ${m.attachmentName})_` : '';
      return `### ${label}${attach}\n\n${m.content}\n`;
    })
    .join('\n');
  return header + body;
}

export function formatSessionAsJson(session: ChatSession): string {
  return JSON.stringify(session, null, 2);
}
