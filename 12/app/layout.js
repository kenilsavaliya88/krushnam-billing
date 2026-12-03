import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0A4F44' };

export const metadata = {
  title: 'Krushnam Polymer — Billing',
  description: 'Billing and invoicing for Krushnam Polymer',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}
