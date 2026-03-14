
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Info } from 'lucide-react';

export default function AdminPushTestPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Push Notification Test</h1>
      <Card>
        <CardHeader>
          <CardTitle>Feature Unavailable</CardTitle>
          <CardDescription>
            This feature is currently disabled due to a persistent issue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3 p-4 rounded-lg border bg-amber-50 border-amber-200">
            <Info className="w-5 h-5 mt-1 text-amber-600 shrink-0" />
            <div>
              <p className="font-medium text-amber-800">Under Maintenance</p>
              <p className="text-sm text-amber-700">
                The push notification system is currently under review and has been temporarily disabled to ensure application stability.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
