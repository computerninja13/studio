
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
import { Loader2, Send } from 'lucide-react';

export default function AdminPushTestPage() {
  const { firebaseApp } = useFirebase();
  const { toast } = useToast();
  const [isSending, setIsSending] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const handleSendTestPush = async () => {
    if (!firebaseApp) {
      toast({ title: 'Firebase not initialized', variant: 'destructive' });
      return;
    }
    
    setIsSending(true);
    setTestResult(null);

    const supported = await isSupported();
    if (!supported) {
      toast({ title: 'Push not supported', description: 'This browser does not support push notifications.', variant: 'destructive' });
      setIsSending(false);
      return;
    }

    const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
    if (!VAPID_KEY) {
        toast({ title: "VAPID Key Missing", description: "The VAPID key for push notifications is not configured.", variant: "destructive" });
        setIsSending(false);
        return;
    }

    try {
      const messaging = getMessaging(firebaseApp);
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

      if (!currentToken) {
        toast({ title: 'Permission Denied', description: 'Could not get a push token. Please grant notification permission.', variant: 'destructive' });
        setIsSending(false);
        return;
      }
      
      const functionUrl = `https://us-central1-${firebaseApp.options.projectId}.cloudfunctions.net/sendTestPush`;

      const response = await fetch(functionUrl, {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
          },
          // The onRequest function expects the data payload directly in the body,
          // but the httpsCallable client wraps it in a 'data' object. We replicate that.
          body: JSON.stringify({ data: { token: currentToken } }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        // If the response is not OK, the body contains the error object.
        const errorMessage = result.error?.message || 'An unknown error occurred in the function.';
        throw new Error(errorMessage);
      }
      
      if (result.data.success) {
        toast({ title: 'Test Message Sent Successfully', description: `The backend function successfully sent the message via FCM.`});
        setTestResult(`Success! The backend function reported a successful send to your token.`);
      } else {
        const errorMessage = result.error?.message || 'An unknown error occurred in the function.';
        toast({ title: 'Backend Function Error', description: errorMessage, variant: 'destructive' });
        setTestResult(`Backend Error: ${errorMessage}`);
      }

    } catch (error: any) {
      console.error('Error calling sendTestPush function:', error);
      const description = error.message || 'An unknown network error occurred.';
      toast({ title: 'Failed to Send Push', description: description, variant: 'destructive' });
      setTestResult(`Function call failed: ${description}`);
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
            This tool allows you to send a test push notification to your current browser session to verify that Firebase Cloud Messaging (FCM) is configured correctly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Click the button below to get your browser's push token and send a test message to it from the backend. You should see a notification appear if your browser is set up to receive them.
          </p>
          <Button onClick={handleSendTestPush} disabled={isSending}>
            {isSending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {isSending ? 'Sending...' : 'Send Test Push'}
          </Button>
          {testResult && (
             <div className="p-4 bg-muted rounded-md mt-4">
                <h3 className="font-semibold">Test Result:</h3>
                <p className="text-sm text-muted-foreground break-words">{testResult}</p>
             </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
