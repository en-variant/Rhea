import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { Caveat, DM_Sans, Fraunces, JetBrains_Mono, Kalam } from 'next/font/google';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { DevClearStorageButton } from '@/components/DevClearStorageButton';
import { InteractiveEffects } from '@/components/InteractiveEffects';
import { LoadingProvider } from '@/components/LoadingProvider';
import { RheaIllusionLoader } from '@/components/RheaIllusionLoader';
import { TransitionProvider } from '@/components/TransitionProvider';
import './globals.css';
import '../lib/rhea-motion.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  preload: true,
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
  preload: true,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  preload: true,
});

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
  preload: true,
});

const kalam = Kalam({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-kalam',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL('http://localhost:3000'),
  title: 'Rhea Notebook',
  description:
    'Turn one vague project request into a confirmed brief that never guesses. Built by Team Zenin.',
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'Rhea Notebook',
    description:
      'Turn one vague project request into a confirmed brief that never guesses. Built by Team Zenin.',
    images: ['/og.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rhea Notebook',
    description:
      'Turn one vague project request into a confirmed brief that never guesses. Built by Team Zenin.',
    images: ['/og.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#1f4d38',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${caveat.variable} ${kalam.variable} h-full antialiased`}
    >
      <body className="paper-grain min-h-full flex flex-col text-forestDeep font-sans selection:bg-coral/25 selection:text-forestDeep">
        <AuthProvider>
          <LoadingProvider initialBootMs={1800}>
            <Suspense
              fallback={
                <RheaIllusionLoader
                  variant="inline"
                  label="Loading your project…"
                />
              }
            >
              <TransitionProvider>
                <div className="relative flex flex-1 flex-col">{children}</div>
                <InteractiveEffects />
                <DevClearStorageButton />
              </TransitionProvider>
            </Suspense>
          </LoadingProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
