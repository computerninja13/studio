
'use server';

import { sendEmail } from '@/ai/flows/send-email-flow';

export async function sendWelcomeEmail(to: string, name: string) {
  return await sendEmail({
    to,
    subject: 'Welcome to the Neighborhood Hub!',
    text: `Hi ${name},\n\nWelcome! Your account has been approved and you can now access the Neighborhood Hub.\n\nBest,\nThe Silver Lake Association`,
    html: `<p>Hi ${name},</p><p>Welcome! Your account has been approved and you can now access the Neighborhood Hub.</p><p>Best,<br/>The Silver Lake Association</p>`,
  });
}
