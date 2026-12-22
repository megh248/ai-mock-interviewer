// Offline demo mode: used when the AI service can't be reached (e.g. running locally without a key).
// A fixed question bank with simple, rule-based follow-ups, so the whole flow still works end to end.
import type { InterviewConfig, Turn } from './types.ts';
import type { Report } from './report-schema.ts';

const BANK: Record<string, { q: string; followups: string[] }[]> = {
  'React internals': [
    { q: 'Walk me through what happens between calling setState and the new UI appearing on screen.', followups: ['Where does batching fit into that, and what changed in React 18?', 'How would you tell whether a re-render actually reached the DOM?'] },
    { q: 'When does a React component re-render, and how would you stop one that re-renders too often?', followups: ['When is React.memo not enough on its own?', 'What does the React Compiler change about this?'] },
  ],
  Performance: [
    { q: 'A long list in your app freezes for a few seconds when users expand a row. How do you find and fix the cause?', followups: ['How would you measure that the fix worked?', 'What is the trade-off of virtualising that list?'] },
    { q: 'What is INP, and how would you improve a poor INP score on an interactive page?', followups: ['How do you find which interaction is slow in production?'] },
  ],
  'Frontend system design': [
    { q: 'Design the frontend for a dashboard that shows live updates for ten thousand items.', followups: ['How do you keep the UI responsive when hundreds of updates arrive per second?', 'Where does that state live, and why?'] },
  ],
  'JavaScript & TypeScript': [
    { q: 'Explain the event loop, and where microtasks and requestAnimationFrame callbacks run.', followups: ['Give me a real bug you have seen caused by ordering here.'] },
    { q: 'How do you type an API response in TypeScript that you do not fully trust?', followups: ['Where would you validate it at runtime?'] },
  ],
  'State management': [
    { q: 'How do you decide what goes in server state, global client state and local component state?', followups: ['What problems have you seen from putting server data in Redux?'] },
  ],
  Accessibility: [
    { q: 'How would you make a custom accordion or dropdown fully keyboard and screen-reader accessible?', followups: ['How would you test that?'] },
  ],
  Behavioural: [
    { q: 'Tell me about a technical decision you pushed back on. What happened?', followups: ['What would you do differently now?'] },
    { q: 'Tell me about a time you helped a junior engineer improve.', followups: ['How did you know it worked?'] },
  ],
};

function plan(c: InterviewConfig) {
  const areas = c.focus.length ? c.focus : (Object.keys(BANK) as string[]);
  const out: { q: string; followups: string[] }[] = [];
  for (let i = 0; out.length < c.questionCount && i < 20; i++) {
    for (const a of areas) {
      const item = BANK[a]?.[i];
      if (item && out.length < c.questionCount) out.push(item);
    }
  }
  return out.length ? out : BANK['React internals'];
}

/** Returns the next interviewer line (with its tag) for the demo. */
export function demoNextTurn(c: InterviewConfig, turns: Turn[]): string {
  const questions = plan(c);
  const asked = turns.filter((t) => t.role === 'interviewer' && t.kind === 'question').length;
  if (asked === 0) return `<question/> Thanks for joining. Let's start. ${questions[0].q}`;

  const last = turns[turns.length - 1];
  let followupsSinceQuestion = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].role !== 'interviewer') continue;
    if (turns[i].kind === 'followup') followupsSinceQuestion++;
    else break;
  }
  const current = questions[Math.min(asked, questions.length) - 1];
  const words = last?.role === 'candidate' ? last.text.trim().split(/\s+/).filter(Boolean).length : 0;
  const dontKnow = /\b(don'?t know|not sure|no idea|skip)\b/i.test(last?.text ?? '');

  if (!dontKnow && words < 60 && followupsSinceQuestion < current.followups.length && followupsSinceQuestion < 2) {
    return `<followup/> ${current.followups[followupsSinceQuestion]}`;
  }
  if (asked >= questions.length) return '<end/> That is all from me. Thanks, that was a good session.';
  return `<question/> Got it. ${questions[asked].q}`;
}

/** Rough, rule-based scoring for demo mode only. */
export function demoReport(turns: Turn[]): Report {
  const groups: { question: string; answers: string[] }[] = [];
  for (const t of turns) {
    if (t.role === 'interviewer' && t.kind === 'question') groups.push({ question: t.text.replace(/^(Thanks for joining\. Let's start\.|Got it\.)\s*/, ''), answers: [] });
    else if (t.role === 'candidate' && groups.length) groups[groups.length - 1].answers.push(t.text);
  }
  const questions = groups.map((g) => {
    const text = g.answers.join(' ');
    const words = text.split(/\s+/).filter(Boolean).length;
    const hasNumbers = /\d/.test(text);
    const hasTradeoff = /\b(trade-?off|but|however|instead|because)\b/i.test(text);
    const depth = Math.min(5, 1 + Math.floor(words / 40) + (hasTradeoff ? 1 : 0));
    const evidence = Math.min(5, 1 + (hasNumbers ? 2 : 0) + (/\b(we|I) (built|shipped|measured|fixed|led)\b/i.test(text) ? 2 : 0));
    const clarity = Math.min(5, words < 15 ? 1 : words > 350 ? 3 : 4);
    return {
      question: g.question,
      summary: words ? `${words}-word answer${hasNumbers ? ' with numbers' : ''}${hasTradeoff ? ', mentions trade-offs' : ''}.` : 'No answer given.',
      scores: { clarity, depth, evidence },
      improvements: [
        ...(hasNumbers ? [] : ['Add a measured number, such as a time, size or count, before and after.']),
        ...(hasTradeoff ? [] : ['Name the trade-off of your approach and when you would choose differently.']),
        'Open with a one-sentence answer, then explain.',
      ].slice(0, 3),
      strongAnswer: 'Model answers need the AI, which wasn’t reachable for this session. Try again later for full feedback.',
    };
  });
  const avg = questions.length
    ? questions.reduce((s, q) => s + (q.scores.clarity + q.scores.depth + q.scores.evidence) / 3, 0) / questions.length
    : 1;
  return {
    overall: Math.round(avg * 20),
    verdict: avg >= 4 ? 'Strong hire signal' : avg >= 3 ? 'Leaning hire' : avg >= 2 ? 'Needs work' : 'Not ready yet',
    headline: 'Demo-mode estimate, based on answer length, numbers and trade-offs only.',
    strengths: ['You completed the session. Repeat it with the AI enabled for real feedback.'],
    focusNext: ['Practise answering with situation → decision → measured result.'],
    questions,
  };
}
