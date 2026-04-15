
"use client";

import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/firebase";
import { sendPasswordResetEmail } from "firebase/auth";

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
});

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [emailSent, setEmailSent] = useState(false);
  const auth = useAuth();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    form.clearErrors();
    try {
      const appUrl = window.location.origin;
      const actionCodeSettings = {
        url: `${appUrl}/reset-password`,
        handleCodeInApp: true,
      };

      await sendPasswordResetEmail(auth, values.email, actionCodeSettings);

      // We show success even if the email doesn't exist in the system
      // to prevent email enumeration attacks.
      setEmailSent(true);

    } catch (error: any) {
      console.error("Password Reset Error:", error);
      // In a real app, you might want to log this error to a service
      // but always show a generic message to the user for security.
      toast({
        title: "Request Failed",
        description: "An unexpected error occurred. Please try again later.",
        variant: "destructive",
      });
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center items-center gap-2 mb-4">
              <AppLogo className="w-8 h-8 text-primary" />
              <CardTitle className="text-3xl font-bold font-headline tracking-tight">
                Reset Password
              </CardTitle>
            </div>
            {emailSent ? (
                <CardDescription>
                    If an account exists for that email, a reset link has been sent. Please check your inbox (and spam folder).
                </CardDescription>
            ) : (
                <CardDescription>
                    Enter your email to receive a password reset link.
                </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {emailSent ? (
                <Button asChild className="w-full">
                    <Link href="/">Return to Login</Link>
                </Button>
            ) : (
                <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                            <Input placeholder="name@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" className="w-full !mt-6" disabled={form.formState.isSubmitting}>
                      {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                      {form.formState.isSubmitting ? 'Sending...' : 'Send Reset Link'}
                    </Button>
                </form>
                </Form>
            )}
          </CardContent>
            <CardFooter className="flex-col">
                <p className="text-sm text-muted-foreground">
                Remember your password?{" "}
                <Link
                    href="/"
                    className="font-semibold text-primary hover:underline"
                >
                    Log In
                </Link>
                </p>
            </CardFooter>
        </Card>
      </div>
    </main>
  );
}
