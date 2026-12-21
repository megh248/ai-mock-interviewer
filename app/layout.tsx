import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/fraunces';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Mock Interviewer: practise frontend interviews out loud',
  description: 'A voice-first mock interviewer that asks real follow-up questions and scores your answers. Built with Next.js and the Vercel AI SDK.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
