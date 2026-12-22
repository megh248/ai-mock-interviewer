'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { demoNextTurn } from '@/lib/demo.ts';
import { parseTag, visibleWhileStreaming } from '@/lib/prompts.ts';
import type { InterviewConfig, Turn } from '@/lib/types.ts';
import { speak, stopSpeaking, useDictation } from '@/lib/useSpeech.ts';

type Props = {
  config: InterviewConfig;
  demo: boolean;
  setDemo: (d: boolean) => void;
  onFinish: (turns: Turn[]) => void;
};

async function fetchNextTurn(config: InterviewConfig, turns: Turn[], onText: (raw: string) => void): Promise<string | null> {
  const res = await fetch('/api/interview', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ config, turns }),
  });
  if (!res.ok || !res.body) return null;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    raw += decoder.decode(value, { stream: true });
    if (!raw.includes('\u0000')) onText(raw);
  }
  if (raw.includes('\u0000AI_UNAVAILABLE') || !raw.trim()) return null;
  return raw;
}

function useElapsed(running: boolean) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!running) return;
    setSecs(0);
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

export default function Interview({ config, demo, setDemo, onFinish }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const dictation = useDictation();
  const bottomRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const demoRef = useRef(demo);
  demoRef.current = demo;

  const asked = turns.filter((t) => t.role === 'interviewer' && t.kind === 'question').length;
  const waitingForAnswer = streaming === null && !finished && turns.at(-1)?.role === 'interviewer';
  const elapsed = useElapsed(waitingForAnswer);

  const addInterviewerTurn = useCallback(
    (raw: string, history: Turn[]) => {
      let { kind, text } = parseTag(raw);
      const questionsSoFar = history.filter((t) => t.role === 'interviewer' && t.kind === 'question').length;
      // Keep the interview to the number of questions the candidate chose.
      if (kind === 'question' && questionsSoFar >= config.questionCount) {
        kind = 'closing';
        text = 'That’s all the questions I had. Thanks, that was a good session.';
      }
      const next = [...history, { role: 'interviewer' as const, text, kind }];
      setTurns(next);
      if (kind === 'closing') setFinished(true);
      if (voiceOn) speak(text);
    },
    [config.questionCount, voiceOn],
  );

  const askNext = useCallback(
    async (history: Turn[]) => {
      setError(null);
      setStreaming('');
      try {
        let raw: string | null = null;
        if (!demoRef.current) raw = await fetchNextTurn(config, history, (r) => setStreaming(visibleWhileStreaming(r)));
        if (raw === null) {
          if (!demoRef.current) setDemo(true);
          demoRef.current = true;
          await new Promise((r) => setTimeout(r, 450));
          raw = demoNextTurn(config, history);
        }
        addInterviewerTurn(raw, history);
      } catch {
        setError('Something went wrong getting the next question.');
      } finally {
        setStreaming(null);
      }
    },
    [addInterviewerTurn, config, setDemo],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void askNext([]);
  }, [askNext]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, streaming]);

  useEffect(() => () => stopSpeaking(), []);

  const answer = dictation.listening ? [dictation.finalText, dictation.interim].filter(Boolean).join(' ') : dictation.finalText;

  function submit() {
    const text = answer.trim();
    if (!text || !waitingForAnswer) return;
    dictation.stop();
    stopSpeaking();
    const next = [...turns, { role: 'candidate' as const, text }];
    setTurns(next);
    dictation.reset();
    void askNext(next);
  }

  function skip() {
    if (!waitingForAnswer) return;
    dictation.stop();
    stopSpeaking();
    const next = [...turns, { role: 'candidate' as const, text: "I don't know this one, let's move on." }];
    setTurns(next);
    dictation.reset();
    void askNext(next);
  }

  const lastInterviewer = [...turns].reverse().find((t) => t.role === 'interviewer');

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span>
              Question <strong className="text-ink">{Math.max(asked, 1)}</strong> of {config.questionCount}
            </span>
            {lastInterviewer?.kind === 'followup' && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">follow-up</span>}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setVoiceOn((v) => !v); stopSpeaking(); }}
              className="rounded-lg border border-line bg-card px-3 py-1.5"
              aria-pressed={voiceOn}
              aria-label={voiceOn ? 'Voice on. Turn off reading questions aloud' : 'Voice off. Turn on reading questions aloud'}
            >
              <span aria-hidden>{voiceOn ? '🔊' : '🔇'}</span>
              <span className="ml-1 hidden sm:inline">{voiceOn ? 'Voice on' : 'Voice off'}</span>
            </button>
            <button onClick={() => { dictation.stop(); stopSpeaking(); onFinish(turns); }} className="rounded-lg border border-line bg-card px-3 py-1.5 hover:text-ink disabled:opacity-40" disabled={turns.length < 2}>
              End <span className="hidden sm:inline">&amp; get report</span>
            </button>
          </div>
        </div>

        {demo && (
          <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            <strong>Demo mode.</strong> The AI isn’t reachable right now, so questions come from a built-in bank and follow-ups are rule-based.
          </p>
        )}

        <ol className="space-y-4" aria-live="polite">
          {turns.map((t, i) => (
            <li key={i} className={t.role === 'interviewer' ? '' : 'flex justify-end'}>
              {t.role === 'interviewer' ? (
                <div className="rounded-2xl border border-line bg-card px-5 py-4">
                  <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Interviewer{t.kind === 'followup' ? ' · follow-up' : ''}</div>
                  <p className={`font-display leading-snug ${i === turns.length - 1 ? 'text-2xl' : 'text-lg text-ink/80'}`}>{t.text}</p>
                  {voiceOn && <button onClick={() => speak(t.text)} className="mt-2 text-xs text-muted hover:text-accent">↻ Replay</button>}
                </div>
              ) : (
                <div className="max-w-[85%] rounded-2xl bg-ink px-5 py-3.5 text-paper/95">
                  <div className="mb-1 text-xs font-medium uppercase tracking-wide text-paper/50">You</div>
                  <p className="whitespace-pre-wrap leading-relaxed">{t.text}</p>
                </div>
              )}
            </li>
          ))}
          {streaming !== null && (
            <li className="rounded-2xl border border-line bg-card px-5 py-4">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Interviewer</div>
              <p className="caret font-display text-2xl leading-snug">{streaming}</p>
            </li>
          )}
        </ol>

        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error} <button className="underline" onClick={() => askNext(turns)}>Retry</button></p>}

        {finished ? (
          <div className="mt-6 flex items-center gap-4 rounded-2xl border border-accent/30 bg-accent-soft px-5 py-4">
            <p className="flex-1 font-medium">Interview complete.</p>
            <button onClick={() => onFinish(turns)} className="rounded-xl bg-accent px-5 py-3 font-semibold text-white hover:brightness-110">See my report →</button>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-line bg-card p-4">
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>{dictation.listening ? 'Listening… speak naturally, pauses are fine' : 'Your answer'}</span>
              {waitingForAnswer && <span className="tabular-nums">⏱ {elapsed}</span>}
            </div>
            <textarea
              value={answer}
              onChange={(e) => dictation.setFinalText(e.target.value)}
              readOnly={dictation.listening}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); } }}
              rows={5}
              maxLength={4000}
              placeholder={dictation.supported ? 'Press the mic and answer out loud, or type here…' : 'Type your answer… (voice input needs Chrome or Edge)'}
              className="w-full resize-y rounded-xl border border-line bg-paper/40 px-4 py-3 leading-relaxed outline-none focus:border-accent"
              disabled={!waitingForAnswer && !dictation.listening}
            />
            {dictation.error && <p className="mt-2 text-sm text-red-700">{dictation.error}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {dictation.supported && (
                <button
                  onClick={() => (dictation.listening ? dictation.stop() : (stopSpeaking(), dictation.start()))}
                  disabled={!waitingForAnswer}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition disabled:opacity-40 sm:w-auto ${dictation.listening ? 'live-pulse bg-live text-white' : 'border border-line bg-paper hover:border-ink'}`}
                >
                  <span aria-hidden>{dictation.listening ? '■' : '🎙'}</span>
                  {dictation.listening ? 'Stop' : 'Answer out loud'}
                </button>
              )}
              <button onClick={submit} disabled={!waitingForAnswer || !answer.trim()} className="rounded-xl bg-accent px-5 py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-40">
                Send answer
              </button>
              <button onClick={skip} disabled={!waitingForAnswer} className="text-sm text-muted hover:text-ink disabled:opacity-40">
                I don’t know, skip
              </button>
              <span className="ml-auto hidden text-xs text-muted sm:inline">⌘/Ctrl + Enter to send</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </section>

      <aside className="space-y-4 text-sm lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-lg">Your interview</h2>
          <dl className="mt-3 space-y-2 text-muted">
            <div className="flex justify-between gap-3"><dt>Role</dt><dd className="text-right text-ink">{config.level} {config.role}</dd></div>
            <div className="flex justify-between gap-3"><dt>Focus</dt><dd className="text-right text-ink">{config.focus.join(', ') || 'General'}</dd></div>
            <div className="flex justify-between gap-3"><dt>Tailored</dt><dd className="text-ink">{config.jobDescription || config.resume ? 'Yes' : 'No'}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5 text-muted">
          <h2 className="font-display text-lg text-ink">How to answer well</h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li>Lead with a one-line answer.</li>
            <li>Back it with a real example from your work.</li>
            <li>Give a number you measured.</li>
            <li>Name the trade-off you accepted.</li>
          </ol>
        </div>
      </aside>
    </div>
  );
}
