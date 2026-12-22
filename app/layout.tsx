import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/fraunces';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Mock Interviewer: practise frontend interviews out loud',
  description: 'A voice-first mock interviewer that asks real follow-up questions and scores your answers. Built with Next.js and the Vercel AI SDK.',
  metadataBase: new URL('https://megh-mock-interviewer.vercel.app'),
  openGraph: {
    title: 'AI Mock Interviewer: practise frontend interviews out loud',
    description: 'Streamed questions, spoken answers, real follow-ups and a scored report.',
    url: 'https://megh-mock-interviewer.vercel.app/',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
