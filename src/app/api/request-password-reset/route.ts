
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import * as admin from 'firebase-admin';

// Initialize Resend
const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';

// Initialize Firebase Admin SDK
// Check if the app is already initialized to prevent errors
if (!admin.apps.length) {
  admin.initializeApp();
}

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }
  
  const appUrl = process.env.APP_BASE_URL || `https://${process.env.GCP_PROJECT || 'studio-2619566836-c0e28'}.web.app`;

  // This configuration is crucial for an in-app password reset flow.
  const actionCodeSettings = {
    url: `${appUrl}/reset-password`, // The link will redirect here with the oobCode
    handleCodeInApp: true, // IMPORTANT: This tells Firebase to let our app handle the reset.
  };

  try {
    // Check if user exists before generating link to avoid unnecessary operations.
    // We will not inform the client whether the user exists or not for security reasons.
    await admin.auth().getUserByEmail(email);

    const link = await admin.auth().generatePasswordResetLink(email, actionCodeSettings);

    await resend.emails.send({
      from: `Silver Lake Portal <${fromEmail}>`,
      to: email,
      subject: 'Reset Your Silver Lake Portal Password',
      html: `
        <h1>Reset Your Password</h1>
        <p>We received a request to reset the password for your account.</p>
        <p>Click the link below to set a new password:</p>
        <br/>
        <a href="${link}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
        <br/><br/>
        <p>If you did not request a password reset, you can safely ignore this email.</p>
      `,
    });

    // Always return success to the client
    return NextResponse.json({ success: true });

  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      // Don't reveal that the user doesn't exist.
      // Log it on the server and return a success response as if the email was sent.
      console.log(`Password reset requested for non-existent user: ${email}.`);
      return NextResponse.json({ success: true });
    }
    
    // For all other errors, log them and return a generic server error.
    console.error("Error in request-password-reset API route:", error);
    return NextResponse.json({ error: "An internal server error occurred." }, { status: 500 });
  }
}
