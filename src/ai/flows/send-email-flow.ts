
'use server';
/**
 * @fileOverview A Genkit flow for sending transactional emails using SendGrid.
 *
 * This file defines a robust, server-side flow for sending emails. It is
 * designed to be called from other parts of the application (e.g., from a
 * Next.js Server Action when a user is approved) to handle email delivery.
 *
 * - sendEmail - A wrapper function that invokes the email sending flow.
 * - SendEmailInput - The Zod schema for the email input.
 * - SendEmailOutput - The Zod schema for the email output.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import sgMail from '@sendgrid/mail';

// Define the input schema for the email flow using Zod.
// This ensures that any call to the flow provides the necessary data.
const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The recipient\'s email address.'),
  subject: z.string().describe('The subject line of the email.'),
  html: z.string().describe('The HTML content of the email body.'),
});
export type SendEmailInput = z.infer<typeof SendEmailInputSchema>;

// Define the output schema. This confirms the result of the operation.
const SendEmailOutputSchema = z.object({
  success: z.boolean().describe('Whether the email was sent successfully.'),
  message: z.string().describe('A message indicating the result.'),
});
export type SendEmailOutput = z.infer<typeof SendEmailOutputSchema>;

/**
 * An exported async function that serves as a clean, callable interface
 * to the underlying Genkit flow.
 * @param input The email details (to, subject, html).
 * @returns A promise that resolves to the output of the flow.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailOutput> {
  return sendEmailFlow(input);
}

// Define the main Genkit flow for sending an email.
const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: SendEmailInputSchema,
    outputSchema: SendEmailOutputSchema,
  },
  async (input) => {
    // IMPORTANT: The SendGrid API key is required.
    // The user must add this to their environment variables.
    if (!process.env.SENDGRID_API_KEY) {
      console.error(
        'SENDGRID_API_KEY is not set. Email sending is disabled.'
      );
      // For local development, we can "succeed" without sending.
      // In production, you would want to throw an error.
      return {
        success: false,
        message: 'Email sending is not configured on the server.',
      };
    }

    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    const msg = {
      to: input.to,
      // IMPORTANT: You must configure a verified sender in SendGrid.
      from: 'noreply@example.com', // Replace with your verified sender
      subject: input.subject,
      html: input.html,
    };

    try {
      await sgMail.send(msg);
      return {
        success: true,
        message: `Email sent successfully to ${input.to}`,
      };
    } catch (error: any) {
      console.error('Error sending email with SendGrid:', error);
      // It's useful to log the detailed error from SendGrid if available
      if (error.response) {
        console.error(error.response.body);
      }
      return {
        success: false,
        message: `Failed to send email: ${error.message}`,
      };
    }
  }
);
