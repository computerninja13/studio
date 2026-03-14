
'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Send, AlertCircle } from 'lucide-react';

export default function AdminPushTestPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Send a Test Push Notification</CardTitle>
          <CardDescription>
            This tool is used to verify that the push notification system is working correctly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
           <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Feature Under Maintenance</AlertTitle>
            <AlertDescription>
              The push notification feature is temporarily disabled to resolve a critical application issue. The test button has been disabled to prevent errors. This will be re-enabled once the underlying problem is solved.
            </AlertDescription>
          </Alert>
          <Button disabled>
            <Send className="mr-2 h-4 w-4" />
            Send Test Push
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
