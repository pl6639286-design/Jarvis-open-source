import type { ChatMessage, CommandApiResponse, CommandIntent, IslandSettings } from '../types';

export interface ProviderRequest {
  prompt: string;
  history: ChatMessage[];
  settings: IslandSettings;
}

export interface ProviderResult {
  reply: string;
  intent: CommandIntent;
  actionSummary: string;
  windowsUseTask: string;
  shellHint?: string;
  openUrl?: string;
  providerLabel: string;
  tokensEst: number;
}

function isSafeEndpointUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildDemoReply(prompt: string): ProviderResult {
  const lower = prompt.toLowerCase();
  const est = Math.max(240, Math.min(4800, prompt.length * 14 + 620));

  if (/(portfolio|website|landing|web app|dashboard)/.test(lower)) {
    return {
      reply: `Sir, I mapped out a 5-stage responsive portfolio architecture with frosted-glass sections, 60 Hz spring motion, and clean TypeScript modules. Preview the live pipeline in the Tasks tab.`,
      intent: 'conversation',
      actionSummary: 'Simulated portfolio website build pipeline',
      windowsUseTask: prompt,
      providerLabel: 'Demo Simulation',
      tokensEst: est + 2100,
    };
  }
  if (/(youtube|video|song|movie|music|play)/.test(lower)) {
    return {
      reply: `Sir, I queued a desktop search-and-play task using keyboard shortcuts so it avoids clicking shifting Chrome tabs. Enable the local Python bridge or run jarvis_desktop.py v4 on Windows.`,
      intent: 'media_control',
      actionSummary: 'Prepare safe Chrome/YouTube media task',
      windowsUseTask: prompt,
      providerLabel: 'Demo Simulation',
      tokensEst: est,
    };
  }
  if (/(sleep|shutdown|restart|power)/.test(lower)) {
    return {
      reply: `Sir, system power commands run safely on your Windows PC via jarvis_desktop.py v4 with a confirmation prompt before Suspend.`,
      intent: 'system_command',
      actionSummary: 'Safe Windows sleep confirmation check',
      windowsUseTask: prompt,
      providerLabel: 'Demo Simulation',
      tokensEst: est,
    };
  }
  return {
    reply: `Sir, demo pipeline completed for "${prompt.slice(0, 64)}". Switch to Server Proxy in API Endpoints to connect your live Gemini or Groq backend.`,
    intent: 'conversation',
    actionSummary: 'Simulated multi-step reasoning response',
    windowsUseTask: prompt,
    providerLabel: 'Demo Simulation',
    tokensEst: est,
  };
}

/**
 * Clean provider adapter module.
 * - 'demo': instant local simulated pipeline (works with zero API keys).
 * - 'server-proxy': calls Express backend /api/command (uses server .env secrets safely).
 * - 'custom-openai': connects to user-configured OpenAI-compatible or local Ollama endpoint
 *   without hardcoding any credentials in source code.
 */
export async function executeProviderPrompt(req: ProviderRequest): Promise<ProviderResult> {
  const { prompt, history, settings } = req;

  if (settings.providerMode === 'demo') {
    return buildDemoReply(prompt);
  }

  if (settings.providerMode === 'server-proxy') {
    const recentPairs = history
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-Math.min(6, settings.memoryTurns))
      .reduce<Array<{ command: string; reply: string }>>((acc, msg, idx, arr) => {
        if (msg.role === 'user') {
          const next = arr[idx + 1];
          if (next && next.role === 'assistant') {
            acc.push({ command: msg.content, reply: next.content });
          }
        }
        return acc;
      }, []);

    const res = await fetch('/api/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: prompt,
        history: recentPairs.reverse(),
      }),
    });

    const data = (await res.json()) as CommandApiResponse & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Server proxy request failed.');
    }
    return {
      reply: data.reply,
      intent: data.intent,
      actionSummary: data.actionSummary,
      windowsUseTask: data.windowsUseTask,
      shellHint: data.shellHint,
      openUrl: data.openUrl,
      providerLabel: data.model || 'Server Proxy',
      tokensEst: Math.max(320, (prompt.length + data.reply.length) * 2),
    };
  }

  // Custom OpenAI-compatible / local endpoint (e.g., http://localhost:11434/v1/chat/completions)
  const endpoint = settings.customEndpointUrl.trim();
  if (!endpoint || !isSafeEndpointUrl(endpoint)) {
    throw new Error('Enter a valid http:// or https:// custom endpoint URL in Endpoints settings.');
  }

  const messages = [
    { role: 'system', content: settings.systemPrompt },
    ...history
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-settings.memoryTurns)
      .map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: prompt },
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: settings.customModel.trim() || 'llama3.2',
      messages,
      temperature: 0.5,
    }),
  });

  if (!res.ok) {
    throw new Error(`Custom endpoint returned HTTP ${res.status}. Check URL or CORS settings.`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { total_tokens?: number };
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Custom endpoint returned an empty message.');
  }

  return {
    reply: content,
    intent: 'conversation',
    actionSummary: 'Answered via custom local/OpenAI-compatible endpoint',
    windowsUseTask: prompt,
    providerLabel: settings.customModel.trim() || 'Custom Endpoint',
    tokensEst: json.usage?.total_tokens ?? Math.max(240, (prompt.length + content.length) * 2),
  };
}
