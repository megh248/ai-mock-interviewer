'use client';
import { useState } from 'react';
import Interview from '@/components/Interview.tsx';
import Report from '@/components/Report.tsx';
import Setup from '@/components/Setup.tsx';
import type { InterviewConfig, Turn } from '@/lib/types.ts';

type Stage = { name: 'setup' } | { name: 'interview'; config: InterviewConfig } | { name: 'report'; config: InterviewConfig; turns: Turn[] };

export default function Home() {
  const [stage, setStage] = useState<Stage>({ name: 'setup' });
  const [lastConfig, setLastConfig] = useState<InterviewConfig | undefined>();
  const [demo, setDemo] = useState(false);

  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:pt-14">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <button onClick={() => setStage({ name: 'setup' })} className="text-left">
            <span className="block text-sm font-semibold uppercase tracking-[0.18em] text-accent">AI Mock Interviewer</span>
          </button>
          {stage.name === 'setup' && (
            <>
              <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight [text-wrap:balance] sm:text-5xl">Practise frontend interviews out loud, with real <span className="whitespace-nowrap">follow-ups</span>.</h1>
              <p className="mt-4 max-w-2xl text-lg text-muted">
                It asks one question at a time, digs into vague answers like a senior panel would, then scores your clarity, depth and evidence.
              </p>
            </>
          )}
        </div>
      </header>

      {stage.name === 'setup' && (
        <Setup
          initial={lastConfig}
          onStart={(config) => {
            setLastConfig(config);
            setStage({ name: 'interview', config });
          }}
        />
      )}
      {stage.name === 'interview' && (
        <Interview config={stage.config} demo={demo} setDemo={setDemo} onFinish={(turns) => setStage({ name: 'report', config: stage.config, turns })} />
      )}
      {stage.name === 'report' && <Report config={stage.config} turns={stage.turns} demo={demo} onRestart={() => setStage({ name: 'setup' })} />}

      <footer className="mt-16 border-t border-line pt-6 text-sm text-muted">
        <p>
          Built by <a className="underline hover:text-ink" href="https://www.meghbuch.in">Megh Buch</a> with Next.js 16, the Vercel AI SDK and the Web Speech API.
          A practice tool for rehearsing before interviews, not for use during them.
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <a className="underline hover:text-ink" href="https://www.meghbuch.in/blog/ai-mock-interviewer/">How it works</a>
          <a className="underline hover:text-ink" href="https://github.com/megh248/ai-mock-interviewer">Source on GitHub</a>
          <a className="underline hover:text-ink" href="https://react-compiler-lab.vercel.app/">React Compiler Lab</a>
        </p>
      </footer>
    </main>
  );
}
