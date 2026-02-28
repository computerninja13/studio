'use server';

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
  try {
    const { to, bcc, subject, text, html } = emailSchema.parse(input);

    const fromAddress = process.env.RESEND_FROM_EMAIL;
    
    if (!fromAddress || fromAddress === 'noreply@yourcustomdomain.com') {
      const errorMsg = 'The RESEND_FROM_EMAIL environment variable is not set correctly. Please add your verified Resend "from" email address to your .env file.';
      console.error(errorMsg);
      return { success: false, error: errorMsg };
    }
    
    if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === "YOUR_API_KEY_HERE") {
      const errorMsg = 'Resend API Key is not configured. Please add your RESEND_API_KEY to your .env file.';
      console.error(errorMsg);
      return { success: false, error: errorMsg };
    }

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to,
      bcc,
      subject,
      html,
      text,
    });

    if (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return { success: false, error: `Invalid email input: ${error.errors.map(e => e.message).join(', ')}` };
    }
    console.error('Error sending email:', error.message);
    return { success: false, error: 'Failed to send email. Ensure your `from` address uses a verified domain in Resend.' };
  }
}
