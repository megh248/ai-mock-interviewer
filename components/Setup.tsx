'use client';
import { useState } from 'react';
import { FOCUS_AREAS, LEVELS, type FocusArea, type InterviewConfig } from '@/lib/types.ts';

const DEFAULT_FOCUS: FocusArea[] = ['React internals', 'Performance', 'Frontend system design'];

export default function Setup({ onStart, initial }: { onStart: (c: InterviewConfig) => void; initial?: InterviewConfig }) {
  const [role, setRole] = useState(initial?.role ?? 'Frontend Engineer');
  const [level, setLevel] = useState<InterviewConfig['level']>(initial?.level ?? 'Senior');
  const [focus, setFocus] = useState<FocusArea[]>(initial?.focus ?? DEFAULT_FOCUS);
  const [questionCount, setQuestionCount] = useState(initial?.questionCount ?? 4);
  const [jobDescription, setJobDescription] = useState(initial?.jobDescription ?? '');
  const [resume, setResume] = useState(initial?.resume ?? '');
  const [showContext, setShowContext] = useState(Boolean(initial?.jobDescription || initial?.resume));

  const toggle = (f: FocusArea) => setFocus((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        onStart({ role: role.trim() || 'Frontend Engineer', level, focus, questionCount, jobDescription, resume });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="text-sm font-medium">Role</span>
          <input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            maxLength={80}
            className="mt-1.5 w-full rounded-xl border border-line bg-card px-4 py-3 outline-none focus:border-accent focus:ring-4 focus:ring-accent-soft"
          />
        </label>
        <fieldset>
          <legend className="text-sm font-medium">Level</legend>
          <div className="mt-1.5 flex rounded-xl border border-line bg-card p-1">
            {LEVELS.map((l) => (
              <button
                type="button"
                key={l}
                onClick={() => setLevel(l)}
                aria-pressed={level === l}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${level === l ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
              >
                {l}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Focus areas</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {FOCUS_AREAS.map((f) => {
            const on = focus.includes(f);
            return (
              <button
                type="button"
                key={f}
                onClick={() => toggle(f)}
                aria-pressed={on}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition ${on ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-card text-muted hover:text-ink'}`}
              >
                {on ? '✓ ' : ''}
                {f}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="block">
        <span className="text-sm font-medium">
          Main questions: <strong>{questionCount}</strong>{' '}
          <span className="font-normal text-muted">(follow-ups come on top, about {questionCount * 4}–{questionCount * 6} minutes)</span>
        </span>
        <input type="range" min={2} max={8} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="mt-2 w-full accent-[var(--color-accent)]" />
      </label>

      <div className="rounded-2xl border border-line bg-card">
        <button type="button" onClick={() => setShowContext((s) => !s)} className="flex w-full items-center justify-between px-5 py-4 text-left" aria-expanded={showContext}>
          <span>
            <span className="font-medium">Tailor it to a job</span>
            <span className="block text-sm text-muted">Paste a job description and your resume to get questions about your own projects.</span>
          </span>
          <span className="text-muted">{showContext ? '−' : '+'}</span>
        </button>
        {showContext && (
          <div className="grid gap-4 border-t border-line px-5 py-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium">Job description</span>
              <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={7} maxLength={12000} placeholder="Paste the JD…" className="mt-1.5 w-full rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm outline-none focus:border-accent" />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Your resume (text)</span>
              <textarea value={resume} onChange={(e) => setResume(e.target.value)} rows={7} maxLength={12000} placeholder="Paste your resume…" className="mt-1.5 w-full rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm outline-none focus:border-accent" />
            </label>
            <p className="text-xs text-muted sm:col-span-2">Nothing is stored. Text is sent to the AI model only for this session.</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="rounded-xl bg-accent px-6 py-3.5 font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-accent-soft">
          Start interview →
        </button>
        <span className="text-sm text-muted">Best in Chrome. You’ll answer out loud, or you can type.</span>
      </div>
    </form>
  );
}
