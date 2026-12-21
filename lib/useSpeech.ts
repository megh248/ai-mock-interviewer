'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal typings for the Web Speech API (not in TypeScript's DOM lib).
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Live speech-to-text. `finalText` keeps everything said; `interim` is the words still being recognised. */
export function useDictation() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const wanted = useRef(false);

  useEffect(() => setSupported(getRecognition() !== null), []);

  const start = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor) return;
    setError(null);
    const r = new Ctor();
    r.lang = 'en-IN';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let finals = '';
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals += res[0].transcript;
        else live += res[0].transcript;
      }
      if (finals) setFinalText((t) => (t ? `${t} ${finals.trim()}` : finals.trim()));
      setInterim(live);
    };
    r.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error === 'not-allowed' ? 'Microphone access was blocked.' : e.error);
    };
    // Chrome stops after a pause; restart while the user still wants to talk.
    r.onend = () => {
      if (wanted.current) {
        try { r.start(); } catch { /* already started */ }
      } else {
        setListening(false);
        setInterim('');
      }
    };
    rec.current = r;
    wanted.current = true;
    r.start();
    setListening(true);
  }, []);

  const stop = useCallback(() => {
    wanted.current = false;
    rec.current?.stop();
  }, []);

  const reset = useCallback(() => {
    setFinalText('');
    setInterim('');
  }, []);

  useEffect(() => () => { wanted.current = false; rec.current?.stop(); }, []);

  return { supported, listening, finalText, setFinalText, interim, error, start, stop, reset };
}

/** Reads interviewer lines aloud with the browser's built-in voices. */
export function speak(text: string, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return onEnd?.();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  u.voice = voices.find((v) => /en-(IN|GB)/.test(v.lang) && /Google|Natural|Premium/i.test(v.name)) ?? voices.find((v) => v.lang.startsWith('en')) ?? null;
  u.rate = 1.03;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}
