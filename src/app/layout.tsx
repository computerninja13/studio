
import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/toaster';
import { ResidentsProvider } from '@/context/residents-context';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';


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
  icons: {
    icon: '/logo.svg',
    apple: '/logo.svg',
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
        <FirebaseClientProvider>
          <ResidentsProvider>
              {children}
          </ResidentsProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
