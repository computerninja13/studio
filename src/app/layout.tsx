
import type { Metadata, Viewport } from 'next';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';
import { UserProvider } from '@/context/user-context';
import { AppGatekeeper } from './app-gatekeeper';
import { Suspense } from 'react';
import { FirebaseMessagingInitializer } from '@/firebase/messaging-initializer';


export const metadata: Metadata = {
  title: 'Silver Lake Portal',
  description: 'Your neighborhood, connected.',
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

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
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
          <UserProvider>
            <FirebaseMessagingInitializer />
            <Suspense fallback={null}>
              <AppGatekeeper />
            </Suspense>
            {children}
          </UserProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
