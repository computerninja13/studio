
import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/toaster';
import { ResidentsProvider } from '@/context/residents-context';
import { residents, pendingApprovals, alerts, rulesAndTips, addresses, boardMembers } from '@/lib/data';
import './globals.css';

export const metadata: Metadata = {
  title: 'Neighborhood Hub',
  description: 'Your neighborhood, connected.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialState = {
    residents: residents,
    pendingApprovals: pendingApprovals,
    alerts: alerts,
    pendingAlerts: [],
    rulesAndTips: rulesAndTips,
    addresses: addresses,
    boardMembers: boardMembers,
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Lora:wght@400;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <ResidentsProvider initialState={initialState}>
            {children}
        </ResidentsProvider>
        <Toaster />
      </body>
    </html>
  );
}
