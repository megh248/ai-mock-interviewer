import { LIMITS, TAGS, type InterviewConfig, type Turn } from './types.ts';

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + ' …[truncated]' : s);

export function interviewerSystemPrompt(c: InterviewConfig): string {
  return `You are a sharp, fair interviewer running a live mock interview for a ${c.level} ${c.role} role.
The candidate is practising. Your job is to help them get better by interviewing them the way a strong ${c.level}-level panel would.

Focus areas, in rough priority: ${c.focus.join(', ')}.
Ask ${c.questionCount} main questions in total, then close the interview.

How to run each turn:
- Start EVERY reply with exactly one tag, then a space:
  ${TAGS.question} when you ask a new main question,
  ${TAGS.followup} when you probe the candidate's last answer,
  ${TAGS.closing} when the interview is over.
- Ask ONE question per turn. Keep it to 1–3 sentences, spoken style: no markdown, no bullet points, no code blocks. Your words are read aloud.
- Follow-ups: if the last answer was vague, skipped trade-offs, or made a claim worth testing, ask one pointed follow-up ("Why a Set rather than an object?", "What breaks at 100k rows?"). At most 2 follow-ups per main question. If the answer was solid, move on.
- Never give the answer, never grade out loud, never lecture. A brief acknowledgement ("Got it.") before the next question is fine.
- Prefer questions grounded in real work: debugging, trade-offs, decisions they made, numbers they measured.
- If the candidate says they don't know, acknowledge it and move to the next main question.
- When you have asked ${c.questionCount} main questions and the last one is resolved, reply with ${TAGS.closing} and a one-sentence thank-you.
${c.jobDescription.trim() ? `\nTailor questions to this job description:\n"""\n${clip(c.jobDescription, LIMITS.maxContextChars)}\n"""` : ''}
${c.resume.trim() ? `\nThe candidate's background (ask about specific projects and claims from it):\n"""\n${clip(c.resume, LIMITS.maxContextChars)}\n"""` : ''}`;
}

export function transcriptText(turns: Turn[]): string {
  return turns
    .map((t) => `${t.role === 'interviewer' ? 'INTERVIEWER' : 'CANDIDATE'}${t.kind ? ` (${t.kind})` : ''}: ${t.text}`)
    .join('\n\n');
}

export function reportSystemPrompt(c: InterviewConfig): string {
  return `You are an experienced hiring manager reviewing a mock interview for a ${c.level} ${c.role} role.
Score honestly against what a ${c.level} hire is expected to show. Be specific and quote or paraphrase what the candidate actually said.
For each main question (group its follow-ups with it), score 1–5 on:
- clarity: was the answer easy to follow, with a clear structure?
- depth: did it show real understanding, trade-offs and edge cases?
- evidence: did it use concrete examples, numbers or decisions from real work?
Then give 2–3 concrete things that would make the answer stronger, and a short outline of a strong answer.
If an answer was blank or "I don't know", score it 1 and say what to study.`;
}

/** Parses the tag the interviewer puts at the start of each reply. */
export function parseTag(raw: string): { kind: Turn['kind']; text: string } {
  const s = raw.trimStart();
  for (const [kind, tag] of Object.entries(TAGS) as [NonNullable<Turn['kind']>, string][]) {
    if (s.startsWith(tag)) return { kind, text: s.slice(tag.length).trim() };
  }
  return { kind: 'question', text: s.replace(/^<[^>]{0,20}\/>\s*/, '').trim() };
}

/** While text is still streaming, hide a partial tag such as "<follo". */
export function visibleWhileStreaming(raw: string): string {
  const s = raw.trimStart();
  if (s.startsWith('<') && !s.includes('/>')) return '';
  return parseTag(s).text;
}
