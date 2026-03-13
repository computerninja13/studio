
'use client';

import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

export function FirebaseMessagingInitializer() {
    const { toast } = useToast();

    useEffect(() => {
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.register('/firebase-messaging-sw.js')
                .then(registration => {
                    console.log('FCM Service Worker registered successfully:', registration);
                }).catch(error => {
                    console.error('FCM Service Worker registration failed:', error);
                    toast({
                        title: 'Could not set up notifications',
                        description: 'The notification service worker failed to register.',
                        variant: 'destructive',
                    });
                });
        }
    }, [toast]);

    return null; // This component doesn't render anything
}
