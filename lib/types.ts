export const FOCUS_AREAS = [
  'React internals',
  'Performance',
  'Frontend system design',
  'JavaScript & TypeScript',
  'State management',
  'Accessibility',
  'Behavioural',
] as const;
export type FocusArea = (typeof FOCUS_AREAS)[number];

export const LEVELS = ['Mid-level', 'Senior', 'Staff'] as const;
export type Level = (typeof LEVELS)[number];

export type InterviewConfig = {
  role: string;
  level: Level;
  focus: FocusArea[];
  questionCount: number;
  jobDescription: string;
  resume: string;
};

export type Turn = {
  role: 'interviewer' | 'candidate';
  text: string;
  /** For interviewer turns: whether this turn opened a new main question or probed the last answer. */
  kind?: 'question' | 'followup' | 'closing';
};

/** The interviewer starts each reply with exactly one of these tags; the client strips it. */
export const TAGS = { question: '<question/>', followup: '<followup/>', closing: '<end/>' } as const;

export const LIMITS = {
  maxTurns: 60,
  maxTextChars: 4000,
  maxContextChars: 6000,
  maxQuestions: 8,
};
