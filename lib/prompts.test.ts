import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTag, visibleWhileStreaming } from './prompts.ts';
import { demoNextTurn, demoReport } from './demo.ts';
import type { InterviewConfig, Turn } from './types.ts';

test('parseTag reads each tag', () => {
  assert.deepEqual(parseTag('<followup/> Why a Set?'), { kind: 'followup', text: 'Why a Set?' });
  assert.deepEqual(parseTag('  <end/> Thanks!'), { kind: 'closing', text: 'Thanks!' });
  assert.deepEqual(parseTag('No tag here'), { kind: 'question', text: 'No tag here' });
});

test('partial tags are hidden while streaming', () => {
  assert.equal(visibleWhileStreaming('<follo'), '');
  assert.equal(visibleWhileStreaming('<question/> Walk me'), 'Walk me');
});

const config: InterviewConfig = { role: 'Frontend Engineer', level: 'Senior', focus: ['Performance'], questionCount: 2, jobDescription: '', resume: '' };

test('demo interview follows up on short answers and ends after the chosen count', () => {
  const turns: Turn[] = [];
  const push = (raw: string) => { const p = parseTag(raw); turns.push({ role: 'interviewer', text: p.text, kind: p.kind }); return p.kind; };
  assert.equal(push(demoNextTurn(config, turns)), 'question');
  turns.push({ role: 'candidate', text: 'Profile it.' });
  assert.equal(push(demoNextTurn(config, turns)), 'followup');
  turns.push({ role: 'candidate', text: "I don't know" });
  assert.equal(push(demoNextTurn(config, turns)), 'question');
  turns.push({ role: 'candidate', text: 'skip' });
  assert.equal(push(demoNextTurn(config, turns)), 'closing');
  const r = demoReport(turns);
  assert.equal(r.questions.length, 2);
  assert.ok(r.overall >= 0 && r.overall <= 100);
});
