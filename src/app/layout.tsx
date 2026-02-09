
import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/toaster';
import { ResidentsProvider } from '@/context/residents-context';
import './globals.css';
import * as data from '@/lib/data';

export const metadata: Metadata = {
  title: 'Silver Lake Portal',
  description: 'Your neighborhood, connected.',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Silver Lake Portal',
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Lora:wght@400;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <ResidentsProvider 
          initialResidents={data.residents}
          initialPendingApprovals={data.pendingApprovals}
          initialAlerts={data.alerts}
          initialRules={data.rulesAndTips}
          initialNewsletters={data.newsletters}
          initialAddresses={data.addresses}
          initialBoardMembers={data.boardMembers}
          initialEvents={data.events}
        >
            {children}
        </ResidentsProvider>
        <Toaster />
      </body>
    </html>
  );
}
