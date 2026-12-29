import './globals.css';

import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import type { ReactNode } from 'react';

import { SiteHeader } from '@/components/site-header';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: { default: 'devtools-bar', template: '%s · devtools-bar' },
  description:
    'Developer tools for Next.js + Payload apps in one floating launcher: links, switches, a route map and request fixes.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en' className={`${sans.variable} ${mono.variable}`}>
      <body className='min-h-dvh font-sans'>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
