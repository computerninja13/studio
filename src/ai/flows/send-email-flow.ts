
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import sgMail from '@sendgrid/mail';

const emailSchema = z.object({
  to: z.string().email(),
  subject: z.string(),
  text: z.string(),
  html: z.string(),
});
export type Email = z.infer<typeof emailSchema>;

// Set the API key for SendGrid
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
} else {
  console.warn('SENDGRID_API_KEY environment variable not set. Email sending will be disabled.');
}

export async function sendEmail(input: Email): Promise<{ success: boolean; error?: string }> {
  // IMPORTANT: Since you have a custom domain, you must replace the placeholder below.
  // Use the email address you verified in your SendGrid account (e.g., 'contact@yourcustomdomain.com').
  const fromAddress = 'noreply@yourcustomdomain.com'; 
  console.log(`Attempting to send email from verified sender: ${fromAddress}`);
  
  return sendEmailFlow({ ...input, from: fromAddress });
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: emailSchema.extend({ from: z.string() }),
    outputSchema: z.object({ success: z.boolean(), error: z.string().optional() }),
  },
  async (email) => {
    if (!process.env.SENDGRID_API_KEY || process.env.SENDGRID_API_KEY === "YOUR_API_KEY_HERE") {
      const errorMsg = 'SendGrid API Key is not configured. Please add it to your .env file.';
      console.error(errorMsg);
      return { success: false, error: errorMsg };
    }
    try {
      await sgMail.send(email);
      return { success: true };
    } catch (error: any) {
      console.error('Error sending email:', error.response?.body || error.message);
      return { success: false, error: error.response?.body?.errors[0]?.message || 'Failed to send email. Ensure your `from` address is verified in SendGrid.' };
    }
  }
);
