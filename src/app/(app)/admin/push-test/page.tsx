
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ServerOff } from 'lucide-react';

export default function AdminPushTestPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Feature Unavailable</CardTitle>
          <CardDescription>
            The push notification feature is currently disabled due to environmental constraints.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Alert variant="destructive">
                <ServerOff className="h-4 w-4" />
                <AlertTitle>Under Maintenance</AlertTitle>
                <AlertDescription>
                    We are working to resolve an issue with the hosting environment that prevents this feature from working. Please check back later.
                </AlertDescription>
            </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
