
"use client";

import { useEffect, useState, Suspense } from 'react';
import Link from "next/link";
import { useSearchParams, useRouter } from 'next/navigation';
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { AppLogo } from "@/components/icons";
import { useAuth } from "@/firebase";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';

const formSchema = z.object({
  password: z.string().min(8, { message: "Password must be at least 8 characters." }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

function ResetPasswordContents() {
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [oobCode, setOobCode] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    const code = searchParams.get('oobCode');
    if (!code) {
      setError("Invalid or missing password reset link. Please request a new one.");
      setIsVerifying(false);
      return;
    }
    setOobCode(code);

    verifyPasswordResetCode(auth, code)
      .then((userEmail) => {
        setEmail(userEmail);
        setIsVerifying(false);
      })
      .catch((err) => {
        console.error(err);
        setError("The password reset link is invalid or has expired. Please request a new one.");
        setIsVerifying(false);
      });
  }, [searchParams, auth]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!oobCode) return;

    try {
      await confirmPasswordReset(auth, oobCode, values.password);
      toast({
        title: "Password Updated",
        description: "Your password has been successfully reset. You can now log in.",
      });
      router.push('/'); // Redirect to login page
    } catch (err: any) {
      console.error(err);
      toast({
        title: "Error Resetting Password",
        description: "Could not reset your password. The link may have expired.",
        variant: "destructive",
      });
    }
  }

  if (isVerifying) {
    return (
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-1 text-center">
            <AppLogo className="w-8 h-8 text-primary mx-auto" />
            <CardTitle className="text-3xl font-bold font-headline tracking-tight">Verifying Link</CardTitle>
            <CardDescription>Please wait while we check your password reset link.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center h-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
       <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-1 text-center">
            <AppLogo className="w-8 h-8 text-primary mx-auto" />
            <CardTitle className="text-3xl font-bold font-headline tracking-tight text-destructive">Link Invalid</CardTitle>
            <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
            <Button asChild className="w-full">
                <Link href="/forgot-password">Request New Link</Link>
            </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md shadow-2xl">
      <CardHeader className="space-y-1 text-center">
        <AppLogo className="w-8 h-8 text-primary mx-auto" />
        <CardTitle className="text-3xl font-bold font-headline tracking-tight">Set a New Password</CardTitle>
        <CardDescription>Enter a new password for your account: {email}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm New Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full !mt-6" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {form.formState.isSubmitting ? 'Saving...' : 'Save New Password'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
            <Suspense fallback={<div>Loading...</div>}>
                <ResetPasswordContents />
            </Suspense>
        </main>
    );
}
