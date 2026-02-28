'use server';

import { sendEmail } from '@/ai/flows/send-email-flow';
import type { Alert, Event, Newsletter } from '@/context/residents-context';


export async function sendWelcomeEmail(email: string, name: string) {
  // The base URL should be configured in your environment variables.
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  return await sendEmail({
    to: email,
    subject: 'Welcome to the Silver Lake Portal!',
    html: `<h1>Welcome, ${name}!</h1><p>Your registration for the Silver Lake neighborhood portal has been approved. You can now log in to access the resident directory, view neighborhood alerts, and more.</p><p>Log in here: <a href="${baseUrl}">${baseUrl}</a></p>`,
    text: `Welcome, ${name}!\n\nYour registration for the Silver Lake neighborhood portal has been approved. You can now log in to access the resident directory, view neighborhood alerts, and more.\n\nLog in here: ${baseUrl}`,
  });
}

export async function sendAlertNotification(recipients: string[], alert: Alert) {
    if (recipients.length === 0) return { success: true, error: "No recipients to send to." };
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    return await sendEmail({
        to: recipients[0], 
        bcc: recipients.slice(1),
        subject: `Neighborhood Alert: ${alert.title}`,
        html: `<h1>${alert.title}</h1>
               <p><strong>Category:</strong> ${alert.category}</p>
               <p>${alert.description}</p>
               <p><a href="${baseUrl}/alerts">View the alert on the portal.</a></p>`,
        text: `${alert.title}\n\nCategory: ${alert.category}\n\n${alert.description}\n\nView the alert on the portal: ${baseUrl}/alerts`,
    });
}

export async function sendNewsletterNotification(recipients: string[], newsletter: Newsletter) {
    if (recipients.length === 0) return { success: true, error: "No recipients to send to." };
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    return await sendEmail({
        to: recipients[0],
        bcc: recipients.slice(1),
        subject: `New Newsletter Published: ${newsletter.name}`,
        html: `<h1>A new neighborhood newsletter is available!</h1>
               <p>The "${newsletter.name}" newsletter has been published. You can view it on the portal.</p>
               <p><a href="${baseUrl}/newsletters/${newsletter.id}">View the newsletter here.</a></p>`,
        text: `A new neighborhood newsletter is available!\n\nThe "${newsletter.name}" newsletter has been published. You can view it on the portal.\n\nView it here: ${baseUrl}/newsletters/${newsletter.id}`,
    });
}

export async function sendEventNotification(recipients: string[], event: Event) {
    if (recipients.length === 0) return { success: true, error: "No recipients to send to." };
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    return await sendEmail({
        to: recipients[0],
        bcc: recipients.slice(1),
        subject: `New Event: ${event.title}`,
        html: `<h1>A new neighborhood event has been scheduled!</h1>
               <h2>${event.title}</h2>
               <p>${event.description}</p>
               <p><strong>When:</strong> ${event.date} at ${event.time}</p>
               <p><strong>Where:</strong> ${event.location}</p>
               <p><a href="${baseUrl}/events/${event.id}">View event details here.</a></p>`,
        text: `A new neighborhood event has been scheduled!\n\n${event.title}\n\n${event.description}\n\nWhen: ${event.date} at ${event.time}\nWhere: ${event.location}\n\nView event details here: ${baseUrl}/events/${event.id}`,
    });
}
