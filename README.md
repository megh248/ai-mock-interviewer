# AI Mock Interviewer 🎙️

**Practise frontend interviews out loud, with real follow-up questions.** It asks one question at a time and digs into vague answers the way a senior panel would. At the end you get a scored report covering clarity, depth and evidence.

**Live demo: [megh-mock-interviewer.vercel.app](https://megh-mock-interviewer.vercel.app)**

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
| Models | Vercel AI Gateway (default `anthropic/claude-haiku-5.5`) or Google Gemini directly (`gemini-3.5-flash-lite`). Set `AI_MODEL` to change the model. |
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

### Connecting a model

Without a model connection, the app runs in offline demo mode. To connect one, pick one of these:

1. **Vercel AI Gateway** (default). On Vercel it authenticates automatically once AI Gateway is enabled for the account. Locally, set `AI_GATEWAY_API_KEY`.
2. **Google Gemini** (free tier). Set `GOOGLE_GENERATIVE_AI_API_KEY` to a key from [Google AI Studio](https://aistudio.google.com/apikey).

See `.env.example`.

## Why I built it

Senior frontend interviews are won on the follow-up questions: *why a Set?*, *what breaks at 100k rows?* This tool rehearses exactly that. It's a practice tool for preparing before interviews, not for use during them.

---

Built by [Megh Buch](https://meghbuch.in) · Next.js 16 · React 19 · Vercel AI SDK · Tailwind CSS 4 · [LinkedIn](https://www.linkedin.com/in/megh-buch)
