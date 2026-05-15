
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';

/**
 * API route to send transactional emails via Resend.
 * Automatically handles batching/chunking of recipients to stay within
 * Resend's limit of 50 BCC recipients per message.
 */
export async function POST(req: NextRequest) {
  try {
    const { to, subject, html, fromName } = await req.json();

    if (!to || !Array.isArray(to) || to.length === 0 || !subject || !html) {
      return NextResponse.json({ error: 'Missing or invalid required fields: to (array), subject, html' }, { status: 400 });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL;
    if (!fromEmail) {
        console.error("CRITICAL: RESEND_FROM_EMAIL environment variable is not set.");
        return NextResponse.json({ error: 'Server is not configured for sending emails. Missing sender email.' }, { status: 500 });
    }

    // Replace placeholder with actual base URL for links in the email body
    const processedHtml = html.replace(/{{APP_BASE_URL}}/g, appBaseUrl);
    const senderDisplayName = fromName || 'Silver Lake Portal';

    // Resend has a limit of 50 recipients in the BCC field per email.
    // We split the 'to' array into chunks of 50.
    const BATCH_SIZE = 50;
    const batches: string[][] = [];
    for (let i = 0; i < to.length; i += BATCH_SIZE) {
      batches.push(to.slice(i, i + BATCH_SIZE));
    }

    console.log(`Email request received for ${to.length} recipients. Splitting into ${batches.length} batch(es).`);

    // Send each batch as a separate request to Resend.
    // We use Promise.all to send them in parallel for speed.
    const batchPromises = batches.map((batch, index) => {
      console.log(`Sending batch ${index + 1} with ${batch.length} recipients.`);
      return resend.emails.send({
        from: `${senderDisplayName} <${fromEmail}>`,
        to: fromEmail, // The "To" is the community address for administrative tracking
        bcc: batch,    // The residents are in BCC
        subject,
        html: processedHtml,
      });
    });

    const results = await Promise.all(batchPromises);

    // Check for any errors in the individual batch results
    const errors = results.filter(r => r.error);
    if (errors.length > 0) {
      console.error('Some email batches failed:', errors);
      // If all failed, return an error. If some succeeded, we return success with a warning log.
      if (errors.length === results.length) {
          return NextResponse.json({ error: 'All email batches failed to send.' }, { status: 500 });
      }
    }

    return NextResponse.json({ 
        success: true, 
        message: `Successfully processed ${batches.length} batches.`,
        recipientCount: to.length 
    });

  } catch (error) {
    console.error('Server Error in send-email route:', error);
    if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: 'An unknown error occurred' }, { status: 500 });
  }
}
