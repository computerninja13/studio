
'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Send } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { getMessaging, getToken } from 'firebase/messaging';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useUser } from '@/context/user-context';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';


export default function AdminPushTestPage() {
  const { firebaseApp, firestore } = useFirebase();
  const { user } = useUser();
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

    if (!firebaseApp || !firestore || !user) {
        appendLog('Error: Firebase App, Firestore, or User not available.');
        setIsTesting(false);
        return;
    }

    try {
      appendLog('Getting messaging service...');
      const messaging = getMessaging(firebaseApp);
      appendLog('Messaging service obtained.');

      appendLog('Getting FCM token (this will request permission if needed)...');
      
      const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
      if (!VAPID_KEY) {
        throw new Error("VAPID key is not configured in environment variables (NEXT_PUBLIC_VAPID_KEY).");
      }
      
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

      if (currentToken) {
        appendLog(`FCM Token obtained: ...${currentToken.slice(-20)}`);

        appendLog('Saving token to user profile...');
        const userDocRef = doc(firestore, 'users', user.id);
        await updateDoc(userDocRef, { fcmTokens: arrayUnion(currentToken) });
        appendLog('Token saved successfully.');
        
        appendLog('Calling "sendTestPush" cloud function...');
        const functions = getFunctions(firebaseApp);
        const sendTestPush = httpsCallable(functions, 'sendTestPush');
        const result = await sendTestPush({ token: currentToken });
        
        appendLog(`Cloud function executed successfully. Response: ${JSON.stringify(result.data)}`);
      } else {
        appendLog('No registration token available. Permission may have been denied or blocked.');
      }
    } catch (error: any) {
      appendLog(`Error encountered: ${error.message}`);
      console.error("Error sending test push:", error);
    } finally {
      appendLog('Test finished.');
      setIsTesting(false);
    }
  }, [firebaseApp, firestore, user, appendLog]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a Test Notification</CardTitle>
          <CardDescription>
            Click the button to request notification permission, save your device's token, and send a test push message.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleSendTestPush} disabled={isTesting || !firebaseApp}>
            {isTesting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {isTesting ? 'Testing...' : 'Run Full Push Test'}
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
