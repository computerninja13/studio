
import { Suspense } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AppLogo } from '@/components/icons';
import { LoginForm } from './login-form';

function LoginSkeleton() {
  return (
    <Card className="shadow-2xl w-full max-w-md">
      <CardHeader className="space-y-1 text-center">
        <div className="flex justify-center items-center gap-2 mb-4">
          <AppLogo className="w-8 h-8 text-primary" />
          <CardTitle className="text-3xl font-bold font-headline tracking-tight">
            Silver Lake Portal
          </CardTitle>
        </div>
        <Skeleton className="h-4 w-4/5 mx-auto" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full !mt-6" />
        <div className="relative !mt-6">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                Or continue with
                </span>
            </div>
        </div>
        <Skeleton className="h-10 w-full !mt-6" />
      </CardContent>
      <CardFooter className="flex-col">
        <Skeleton className="h-4 w-3/5" />
      </CardFooter>
    </Card>
  );
}


export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
      <div className="w-full max-w-md">
        <Suspense fallback={<LoginSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
