import type { Metadata } from 'next';
import './globals.css';

// Font loaded via CSS in globals.css to avoid build-time Google Fonts network requirement.
// In production on Vercel, next/font/google works correctly with network access.
const inter = { variable: '--font-inter' } as const;

export const metadata: Metadata = {
  title: 'CJD ARCL Leadership OS V5.0',
  description: 'HIOF-powered leadership intelligence system for CJD ARCL',
  robots: 'noindex, nofollow',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
