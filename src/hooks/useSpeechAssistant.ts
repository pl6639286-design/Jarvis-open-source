import { useCallback, useEffect, useRef, useState } from 'react';
import type { TtsEngine } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

interface UseSpeechAssistantOptions {
  lang: 'en-IN' | 'hi-IN' | 'en-US';
  onFinalTranscript: (transcript: string) => void;
  onInterimTranscript?: (transcript: string) => void;
}

export function useSpeechAssistant({
  lang,
  onFinalTranscript,
  onInterimTranscript,
}: UseSpeechAssistantOptions) {
  const [supported] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  const onInterimRef = useRef(onInterimTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    onInterimRef.current = onInterimTranscript;
  }, [onInterimTranscript]);

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setMicError('Voice recognition is not supported in this browser. Use Chrome or Edge.');
      return;
    }

    setMicError(null);
    shouldKeepListeningRef.current = true;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;

    recognition.onresult = (event) => {
      if (isSpeakingRef.current) return;
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) {
          const trimmed = text.trim();
          if (trimmed) {
            onFinalRef.current(trimmed);
          }
          onInterimRef.current?.('');
        } else {
          interim += text;
        }
      }
      if (interim.trim()) {
        onInterimRef.current?.(interim.trim());
      }
    };

    recognition.onerror = (event) => {
      const err = event?.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setMicError('Microphone permission was blocked. Allow microphone access to use wake-word listening.');
      } else if (err === 'audio-capture') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setMicError('No microphone detected on this device.');
      }
    };

    recognition.onend = () => {
      if (shouldKeepListeningRef.current) {
        window.setTimeout(() => {
          if (!shouldKeepListeningRef.current) return;
          try {
            recognition.start();
          } catch {
            // ignore transient restart errors
          }
        }, 250);
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setMicError('Unable to start microphone listening. Try clicking the mic button again.');
      setIsListening(false);
      shouldKeepListeningRef.current = false;
    }
  }, [lang]);

  useEffect(() => {
    return () => {
      stopListening();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopListening]);

  // Update active recognition language when changed
  useEffect(() => {
    if (shouldKeepListeningRef.current && isListening) {
      startListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, []);

  const speakWithBrowser = useCallback(
    (text: string): Promise<'browser' | 'none'> =>
      new Promise((resolve) => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          resolve('none');
          return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = 1.02;
        utterance.pitch = 0.96;

        isSpeakingRef.current = true;
        setIsSpeaking(true);

        utterance.onend = () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
          resolve('browser');
        };
        utterance.onerror = () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
          resolve('none');
        };

        window.speechSynthesis.speak(utterance);
      }),
    [lang]
  );

  const speakText = useCallback(
    async (
      text: string,
      engine: TtsEngine
    ): Promise<'elevenlabs' | 'gemini' | 'browser' | 'none'> => {
      const cleaned = text.trim();
      if (!cleaned) return 'none';

      stopSpeaking();

      if (engine === 'browser') {
        return speakWithBrowser(cleaned);
      }

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleaned, engine }),
        });

        if (res.ok) {
          const providerHeader = res.headers.get('X-Voice-Provider');
          const provider: 'elevenlabs' | 'gemini' =
            providerHeader === 'elevenlabs' ? 'elevenlabs' : 'gemini';
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);

          return await new Promise((resolve) => {
            const audio = new Audio(url);
            audioRef.current = audio;
            isSpeakingRef.current = true;
            setIsSpeaking(true);

            const cleanup = () => {
              URL.revokeObjectURL(url);
              if (audioRef.current === audio) {
                audioRef.current = null;
              }
              isSpeakingRef.current = false;
              setIsSpeaking(false);
            };

            audio.onended = () => {
              cleanup();
              resolve(provider);
            };
            audio.onerror = () => {
              cleanup();
              void speakWithBrowser(cleaned).then(resolve);
            };
            audio.play().catch(() => {
              cleanup();
              void speakWithBrowser(cleaned).then(resolve);
            });
          });
        }
      } catch {
        // Fallback to browser SpeechSynthesis below
      }

      return speakWithBrowser(cleaned);
    },
    [speakWithBrowser, stopSpeaking]
  );

  return {
    supported,
    isListening,
    isSpeaking,
    micError,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
