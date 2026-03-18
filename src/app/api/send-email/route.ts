
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';

export async function POST(req: NextRequest) {
  try {
    const { to, subject, html, fromName } = await req.json();

    if (!to || !subject || !html) {
      return NextResponse.json({ error: 'Missing required fields: to, subject, html' }, { status: 400 });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL;
    if (!fromEmail) {
        console.error("CRITICAL: RESEND_FROM_EMAIL environment variable is not set.");
        return NextResponse.json({ error: 'Server is not configured for sending emails. Missing sender email.' }, { status: 500 });
    }

    // This log will appear in your deployment's server logs (e.g., Vercel or Firebase App Hosting logs)
    console.log(`Attempting to send email from: ${fromEmail} with display name: ${fromName || 'Silver Lake Portal'}`);

    // Replace placeholder with actual base URL
    const processedHtml = html.replace(/{{APP_BASE_URL}}/g, appBaseUrl);
    const senderDisplayName = fromName || 'Silver Lake Portal';


    const { data, error } = await resend.emails.send({
      from: `${senderDisplayName} <${fromEmail}>`,
      to: fromEmail, // Send a copy to the main from address for records.
      bcc: to, // Put all subscribers in the BCC field.
      subject,
      html: processedHtml,
    });

    if (error) {
      console.error('Resend API Error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Server Error in send-email route:', error);
    if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: 'An unknown error occurred' }, { status: 500 });
  }
}
