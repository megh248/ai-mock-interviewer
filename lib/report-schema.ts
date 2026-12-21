import { z } from 'zod';

const score = z.number().int().min(1).max(5);

export const reportSchema = z.object({
  overall: z.number().int().min(0).max(100).describe('Overall score out of 100 for this level'),
  verdict: z.enum(['Strong hire signal', 'Leaning hire', 'Needs work', 'Not ready yet']),
  headline: z.string().describe('One sentence summing up the performance'),
  strengths: z.array(z.string()).min(1).max(4),
  focusNext: z.array(z.string()).min(1).max(4).describe('What to practise before the next interview'),
  questions: z.array(
    z.object({
      question: z.string().describe('The main question, shortened'),
      summary: z.string().describe('What the candidate said, in one or two sentences'),
      scores: z.object({ clarity: score, depth: score, evidence: score }),
      improvements: z.array(z.string()).min(1).max(3),
      strongAnswer: z.string().describe('A short outline of a strong answer, 2–4 sentences'),
    }),
  ),
});

export type Report = z.infer<typeof reportSchema>;
