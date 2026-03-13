
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Loader2, Send } from 'lucide-react';

export default function PushTestPage() {
    const { firebaseApp } = useFirebase();
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSendTestPush = async () => {
        setIsSubmitting(true);
        try {
            if (!firebaseApp) {
                throw new Error("Firebase is not initialized.");
            }

            const supported = await isSupported();
            if (!supported) {
                throw new Error("Push notifications are not supported in this browser.");
            }
            
            const messaging = getMessaging(firebaseApp);
            const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
            if (!VAPID_KEY) {
                throw new Error("VAPID key is not configured in environment variables.");
            }
            const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });
            
            if (!currentToken) {
                throw new Error("Could not get a push token. Please make sure notifications are enabled for this site.");
            }

            const functions = getFunctions(firebaseApp);
            const sendTestPush = httpsCallable(functions, 'sendTestPush');
            
            toast({
                title: "Sending Test...",
                description: `Sending notification to token: ${currentToken.substring(0, 20)}...`
            });

            const result = await sendTestPush({ token: currentToken });
            const resultData = result.data as any;

            if (resultData.success) {
                toast({
                    title: "Test Sent Successfully!",
                    description: "You should receive a push notification shortly.",
                });
            } else {
                 const errorMessage = resultData.error?.message || "The function returned a failure status.";
                 throw new Error(errorMessage);
            }

        } catch (error: any) {
            console.error("Error sending test push:", error);
            toast({
                title: "Test Failed",
                description: error.message || "An unknown error occurred.",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex flex-col flex-1">
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">Push Notification Test</h1>
            </div>
            <div className="flex-1 space-y-6">
                <Card className="max-w-xl">
                    <CardHeader>
                        <CardTitle>Send a Test Notification</CardTitle>
                        <CardDescription>
                            Click the button below to send a test push notification to your current device.
                            This will verify that the connection between your browser and the Firebase messaging service is working correctly.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleSendTestPush} disabled={isSubmitting}>
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                            {isSubmitting ? 'Sending...' : 'Send Test Push'}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
