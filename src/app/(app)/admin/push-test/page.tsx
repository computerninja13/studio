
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
import { Loader2, Send, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function AdminPushTestPage() {
  const { firebaseApp } = useFirebase();
  const { toast } = useToast();
  const [isSending, setIsSending] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const handleSendTestPush = async () => {
    // This function is disabled.
    return;
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a Test Push Notification</CardTitle>
          <CardDescription>
            This tool is temporarily disabled while we resolve an issue with the service worker configuration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <Info className="h-4 w-4" />
            <AlertTitle>Feature Unavailable</AlertTitle>
            <AlertDescription>
              The push notification test feature is currently offline. We are working on a fix.
            </AlertDescription>
          </Alert>
          <Button onClick={handleSendTestPush} disabled={true}>
            <Send className="mr-2 h-4 w-4" />
            Send Test Push
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
