'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { Resend } from 'resend';

const emailSchema = z.object({
  to: z.string().email(),
  bcc: z.array(z.string().email()).optional(),
  subject: z.string(),
  text: z.string(),
  html: z.string(),
});
export type Email = z.infer<typeof emailSchema>;

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail(input: Email): Promise<{ success: boolean; error?: string }> {
  // IMPORTANT: You must have a custom domain verified in Resend.
  // The 'from' address must be from that verified domain and set in your .env file.
  const fromAddress = process.env.RESEND_FROM_EMAIL;
  
  if (!fromAddress || fromAddress === 'noreply@yourcustomdomain.com') {
    const errorMsg = 'The RESEND_FROM_EMAIL environment variable is not set correctly. Please add your verified Resend "from" email address to your .env file.';
    console.error(errorMsg);
    return { success: false, error: errorMsg };
  }
  
  return sendEmailFlow({ ...input, from: fromAddress });
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: emailSchema.extend({ from: z.string() }),
    outputSchema: z.object({ success: z.boolean(), error: z.string().optional() }),
  },
  async (email) => {
    if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === "YOUR_API_KEY_HERE") {
      const errorMsg = 'Resend API Key is not configured. Please add your RESEND_API_KEY to your .env file.';
      console.error(errorMsg);
      return { success: false, error: errorMsg };
    }
    try {
      const { data, error } = await resend.emails.send({
        from: email.from,
        to: email.to,
        bcc: email.bcc,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });

      if (error) {
        console.error('Error sending email:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error sending email:', error.message);
      return { success: false, error: 'Failed to send email. Ensure your `from` address uses a verified domain in Resend.' };
    }
  }
);
