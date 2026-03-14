
'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Bell, BellOff, Loader2, Send } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { httpsCallable } from 'firebase/functions';
import { getFunctions } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";


export default function AdminPushTestPage() {
  const { firebaseApp } = useFirebase();
  const functions = firebaseApp ? getFunctions(firebaseApp) : null;
  const { toast } = useToast();
  const [log, setLog] = useState<string[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [isClientSupported, setIsClientSupported] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission | null>(null);

  useEffect(() => {
    isSupported().then(supported => {
        setIsClientSupported(supported);
        if (supported && 'permissions' in navigator) {
            navigator.permissions.query({name: 'notifications'}).then(status => {
                setPermissionStatus(status.state);
                status.onchange = () => {
                    setPermissionStatus(status.state);
                };
            });
        }
    });
  }, []);

  const addLog = (message: string) => {
    console.log(message);
    setLog(prev => [...prev, message]);
  };

  const handleSendTestPush = async () => {
    setIsTesting(true);
    setLog([]);
    addLog("Starting push notification test...");

    if (!isClientSupported) {
        addLog("Error encountered: Push notifications are not supported in this browser.");
        addLog("Test finished.");
        setIsTesting(false);
        return;
    }
    
    if (permissionStatus === 'denied') {
        addLog("Error encountered: Notification permission is blocked by the browser.");
        addLog("Test finished.");
        setIsTesting(false);
        return;
    }

    if (!firebaseApp || !functions) {
      addLog("Error encountered: Firebase not initialized.");
      addLog("Test finished.");
      setIsTesting(false);
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_KEY;
    if (!vapidKey || vapidKey === 'YOUR_VAPID_KEY_HERE') {
        addLog("Error encountered: VAPID key not configured in .env file.");
        addLog("Please add NEXT_PUBLIC_VAPID_KEY to your .env file.");
        setIsTesting(false);
        toast({ title: "Configuration Error", description: "VAPID key is missing.", variant: "destructive" });
        return;
    }

    try {
      addLog("Getting messaging service...");
      const messaging = getMessaging(firebaseApp);
      addLog("Messaging service obtained.");
      
      addLog("Getting FCM token (this will request permission if needed)...");
      const currentToken = await getToken(messaging, { vapidKey });

      if (currentToken) {
        addLog(`FCM Token obtained: ${currentToken.substring(0, 20)}...`);
        addLog("Sending token to backend function for test push...");
        
        const sendTestPush = httpsCallable(functions, 'sendTestPush');
        const result = await sendTestPush({ token: currentToken });
        
        addLog("Backend function returned successfully.");
        console.log("Backend response:", result.data);
        
        toast({
          title: "Test Push Sent",
          description: "Check your device for a notification. It may take a moment to arrive.",
        });

      } else {
        addLog("No registration token available. Request permission to generate one.");
        toast({
          title: "Permission Required",
          description: "Notification permission is needed to get a token.",
          variant: "destructive"
        });
      }
    } catch (err: any) {
      let errorMessage = err.message;
      if (err.code === 'functions/internal' && err.message.includes('CORS')) {
          errorMessage = "CORS Error: The request to the Cloud Function was blocked. Make sure the function is deployed with the correct CORS settings.";
      }
      addLog(`Error encountered: ${errorMessage}`);
      console.error("Error sending test push:", err);
      toast({
        title: "Test Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      addLog("Test finished.");
      setIsTesting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      
      {!isClientSupported && (
          <Alert variant="destructive">
            <BellOff className="h-4 w-4" />
            <AlertTitle>Browser Not Supported</AlertTitle>
            <AlertDescription>
                This browser does not support push notifications. Please try a different browser like Chrome, Firefox, or Edge.
            </AlertDescription>
        </Alert>
      )}

      {isClientSupported && permissionStatus === 'denied' && (
          <Alert variant="destructive">
            <BellOff className="h-4 w-4" />
            <AlertTitle>Permission Denied</AlertTitle>
            <AlertDescription>
                You have blocked notifications for this site. To test push notifications, you must enable them in your browser's site settings, then reload this page.
            </AlertDescription>
        </Alert>
      )}

       {isClientSupported && permissionStatus === 'granted' && (
          <Alert>
            <Bell className="h-4 w-4" />
            <AlertTitle>Permission Granted</AlertTitle>
            <AlertDescription>
                Push notifications are enabled for this device. You're ready to send a test.
            </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Test Push Notification</CardTitle>
          <CardDescription>
            Click the button below to send a test notification to your current device. This will verify that your Firebase Cloud Messaging setup is working correctly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleSendTestPush} disabled={isTesting || !isClientSupported || permissionStatus === 'denied'}>
            {isTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
            {isTesting ? 'Running Test...' : 'Send Test Notification'}
          </Button>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle>Diagnostic Log</CardTitle>
            <CardDescription>
                This log shows the step-by-step process of the test.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="bg-muted rounded-lg p-4 h-64 overflow-y-auto font-mono text-xs">
                <Table>
                    <TableBody>
                        {log.map((entry, index) => (
                        <TableRow key={index}>
                            <TableCell className="p-1">{new Date().toLocaleTimeString()}</TableCell>
                            <TableCell className="p-1">{entry}</TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
