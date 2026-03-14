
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
import { Send, Loader2, TestTube } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getMessaging, getToken } from 'firebase/messaging';
import { useToast } from '@/hooks/use-toast';

export default function AdminPushTestPage() {
  const { firebaseApp } = useFirebase();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const addLog = (message: string) => {
    console.log(message);
    setLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };
  
  const handleSendTestPush = async () => {
    if (!firebaseApp) {
      addLog("Firebase app not available.");
      toast({ title: "Error", description: "Firebase is not initialized.", variant: "destructive" });
      return;
    }
    
    setIsLoading(true);
    setLog([]);
    addLog("Starting push notification test...");

    try {
      addLog("Getting messaging service...");
      const messaging = getMessaging(firebaseApp);
      addLog("Messaging service obtained.");
      
      const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
      if (!VAPID_KEY) {
        addLog("VAPID key is missing. Cannot get token.");
        throw new Error("VAPID key is not configured in environment variables (NEXT_PUBLIC_VAPID_KEY).");
      }

      addLog("Getting FCM token (this will request permission if needed)...");
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

      if (!currentToken) {
        addLog("Failed to get FCM token. The user may have denied permission, or the service worker is not registered correctly.");
        throw new Error("No registration token available. Request a token from the user first.");
      }
      addLog(`FCM Token obtained: ...${currentToken.slice(-10)}`);

      const functions = getFunctions(firebaseApp);
      const sendTestPush = httpsCallable(functions, 'sendTestPush');
      addLog("Calling 'sendTestPush' Cloud Function...");

      const result = await sendTestPush({ token: currentToken });
      
      addLog(`Cloud Function executed successfully. Result: ${JSON.stringify(result.data)}`);
      toast({ title: "Push Sent", description: "Test notification sent successfully." });

    } catch (error: any) {
      addLog(`Error encountered: ${error.message}`);
      console.error("Error sending test push:", error);
      toast({
        title: "Test Failed",
        description: error.message || "An unknown error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      addLog("Test finished.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a Test Push Notification</CardTitle>
          <CardDescription>
            This tool verifies that the entire push notification system is working by sending a message to this browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleSendTestPush} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {isLoading ? 'Sending...' : 'Send Test Push'}
          </Button>
        </CardContent>
      </Card>
      
      <Card>
          <CardHeader>
              <CardTitle className="flex items-center gap-2">
                  <TestTube className="h-5 w-5" />
                  Diagnostic Log
              </CardTitle>
              <CardDescription>
                  Real-time log of the steps taken during the test.
              </CardDescription>
          </CardHeader>
          <CardContent>
              {log.length > 0 ? (
                  <pre className="text-xs bg-muted p-4 rounded-md h-64 overflow-y-auto">
                      {log.join('\n')}
                  </pre>
              ) : (
                  <div className="text-sm text-muted-foreground text-center p-8">
                      Click "Send Test Push" to see diagnostic logs.
                  </div>
              )}
          </CardContent>
      </Card>
    </div>
  );
}
