
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { AppLogo } from "@/components/icons";

export default function TermsOfServicePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
      <div className="w-full max-w-3xl space-y-6">
        <div className="flex justify-center items-center gap-2 mb-4">
            <Link href="/">
                <AppLogo className="w-8 h-8 text-primary" />
            </Link>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
                Terms of Service
            </h1>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Terms of Service for Silver Lake Portal</CardTitle>
          </CardHeader>
          <CardContent className="prose max-w-none text-muted-foreground">
            <p>
              <strong>Last Updated:</strong> {new Date().toLocaleDateString()}
            </p>
            <p>
              Welcome to the Silver Lake Portal. By accessing or using our Service, you agree to be bound by these Terms of Service ("Terms"). If you disagree with any part of the terms, then you may not access the Service.
            </p>
            <h3>1. Accounts</h3>
            <p>
              When you create an account with us, you must provide us information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our Service. You are responsible for safeguarding the password that you use to access the Service and for any activities or actions under your password.
            </p>
            <h3>2. User Conduct</h3>
            <p>
              You agree not to use the Service to:
            </p>
            <ul>
                <li>Post or transmit any content that is unlawful, harmful, threatening, abusive, harassing, defamatory, vulgar, obscene, or otherwise objectionable.</li>
                <li>Impersonate any person or entity, or falsely state or otherwise misrepresent your affiliation with a person or entity.</li>
                <li>Engage in any other conduct that restricts or inhibits anyone's use or enjoyment of the Service, or which, as determined by us, may harm the Silver Lake Association or users of the Service or expose them to liability.</li>
            </ul>
             <h3>3. Resident Directory</h3>
            <p>
              The resident directory is for community purposes only. You may not use information from the directory for commercial solicitation or any other purpose not expressly permitted by the Silver Lake Association. Misuse of the directory information is a breach of these Terms.
            </p>
            <h3>4. Termination</h3>
            <p>
              We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the Service will immediately cease.
            </p>
            <h3>5. Governing Law</h3>
            <p>
              These Terms shall be governed and construed in accordance with the laws of the state, without regard to its conflict of law provisions.
            </p>
             <h3>6. Changes to Terms</h3>
            <p>We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will try to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion.</p>
            <h3>Contact Us</h3>
            <p>If you have any questions about these Terms, please contact the board.</p>
          </CardContent>
        </Card>
        <div className="text-center">
             <Link href="/" className="text-sm text-primary hover:underline">
                Return to Login
              </Link>
        </div>
      </div>
    </main>
  );
}
