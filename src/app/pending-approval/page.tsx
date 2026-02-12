"use client";

import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Home } from 'lucide-react';
import { PendingApprovalForm } from './form';

function PendingApprovalSkeleton() {
    return (
        <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
                <Home className="mx-auto h-12 w-12 text-primary" />
                <Skeleton className="h-8 w-48 mx-auto mt-4" />
                <Skeleton className="h-4 w-full max-w-sm mx-auto mt-2" />
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <Skeleton className="h-10 w-full" />
                </div>
            </CardContent>
        </Card>
    )
}


export default function PendingApprovalPage() {
  // This page is now wrapped by the AppLayout, which provides the suspense boundary
  // and handles all routing. This page's only responsibility is to show the form
  // if a user is directed here.
  return (
      <Suspense fallback={<PendingApprovalSkeleton />}>
          <PendingApprovalForm />
      </Suspense>
  );
}
