import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'NovaOS',
  description: 'An original desktop environment simulator',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="h-dvh w-dvw overflow-hidden overscroll-none bg-black antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
