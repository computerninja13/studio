
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';

/**
 * API route to send transactional emails via Resend.
 * Automatically handles batching/chunking of recipients to stay within
 * Resend's limit of 50 BCC recipients per message.
 * Sends batches sequentially to ensure reliability and avoid rate limits.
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

    const results = [];
    const errors = [];

    // Send each batch sequentially.
    // Sequential sending is more reliable than Promise.all for large lists 
    // as it avoids hitting burst rate limits.
    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        console.log(`Sending batch ${i + 1}/${batches.length} with ${batch.length} recipients.`);
        
        try {
            const { data, error } = await resend.emails.send({
                from: `${senderDisplayName} <${fromEmail}>`,
                to: fromEmail, // The "To" is the community address for administrative tracking
                bcc: batch,    // The residents are in BCC
                subject,
                html: processedHtml,
            });

            if (error) {
                console.error(`Batch ${i + 1} failed:`, error);
                errors.push({ batch: i + 1, error });
            } else {
                results.push(data);
            }

            // Small delay between batches to respect transactional API limits
            if (batches.length > 1 && i < batches.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 250));
            }
        } catch (batchError: any) {
            console.error(`Exception in batch ${i + 1}:`, batchError);
            errors.push({ batch: i + 1, error: batchError.message });
        }
    }

    if (errors.length > 0) {
      console.error(`${errors.length} out of ${batches.length} batches failed.`);
      // If all failed, return an error. If some succeeded, return success with warnings.
      if (errors.length === batches.length) {
          return NextResponse.json({ error: 'All email batches failed to send.', details: errors }, { status: 500 });
      }
    }

    return NextResponse.json({ 
        success: true, 
        message: `Successfully processed ${batches.length} batches.`,
        recipientCount: to.length,
        failedBatches: errors.length
    });

  } catch (error) {
    console.error('Server Error in send-email route:', error);
    if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: 'An unknown error occurred' }, { status: 500 });
  }
}
