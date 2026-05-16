
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';

/**
 * API route to send transactional emails via Resend.
 * Automatically handles batching/chunking of recipients to stay within
 * Resend's strict limit of 50 total recipients per request.
 * We use a BATCH_SIZE of 49 to account for the single 'To' recipient.
 */
export async function POST(req: NextRequest) {
  try {
    const { to, subject, html, fromName } = await req.json();

    if (!to || !Array.isArray(to) || to.length === 0 || !subject || !html) {
      return NextResponse.json({ error: 'Missing required fields: to (array), subject, html' }, { status: 400 });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL;
    if (!fromEmail) {
        console.error("RESEND_FROM_EMAIL environment variable is not set.");
        return NextResponse.json({ error: 'Server configuration error: Missing sender email.' }, { status: 500 });
    }

    // Process variables in HTML
    const processedHtml = html.replace(/{{APP_BASE_URL}}/g, appBaseUrl);
    const senderDisplayName = fromName || 'Silver Lake Portal';

    // Batching logic: Total limit is 50. We use 49 BCCs + 1 'To' address.
    const BATCH_SIZE = 49;
    const batches: string[][] = [];
    for (let i = 0; i < to.length; i += BATCH_SIZE) {
      batches.push(to.slice(i, i + BATCH_SIZE));
    }

    console.log(`[Email API] Processing ${to.length} recipients in ${batches.length} batch(es).`);

    const results = [];
    const errors = [];

    // Send batches sequentially with a 1s delay to prevent burst/rate issues
    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        try {
            console.log(`[Email API] Sending Batch ${i + 1}/${batches.length} (${batch.length} recipients)`);
            const { data, error } = await resend.emails.send({
                from: `${senderDisplayName} <${fromEmail}>`,
                to: fromEmail, 
                bcc: batch,
                subject,
                html: processedHtml,
            });

            if (error) {
                console.error(`[Email API] Batch ${i + 1} rejected by Resend:`, error);
                errors.push({ batch: i + 1, error });
            } else {
                results.push(data);
            }

            // Pause between batches
            if (batches.length > 1 && i < batches.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        } catch (batchError: any) {
            console.error(`[Email API] Batch ${i + 1} execution error:`, batchError);
            errors.push({ batch: i + 1, error: batchError.message });
        }
    }

    if (errors.length > 0 && errors.length === batches.length) {
        return NextResponse.json({ error: 'All email batches failed to send.', details: errors }, { status: 500 });
    }

    return NextResponse.json({ 
        success: true, 
        recipientCount: to.length,
        batchCount: batches.length,
        failedBatches: errors.length
    });

  } catch (error) {
    console.error('[Email API] Unhandled route error:', error);
    return NextResponse.json({ error: 'An unknown server error occurred' }, { status: 500 });
  }
}
