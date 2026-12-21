# AI Mock Interviewer 🎙️

**Practise frontend interviews out loud, with real follow-up questions.** It asks one question at a time and digs into vague answers the way a senior panel would. At the end you get a scored report covering clarity, depth and evidence.

![Interview screen](docs/interview.png)

## What it does

1. **Tailors the interview to you.** Pick the role, level and focus areas: React internals, performance, system design, JS/TS, state, accessibility or behavioural. You can also paste a job description and your resume to get questions about your own projects.
2. **Asks one question at a time, as a stream.** Questions are read aloud with the browser's speech synthesis.
3. **Lets you answer out loud.** Your speech is transcribed live with the Web Speech API. You can also type.
4. **Follows up like a real interviewer.** If an answer is vague or skips trade-offs, it asks a pointed follow-up, at most 2 per question. A solid answer moves you on.
5. **Scores you at the end.** You get an overall score, a verdict, and per-question scores for clarity, depth and evidence. Each question also gets what would make the answer stronger and an outline of a strong answer.

![Report](docs/report.png)

## How it works

| Piece | Implementation |
|---|---|
| Streaming questions | `streamText` from the Vercel AI SDK, streamed as plain text from a Next.js route handler and read with `ReadableStream` on the client |
| Turn control | The model starts every reply with `<question/>`, `<followup/>` or `<end/>`. The client hides partial tags while text streams in, and enforces the chosen number of questions. |
| Report | `generateObject` with a Zod schema, so the UI renders typed, validated JSON |
| Voice | `SpeechRecognition` with interim results (it restarts after pauses) and `speechSynthesis` |
| Models | Through the Vercel AI Gateway (default `anthropic/claude-haiku-5.5`; set `AI_MODEL` to change it) |
| Safety | Zod validation on every request, input size limits, output token caps and a per-IP rate limit |
| Offline demo mode | If the AI can't be reached, a built-in question bank with rule-based follow-ups keeps the whole flow working |

```
app/api/interview/route.ts   streams the next interviewer turn
app/api/report/route.ts      structured report via generateObject
components/                  Setup, Interview, Report
lib/prompts.ts               interviewer + reviewer prompts, tag parsing
lib/useSpeech.ts             dictation hook + text-to-speech
lib/demo.ts                  offline question bank and scoring
```

## Run it

```bash
npm install
npm run dev          # http://localhost:3000 (demo mode without a key)
npm test             # unit tests for tag parsing and the demo flow
```

To use real AI locally, copy `.env.example` to `.env.local` and add an `AI_GATEWAY_API_KEY`. On Vercel, the AI Gateway authenticates automatically, so you don't need a key.

## Why I built it

Senior frontend interviews are won on the follow-up questions: *why a Set?*, *what breaks at 100k rows?* This tool rehearses exactly that. It's a practice tool for preparing before interviews, not for use during them.

---

Built by [Megh Buch](https://meghbuch.in) · Next.js 16 · React 19 · Vercel AI SDK · Tailwind CSS 4 · [LinkedIn](https://www.linkedin.com/in/megh-buch)
