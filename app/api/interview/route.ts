import { streamText } from 'ai';
import { z } from 'zod';
import { configSchema, json, MODEL, rateLimited, turnsSchema } from '@/lib/guard.ts';
import { interviewerSystemPrompt } from '@/lib/prompts.ts';

export const maxDuration = 30;

const bodySchema = z.object({ config: configSchema, turns: turnsSchema });

export async function POST(req: Request) {
  if (rateLimited(req)) return json({ error: 'Too many requests. Try again in a few minutes.' }, 429);
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'Invalid request' }, 400);
  const { config, turns } = parsed.data;

  const messages = turns.map((t) => ({
    role: t.role === 'interviewer' ? ('assistant' as const) : ('user' as const),
    content: t.role === 'interviewer' ? `<${t.kind ?? 'question'}/> ${t.text}`.replace('<closing/>', '<end/>') : t.text,
  }));
  if (messages.length === 0 || messages[messages.length - 1].role === 'assistant') {
    messages.push({ role: 'user', content: messages.length === 0 ? 'Hi, I am ready to start.' : '(continue)' });
  }

  const result = streamText({
    model: MODEL,
    system: interviewerSystemPrompt(config),
    messages,
    maxOutputTokens: 300,
    temperature: 0.6,
  });

  // Stream plain text to the client. If the model call fails before any text is sent,
  // end with a marker so the client can switch to demo mode instead of hanging.
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let sent = false;
      try {
        for await (const part of result.fullStream) {
          if (part.type === 'text-delta' && part.text) {
            sent = true;
            controller.enqueue(encoder.encode(part.text));
          } else if (part.type === 'error') {
            throw part.error;
          }
        }
      } catch (err) {
        console.error('interview stream failed', err);
        if (!sent) controller.enqueue(encoder.encode('\u0000AI_UNAVAILABLE'));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
