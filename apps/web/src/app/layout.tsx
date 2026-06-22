import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BusKaro — Smart Bus Reservation & Live Telemetry',
  description: 'Book bus tickets instantly with Redis seat locks, track real-time locations, and scan QR passes securely.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
