import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_ELEVENLABS_VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_INTENTS = new Set([
  'open_app',
  'web_search',
  'media_control',
  'screen_query',
  'system_command',
  'conversation',
]);

function safeHttpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

const SYSTEM_INSTRUCTION = `You are Jarvis, a calm, concise personal desktop voice assistant that speaks natural Hinglish, Hindi, or English matching the user's language.
The user also runs a local Windows desktop automation agent powered by windows-use (Chrome + PowerShell + UI control).

For each user command, respond with strict JSON matching the schema:
- reply: A short, direct 1-2 sentence spoken response suitable for text-to-speech. No markdown, no emojis, no bullet lists. Match the user's language (English, Hindi, or Hinglish).
- intent: One of "open_app", "web_search", "media_control", "screen_query", "system_command", "conversation".
- actionSummary: A brief plain-English summary of what should happen on the desktop (e.g., "Switch to Chrome and open YouTube").
- windowsUseTask: A crisp, exact task prompt ready to send to the local windows-use Python Agent.invoke(task=...).
- shellHint: Optional single-line Windows PowerShell hint only when helpful (e.g., Start-Process "whatsapp:" or empty string).
- openUrl: Optional safe https:// URL when the user clearly wants to open or search a website (e.g., "https://www.youtube.com/results?search_query=hindi+songs" or empty string).

Be honest: if a request asks to inspect the live screen, note clearly in reply that live screen capture runs through the local windows-use bridge on their PC.`;

const COMMAND_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'Short natural spoken response.' },
    intent: {
      type: 'string',
      description:
        'One of: open_app, web_search, media_control, screen_query, system_command, conversation.',
    },
    actionSummary: {
      type: 'string',
      description: 'Brief plain-English action summary.',
    },
    windowsUseTask: {
      type: 'string',
      description: 'Exact instruction string for windows-use Agent.invoke.',
    },
    shellHint: {
      type: 'string',
      description: 'Optional PowerShell command hint or empty string.',
    },
    openUrl: {
      type: 'string',
      description: 'Optional safe https:// URL or empty string.',
    },
  },
  required: ['reply', 'intent', 'actionSummary', 'windowsUseTask'],
};

async function callGroqFallback(
  promptText: string
): Promise<{ parsed: Record<string, unknown>; model: string } | null> {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) return null;

  const groqModel = 'llama-3.3-70b-versatile';
  const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model: groqModel,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        { role: 'user', content: promptText },
      ],
      temperature: 0.2,
    }),
  });

  if (!groqRes.ok) {
    const errText = await groqRes.text();
    throw new Error(`Groq API failed (${groqRes.status}): ${errText.slice(0, 160)}`);
  }

  const groqJson = (await groqRes.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = groqJson.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Empty response received from Groq.');
  }

  const parsed = JSON.parse(content) as Record<string, unknown>;
  return { parsed, model: `${groqModel} (groq fallback)` };
}

function formatParsedCommand(
  parsed: Record<string, unknown>,
  rawCommand: string,
  model: string
) {
  const rawIntent = typeof parsed.intent === 'string' ? parsed.intent.trim() : 'conversation';
  const intent = ALLOWED_INTENTS.has(rawIntent) ? rawIntent : 'conversation';
  const reply =
    typeof parsed.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim()
      : 'Done.';
  const actionSummary =
    typeof parsed.actionSummary === 'string' && parsed.actionSummary.trim()
      ? parsed.actionSummary.trim()
      : 'Prepare desktop task';
  const windowsUseTask =
    typeof parsed.windowsUseTask === 'string' && parsed.windowsUseTask.trim()
      ? parsed.windowsUseTask.trim()
      : rawCommand;
  const shellHint =
    typeof parsed.shellHint === 'string' && parsed.shellHint.trim()
      ? parsed.shellHint.trim()
      : undefined;
  const openUrl = safeHttpUrl(parsed.openUrl);

  return {
    reply,
    intent,
    actionSummary,
    windowsUseTask,
    shellHint,
    openUrl,
    model,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/status', (_req, res) => {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
    const groqConfigured = Boolean(process.env.GROQ_API_KEY?.trim());
    const elevenLabsConfigured = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
    const elevenLabsVoiceId =
      process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;
    res.json({
      geminiConfigured,
      groqConfigured,
      elevenLabsConfigured,
      elevenLabsVoiceId,
    });
  });

  app.post('/api/command', async (req, res) => {
    const rawCommand = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    const historyInput = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!rawCommand) {
      res.status(400).json({ error: 'Command text is required.' });
      return;
    }

    if (rawCommand.length > 1000) {
      res.status(400).json({ error: 'Command is too long (max 1000 characters).' });
      return;
    }

    const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
    const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
    if (!hasGemini && !hasGroq) {
      res.status(503).json({
        error: 'Neither GEMINI_API_KEY nor GROQ_API_KEY is configured on the server.',
      });
      return;
    }

    const recentContext = historyInput
      .slice(0, 6)
      .filter(
        (item: unknown): item is { command: string; reply: string } =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { command?: unknown }).command === 'string' &&
          typeof (item as { reply?: unknown }).reply === 'string'
      )
      .reverse()
      .map((item: { command: string; reply: string }) => {
        return `User: ${item.command.slice(0, 200)}\nJarvis: ${item.reply.slice(0, 240)}`;
      })
      .join('\n');

    const promptText = recentContext
      ? `Recent conversation:\n${recentContext}\n\nLatest command: ${rawCommand}`
      : `Latest command: ${rawCommand}`;

    const modelName = 'gemini-3.5-flash-lite';
    let primaryError: string | null = null;

    if (hasGemini) {
      try {
        const interaction = await ai.interactions.create({
          model: modelName,
          input: promptText,
          system_instruction: SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: COMMAND_RESPONSE_SCHEMA,
          },
          store: false,
        });

        const outputText = interaction.output_text?.trim();
        if (!outputText) {
          throw new Error('Empty response received from Gemini.');
        }

        try {
          const parsed = JSON.parse(outputText) as Record<string, unknown>;
          res.json(formatParsedCommand(parsed, rawCommand, modelName));
          return;
        } catch {
          res.json({
            reply: outputText,
            intent: 'conversation',
            actionSummary: 'Reply to user',
            windowsUseTask: rawCommand,
            model: modelName,
          });
          return;
        }
      } catch (error) {
        primaryError = error instanceof Error ? error.message : 'Failed to process command.';
        console.error('[api/command] Gemini failed, checking Groq fallback:', primaryError);
      }
    }

    if (hasGroq) {
      try {
        const fallback = await callGroqFallback(promptText);
        if (fallback) {
          res.json(formatParsedCommand(fallback.parsed, rawCommand, fallback.model));
          return;
        }
      } catch (groqErr) {
        const groqMsg = groqErr instanceof Error ? groqErr.message : 'Groq fallback failed.';
        console.error('[api/command] Groq fallback failed:', groqMsg);
        res.status(502).json({ error: `${primaryError ? primaryError + ' | ' : ''}${groqMsg}` });
        return;
      }
    }

    res.status(502).json({ error: primaryError || 'Failed to process command.' });
  });

  app.post('/api/tts', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const engine =
      req.body?.engine === 'elevenlabs' ||
      req.body?.engine === 'gemini' ||
      req.body?.engine === 'auto'
        ? req.body.engine
        : 'auto';

    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const clippedText = text.slice(0, 600);
    const elevenLabsKey = process.env.ELEVENLABS_API_KEY?.trim();
    const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;

    const tryElevenLabs =
      (engine === 'elevenlabs' || engine === 'auto') && Boolean(elevenLabsKey);

    if (tryElevenLabs && elevenLabsKey) {
      try {
        const ttsResponse = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'xi-api-key': elevenLabsKey,
              Accept: 'audio/mpeg',
            },
            body: JSON.stringify({
              text: clippedText,
              model_id: 'eleven_multilingual_v2',
              voice_settings: {
                stability: 0.48,
                similarity_boost: 0.78,
              },
            }),
          }
        );

        if (ttsResponse.ok) {
          const audioBuffer = Buffer.from(await ttsResponse.arrayBuffer());
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('X-Voice-Provider', 'elevenlabs');
          res.send(audioBuffer);
          return;
        }

        const errText = await ttsResponse.text();
        console.error('[api/tts] ElevenLabs error:', ttsResponse.status, errText.slice(0, 200));
        if (engine === 'elevenlabs') {
          res.status(502).json({
            error: `ElevenLabs synthesis failed (${ttsResponse.status}).`,
          });
          return;
        }
      } catch (err) {
        console.error('[api/tts] ElevenLabs request failed:', err);
        if (engine === 'elevenlabs') {
          res.status(502).json({ error: 'Unable to reach ElevenLabs API.' });
          return;
        }
      }
    } else if (engine === 'elevenlabs' && !elevenLabsKey) {
      res.status(503).json({
        error: 'ELEVENLABS_API_KEY is not configured in server secrets.',
      });
      return;
    }

    // Fallback or explicit Gemini TTS (gemini-3.8-flash-lite-tts)
    if (process.env.GEMINI_API_KEY?.trim()) {
      try {
        const interaction = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: clippedText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: 'Calm, crisp, helpful personal assistant',
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'en-US',
                voice: 'Charon',
              },
            ],
          },
          store: false,
        });

        const base64Audio = interaction.output_audio?.data;
        if (base64Audio) {
          const wavBuffer = Buffer.from(base64Audio, 'base64');
          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('X-Voice-Provider', 'gemini');
          res.send(wavBuffer);
          return;
        }
      } catch (err) {
        console.error(
          '[api/tts] Gemini TTS failed:',
          err instanceof Error ? err.message : err
        );
      }
    }

    res.status(503).json({
      error: 'No server TTS provider available; browser voice fallback can be used.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jarvis server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
