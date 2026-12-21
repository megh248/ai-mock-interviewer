import { generateObject } from 'ai';
import { z } from 'zod';
import { configSchema, json, MODEL, rateLimited, turnsSchema } from '@/lib/guard.ts';
import { reportSystemPrompt, transcriptText } from '@/lib/prompts.ts';
import { reportSchema } from '@/lib/report-schema.ts';

export const maxDuration = 60;

const bodySchema = z.object({ config: configSchema, turns: turnsSchema });

export async function POST(req: Request) {
  if (rateLimited(req, 10)) return json({ error: 'Too many requests. Try again in a few minutes.' }, 429);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'Invalid request' }, 400);
  const { config, turns } = parsed.data;

  try {
    const { object } = await generateObject({
      model: MODEL,
      schema: reportSchema,
      system: reportSystemPrompt(config),
      prompt: `Transcript:\n\n${transcriptText(turns)}`,
      maxOutputTokens: 2500,
    });
    return json({ report: object });
  } catch (err) {
    console.error('report failed', err);
    return json({ error: 'AI_UNAVAILABLE' }, 503);
  }
}
