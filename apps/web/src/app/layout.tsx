import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AstraCX — Voice-First Customer Experience Platform',
  description: 'AI-powered voice assistant that turns every customer conversation into actionable intelligence. Powered by Gemini.',
  keywords: ['voice AI', 'customer experience', 'AI assistant', 'CX platform', 'Gemini'],
  authors: [{ name: 'AstraCX' }],
  openGraph: {
    title: 'AstraCX — Voice-First Customer Experience Platform',
    description: 'Deploy an intelligent voice assistant in minutes. Built on Google AI.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased bg-[#080810] text-white min-h-screen">
        {children}
      </body>
    </html>
  );
}
