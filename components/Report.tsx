'use client';
import { useEffect, useRef, useState } from 'react';
import { demoReport } from '@/lib/demo.ts';
import type { Report as ReportData } from '@/lib/report-schema.ts';
import { transcriptText } from '@/lib/prompts.ts';
import type { InterviewConfig, Turn } from '@/lib/types.ts';

const DIMENSIONS = [
  ['clarity', 'Clarity'],
  ['depth', 'Depth'],
  ['evidence', 'Evidence'],
] as const;

function Bar({ value }: { value: number }) {
  return (
    <div className="flex gap-1" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`h-2 w-6 rounded-full ${n <= value ? (value >= 4 ? 'bg-emerald-500' : value >= 3 ? 'bg-amber-500' : 'bg-red-400') : 'bg-line'}`} />
      ))}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? '#10b981' : score >= 55 ? '#f59e0b' : '#ef4444';
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0" role="img" aria-label={`Overall score ${score} out of 100`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-line)" strokeWidth="10" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      <text x="60" y="58" textAnchor="middle" className="fill-ink font-display" fontSize="32" fontWeight="600">{score}</text>
      <text x="60" y="80" textAnchor="middle" className="fill-muted" fontSize="12">out of 100</text>
    </svg>
  );
}

export default function Report({ config, turns, demo, onRestart }: { config: InterviewConfig; turns: Turn[]; demo: boolean; onRestart: () => void }) {
  const [report, setReport] = useState<ReportData | null>(null);
  const [usedDemo, setUsedDemo] = useState(demo);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      if (!demo) {
        try {
          const res = await fetch('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ config, turns }) });
          if (res.ok) {
            const data = await res.json();
            if (data.report) return setReport(data.report);
          }
        } catch { /* fall through to demo */ }
      }
      setUsedDemo(true);
      setReport(demoReport(turns));
    })();
  }, [config, demo, turns]);

  if (!report) {
    return (
      <div className="rounded-2xl border border-line bg-card px-6 py-16 text-center">
        <p className="caret font-display text-2xl">Reviewing your answers</p>
        <p className="mt-2 text-muted">Scoring clarity, depth and evidence for each question…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {usedDemo && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demo-mode report.</strong> These scores are rough rules of thumb, not AI feedback.
        </p>
      )}
      <section className="flex flex-col items-center gap-6 rounded-2xl border border-line bg-card p-6 sm:flex-row">
        <ScoreRing score={report.overall} />
        <div className="flex-1">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">{report.verdict}</p>
          <h2 className="mt-1 font-display text-2xl leading-snug">{report.headline}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">What went well</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">{report.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Practise next</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">{report.focusNext.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {report.questions.map((q, i) => (
          <article key={i} className="rounded-2xl border border-line bg-card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Question {i + 1}</p>
                <h3 className="mt-1 font-display text-lg leading-snug">{q.question}</h3>
                <p className="mt-2 text-sm text-muted">{q.summary}</p>
              </div>
              <dl className="shrink-0 space-y-1.5 text-sm">
                {DIMENSIONS.map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-3">
                    <dt className="w-16 text-muted">{label}</dt>
                    <dd><Bar value={q.scores[key]} /></dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="mt-4 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
              <div>
                <h4 className="font-semibold">Make it stronger</h4>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{q.improvements.map((s, j) => <li key={j}>{s}</li>)}</ul>
              </div>
              <div>
                <h4 className="font-semibold">A strong answer would…</h4>
                <p className="mt-1 text-muted">{q.strongAnswer}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <button onClick={onRestart} className="rounded-xl bg-accent px-5 py-3 font-semibold text-white hover:brightness-110">Practise again</button>
        <button
          onClick={async () => { await navigator.clipboard.writeText(transcriptText(turns)); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="rounded-xl border border-line bg-card px-5 py-3 font-semibold hover:border-ink"
        >
          {copied ? 'Copied ✓' : 'Copy transcript'}
        </button>
      </div>
    </div>
  );
}
