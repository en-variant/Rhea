import type { Metadata } from 'next';
import { Caveat, DM_Sans, Fraunces, JetBrains_Mono } from 'next/font/google';
import { InteractiveEffects } from '@/components/InteractiveEffects';
import { ThreadCanvasLoader } from '@/components/anim/ThreadCanvasLoader';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  preload: false,
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
  preload: false,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  preload: false,
});

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: 'Rhea — Receipts for every requirement',
  description:
    'Turn one vague project request into a confirmed brief that never guesses. Built by Team Zenin.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="paper-grain min-h-full flex flex-col text-forestDeep font-sans selection:bg-coral/25 selection:text-forestDeep">
        <ThreadCanvasLoader />
        <div className="relative z-[1] flex flex-1 flex-col">{children}</div>
        <InteractiveEffects />
      </body>
    </html>
  );
}
