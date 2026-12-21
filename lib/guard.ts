import { google } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';
import { z } from 'zod';
import { FOCUS_AREAS, LEVELS, LIMITS } from './types.ts';

export const configSchema = z.object({
  role: z.string().trim().min(2).max(80),
  level: z.enum(LEVELS),
  focus: z.array(z.enum(FOCUS_AREAS)).max(FOCUS_AREAS.length),
  questionCount: z.number().int().min(1).max(LIMITS.maxQuestions),
  jobDescription: z.string().max(LIMITS.maxContextChars * 2).default(''),
  resume: z.string().max(LIMITS.maxContextChars * 2).default(''),
});

export const turnsSchema = z
  .array(
    z.object({
      role: z.enum(['interviewer', 'candidate']),
      text: z.string().max(LIMITS.maxTextChars),
      kind: z.enum(['question', 'followup', 'closing']).optional(),
    }),
  )
  .max(LIMITS.maxTurns);

// Best-effort per-instance rate limit, so a public demo can't burn through AI credits.
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, max = 40, windowMs = 10 * 60_000): boolean {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}

// Model selection:
// - GOOGLE_GENERATIVE_AI_API_KEY set → Google Gemini directly (free tier available from Google AI Studio).
// - otherwise → Vercel AI Gateway (authenticates automatically on Vercel; AI_GATEWAY_API_KEY locally).
export const MODEL: LanguageModel = process.env.GOOGLE_GENERATIVE_AI_API_KEY
  ? google(process.env.AI_MODEL || 'gemini-3.5-flash-lite')
  : process.env.AI_MODEL || 'anthropic/claude-haiku-5.5';

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
