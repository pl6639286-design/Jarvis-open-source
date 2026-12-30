export interface WakeWordResult {
  triggered: boolean;
  awakeOnly: boolean;
  wakeWordMatched: string | null;
  command: string;
  rawTranscript: string;
}

// Match English and Hindi speech-to-text variants of "Jarvis"
const WAKE_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  {
    label: 'hey jarvis',
    regex: /\b(?:hey|hi|ok|okay|hello|yo)\s+jarvis\b/i,
  },
  {
    label: 'jarvis',
    regex: /\bjarvis\b/i,
  },
  {
    label: 'jarvish',
    regex: /\bjarvish\b/i,
  },
  {
    label: 'जार्विस',
    regex: /(?:हे|हाय|ओके|अरे)?\s*जार्विस/u,
  },
  {
    label: 'जारविस',
    regex: /(?:हे|हाय|ओके|अरे)?\s*जारविस/u,
  },
];

const LEADING_FILLERS = /^[\s,.:;!?-]+|(?:please|pls|plz|zara|जरा)\s+/i;

// Common Indian-English / Hinglish STT misrecognitions observed in real voice commands
const TRANSCRIPT_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bdrop\s+api\b/gi, 'Groq API'],
  [/\baccept\s+grah\b/gi, 'except Groq'],
  [/\bgroh\b/gi, 'Groq'],
  [/\b(?:sabhi|sare|saare)\s+type\b/gi, 'sabhi tab'],
  [/\blaptop\s+ko\s+slip\b/gi, 'laptop ko sleep'],
  [/\bslip\s+mode\b/gi, 'sleep mode'],
  [/\bslip\s+kar\b/gi, 'sleep kar'],
  [/\b(?:24|office)\s+studio\b/gi, 'OBS Studio'],
  [/\badd\s+bhi\s+skip\b/gi, 'ad bhi skip'],
  [/\badd\s+skip\b/gi, 'ad skip'],
  [/\bquality\s+(?:lo|lock)\b/gi, 'quality low'],
  [/\bcloud\s+setup\b/gi, 'Claude Setup'],
  [/\b(?:katar|cutter)\s+sanatani\b/gi, 'Kattar Sanatani'],
  [/\b2020\s+sabhi\s+school\b/gi, 'VS Code'],
];

/**
 * Normalizes common Hinglish / Indian-English speech-to-text misrecognitions.
 */
export function normalizeTranscript(transcript: string): string {
  let cleaned = transcript.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  for (const [pattern, replacement] of TRANSCRIPT_REPLACEMENTS) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  return cleaned.trim();
}

/**
 * Strictly checks whether a spoken or typed transcript contains the wake word "Jarvis".
 * If the wake word is absent, returns triggered: false so ambient speech never runs actions.
 */
export function parseWakeWord(transcript: string): WakeWordResult {
  const rawTranscript = normalizeTranscript(transcript);
  if (!rawTranscript) {
    return {
      triggered: false,
      awakeOnly: false,
      wakeWordMatched: null,
      command: '',
      rawTranscript: '',
    };
  }

  for (const pattern of WAKE_PATTERNS) {
    const match = pattern.regex.exec(rawTranscript);
    if (!match || match.index === undefined) {
      continue;
    }

    const before = rawTranscript.slice(0, match.index).trim();
    const after = rawTranscript.slice(match.index + match[0].length).trim();

    // Only accept wake word near start or when followed by a command,
    // preferring the text spoken after "Jarvis" if present.
    const candidate = after.length > 0 ? after : before;
    const cleaned = candidate
      .replace(/^[\s,.:;!?—–-]+/, '')
      .replace(/[\s,.:;!?—–-]+$/, '')
      .replace(LEADING_FILLERS, '')
      .trim();

    return {
      triggered: true,
      awakeOnly: cleaned.length === 0,
      wakeWordMatched: match[0].trim(),
      command: cleaned,
      rawTranscript,
    };
  }

  return {
    triggered: false,
    awakeOnly: false,
    wakeWordMatched: null,
    command: '',
    rawTranscript,
  };
}

/**
 * Validates URLs before offering safe click-to-open browser links.
 */
export function sanitizeExternalUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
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

/**
 * Validates local desktop bridge URL so requests stay on loopback or explicit HTTP(S).
 */
export function isValidLocalBridgeUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  } catch {
    return false;
  }
}
