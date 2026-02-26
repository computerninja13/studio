
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { AppLogo } from "@/components/icons";

export default function PrivacyPolicyPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
      <div className="w-full max-w-3xl space-y-6">
        <div className="flex justify-center items-center gap-2 mb-4">
            <Link href="/">
                <AppLogo className="w-8 h-8 text-primary" />
            </Link>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
                Privacy Policy
            </h1>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Privacy Policy for Silver Lake Portal</CardTitle>
          </CardHeader>
          <CardContent className="prose max-w-none text-muted-foreground">
            <p>
              <strong>Last Updated:</strong> {new Date().toLocaleDateString()}
            </p>
            <p>
              The Silver Lake Association ("we," "us," or "our") operates the Silver Lake Portal application (the "Service"). This page informs you of our policies regarding the collection, use, and disclosure of personal data when you use our Service and the choices you have associated with that data.
            </p>
            <h3>Information Collection and Use</h3>
            <p>
              We collect several different types of information for various purposes to provide and improve our Service to you.
            </p>
            <h4>Types of Data Collected</h4>
            <ul>
              <li>
                <strong>Personal Data:</strong> While using our Service, we may ask you to provide us with certain personally identifiable information that can be used to contact or identify you ("Personal Data"). Personally identifiable information may include, but is not limited to:
                <ul>
                  <li>Email address</li>
                  <li>Full name</li>
                  <li>Phone number</li>
                  <li>Physical address</li>
                </ul>
              </li>
              <li>
                <strong>Usage Data:</strong> We may also collect information on how the Service is accessed and used ("Usage Data"). This Usage Data is for internal analytics and is not shared.
              </li>
            </ul>
            <h3>Use of Data</h3>
            <p>The Silver Lake Association uses the collected data for the following purposes:</p>
            <ul>
              <li>To provide and maintain our Service.</li>
              <li>To create a resident directory accessible only to other approved residents of the Silver Lake community.</li>
              <li>To notify you about neighborhood alerts, events, and newsletters.</li>
              <li>To manage your account and your registration request.</li>
              <li>To allow you to participate in interactive features of our Service when you choose to do so.</li>
            </ul>
            <h3>Data Sharing and Disclosure</h3>
            <p>Your Personal Data, specifically your name, address, email, and phone number, will be visible to other approved members of the Silver Lake Portal within the resident directory. We do not sell or share your personal data with any third-party marketers or external organizations. Your information is strictly for community use.</p>
            <h3>Data Security</h3>
            <p>The security of your data is important to us. We use industry-standard security measures provided by Google Cloud and Firebase to protect your information. However, remember that no method of transmission over the Internet or method of electronic storage is 100% secure.</p>
            <h3>Your Data Protection Rights</h3>
            <p>You have the following data protection rights:</p>
            <ul>
                <li>The right to access, update, or delete the information we have on you. You can do this at any time through your Profile page.</li>
                <li>The right of rectification.</li>
                <li>The right to object.</li>
                <li>The right of restriction.</li>
                <li>The right to data portability.</li>
            </ul>
             <h3>Changes to This Privacy Policy</h3>
            <p>We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page. You are advised to review this Privacy Policy periodically for any changes.</p>
            <h3>Contact Us</h3>
            <p>If you have any questions about this Privacy Policy, please contact the board.</p>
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
