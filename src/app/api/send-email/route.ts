
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';

export async function POST(req: NextRequest) {
  try {
    const { to, subject, html } = await req.json();

    if (!to || !subject || !html) {
      return NextResponse.json({ error: 'Missing required fields: to, subject, html' }, { status: 400 });
    }

    // Replace placeholder with actual base URL
    const processedHtml = html.replace(/{{APP_BASE_URL}}/g, appBaseUrl);

    const { data, error } = await resend.emails.send({
      from: `Silver Lake Portal <${fromEmail}>`,
      to: fromEmail, // Send the primary email to the sender.
      bcc: to, // Put all subscribers in the BCC field to send one email.
      subject,
      html: processedHtml,
    });

    if (error) {
      console.error('Resend API Error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Server Error:', error);
    if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: 'An unknown error occurred' }, { status: 500 });
  }
}
