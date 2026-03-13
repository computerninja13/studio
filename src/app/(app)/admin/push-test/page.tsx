
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Loader2, Send } from 'lucide-react';

export default function AdminPushTestPage() {
  const { firebaseApp } = useFirebase();
  const { toast } = useToast();
  const [isSending, setIsSending] = useState(false);

  const handleSendTestPush = async () => {
    if (!firebaseApp) {
      toast({ title: 'Firebase not initialized.', variant: 'destructive' });
      return;
    }
    
    setIsSending(true);

    try {
      // 1. Check for support
      const supported = await isSupported();
      if (!supported) {
        throw new Error('Push notifications are not supported in this browser.');
      }
      
      const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
      if (!VAPID_KEY) {
        throw new Error('VAPID key is not configured. Push notifications cannot be enabled.');
      }
      
      // 2. Get permission and token
      const messaging = getMessaging(firebaseApp);
      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        throw new Error('Push notification permission denied.');
      }
      
      const token = await getToken(messaging, { vapidKey: VAPID_KEY });
      if (!token) {
        throw new Error('Could not get push token. Service worker may not be registered correctly.');
      }

      // 3. Call the backend function
      const functions = getFunctions(firebaseApp);
      const sendTestPush = httpsCallable(functions, 'sendTestPush');
      const result = await sendTestPush({ token });
      
      console.log('Backend function result:', result.data);
      toast({
        title: 'Test Message Sent Successfully',
        description: 'The backend function executed without error. You should receive a notification shortly.',
      });

    } catch (error: any) {
        console.error('Error sending test push:', error);
        let description = 'An unknown error occurred.';
        if (error.code && error.message) {
            // Firebase error
            description = `Code: ${error.code}, Message: ${error.message}`;
        } else if (error.message) {
            description = error.message;
        }
        toast({
            title: 'Error Sending Test Push',
            description,
            variant: 'destructive',
        });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a Test Push Notification</CardTitle>
          <CardDescription>
            This tool requests permission, gets a push token from your browser, and sends it to a backend function to send a single test notification back to you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleSendTestPush} disabled={isSending}>
            {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            {isSending ? 'Sending...' : 'Send Test Push'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
