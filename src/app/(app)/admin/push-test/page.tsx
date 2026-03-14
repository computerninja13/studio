
'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Send } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { getMessaging, getToken } from 'firebase/messaging';
import { httpsCallable } from 'firebase/functions';
import { getFunctions } from 'firebase/functions';

export default function AdminPushTestPage() {
  const { firebaseApp } = useFirebase();
  const [log, setLog] = useState<string[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  const appendLog = useCallback((message: string) => {
    console.log(message);
    setLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  }, []);

  const handleSendTestPush = useCallback(async () => {
    setIsTesting(true);
    setLog([]);
    appendLog('Starting push notification test...');

    try {
      appendLog('Getting messaging service...');
      const messaging = getMessaging(firebaseApp);
      appendLog('Messaging service obtained.');

      appendLog('Getting FCM token (this will request permission if needed)...');
      
      // Request permission and get token
      const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
      if (!VAPID_KEY) {
        throw new Error("VAPID key is not configured.");
      }
      
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

      if (currentToken) {
        appendLog(`FCM Token obtained: ...${currentToken.slice(-10)}`);
        
        appendLog('Calling "sendTestPush" cloud function...');
        const functions = getFunctions(firebaseApp);
        const sendTestPush = httpsCallable(functions, 'sendTestPush');
        const result = await sendTestPush({ token: currentToken });
        
        appendLog(`Cloud function executed successfully. Response: ${JSON.stringify(result.data)}`);
      } else {
        appendLog('No registration token available. Permission may have been denied.');
        throw new Error('Permission denied.');
      }
    } catch (error: any) {
      let errorMessage = error.message;
      if (error.code === 'messaging/permission-blocked') {
        errorMessage = 'Notification permission is blocked. Please enable it in your browser settings for this site.';
      } else if (error.code === 'messaging/permission-default') {
        errorMessage = 'Notification permission was dismissed.';
      }
      appendLog(`Error encountered: ${errorMessage}`);
      console.error("Error sending test push:", error);
    } finally {
      appendLog('Test finished.');
      setIsTesting(false);
    }
  }, [firebaseApp, appendLog]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a Test Notification</CardTitle>
          <CardDescription>
            Click the button below to send a test push notification to your current browser. You may be prompted to grant notification permissions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleSendTestPush} disabled={isTesting}>
            {isTesting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {isTesting ? 'Testing...' : 'Send Test Push'}
          </Button>
          <Card className="bg-muted">
            <CardHeader>
                <CardTitle className="text-base">Diagnostic Log</CardTitle>
            </CardHeader>
            <CardContent>
                <pre className="text-xs bg-background p-4 rounded-lg h-64 overflow-y-auto font-mono">
                  {log.join('\n')}
                </pre>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}
