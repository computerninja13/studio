'use server';

import { getAdminDb } from '@/lib/firebase-admin';
import { revalidatePath } from 'next/cache';

type OfflineResidentPayload = {
    name: string;
    address: string;
    email?: string | null;
    phone?: string | null;
};

// This is a Server Action that uses the Firebase Admin SDK to add an offline resident.
// It bypasses client-side security rules by running in a trusted server environment.
export async function addOfflineResident(resident: OfflineResidentPayload) {
    if (!resident.name || !resident.address) {
        return { success: false, error: 'Name and address are required.' };
    }

    try {
        const db = getAdminDb();
        await db.collection('offline_residents').add({
            name: resident.name,
            address: resident.address,
            email: resident.email || null,
            phone: resident.phone || null,
        });

        // Revalidate the directory path to ensure the new resident appears immediately.
        revalidatePath('/directory');
        return { success: true };

    } catch (error: any) {
        console.error('Error in addOfflineResident Server Action:', error);
        return { success: false, error: error.message || 'An unknown server error occurred.' };
    }
}

// This Server Action uses the Firebase Admin SDK to delete an offline resident.
export async function deleteOfflineResident(id: string) {
    if (!id) {
        return { success: false, error: 'Document ID is required.' };
    }

    try {
        const db = getAdminDb();
        await db.collection('offline_residents').doc(id).delete();
        revalidatePath('/directory');
        return { success: true };
    } catch (error: any) {
        console.error('Error in deleteOfflineResident Server Action:', error);
        return { success: false, error: error.message || 'An unknown server error occurred.' };
    }
}

// NOTE: The actions for sending emails are kept here as they also need to run on the server.
import { sendEmail as sendEmailFlow } from '@/ai/flows/send-email-flow';
import type { PendingAlert, Newsletter, Event } from '@/context/residents-context';
import { format } from 'date-fns';

export async function sendWelcomeEmail(to: string, name: string) {
  const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
  const portalUrl = baseUrl;

  return await sendEmailFlow({
    to,
    subject: 'Welcome to the Silver Lake Portal!',
    text: `Hi ${name},\n\nWelcome! Your account has been approved and you can now access the Silver Lake Portal at ${portalUrl}\n\nBest,\nThe Silver Lake Association`,
    html: `<p>Hi ${name},</p><p>Welcome! Your account has been approved and you can now access the <a href="${portalUrl}">Silver Lake Portal</a>.</p><p>Best,<br/>The Silver Lake Association</p>`,
  });
}

export async function sendNewsletterNotification(bcc: string[], newsletter: Newsletter) {
    const subject = `New Newsletter Published: ${newsletter.name}`;
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
    const newsletterUrl = `${baseUrl}/?redirect=/newsletters`;
    const text = `A new neighborhood newsletter, "${newsletter.name}", has been published.\n\nYou can find it on the newsletters page: ${newsletterUrl}\n\nTo unsubscribe from these notifications, please update your settings in the Silver Lake Portal.`;
    const html = `<p>A new neighborhood newsletter, "<strong>${newsletter.name}</strong>", has been published.</p><p>You can view all newsletters by clicking the link below:</p><p><a href="${newsletterUrl}">View Newsletters</a></p><hr/><p><small>To unsubscribe from these notifications, please update your settings in the Silver Lake Portal.</small></p>`;

    // We send to a dummy 'to' address because Resend requires it,
    // the actual recipients are all in the BCC list.
    const dummyToEmail = process.env.RESEND_FROM_EMAIL;
    if (!dummyToEmail || dummyToEmail === 'noreply@yourcustomdomain.com') {
        const errorMsg = "RESEND_FROM_EMAIL is not set correctly. Cannot send newsletter notification.";
        console.error(errorMsg);
        return { success: false, error: errorMsg };
    }

    return await sendEmailFlow({
        to: dummyToEmail, 
        bcc,
        subject,
        text,
        html,
    });
}

export async function sendAlertNotification(bcc: string[], alert: PendingAlert) {
    const subject = `Neighborhood Alert: ${alert.category}`;
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
    const alertUrl = `${baseUrl}/?redirect=/alerts`; 
    const text = `A new neighborhood alert has been published:\n\nCategory: ${alert.category}\nTitle: ${alert.title}\nDescription: ${alert.description}\n\nView all alerts here: ${alertUrl}\n\nTo unsubscribe from these notifications, please update your settings in the Silver Lake Portal.`;
    const html = `
        <h2>New Neighborhood Alert</h2>
        <p><strong>Category:</strong> ${alert.category}</p>
        <p><strong>Title:</strong> ${alert.title}</p>
        <p><strong>Description:</strong> ${alert.description}</p>
        <p>View all current alerts on the <a href="${alertUrl}">Silver Lake Portal</a>.</p>
        <hr/>
        <p><small>To unsubscribe from these notifications, please update your settings in the Silver Lake Portal.</small></p>
    `;

    const dummyToEmail = process.env.RESEND_FROM_EMAIL;
    if (!dummyToEmail || dummyToEmail === 'noreply@yourcustomdomain.com') {
        const errorMsg = "RESEND_FROM_EMAIL is not set correctly. Cannot send alert notification.";
        console.error(errorMsg);
        return { success: false, error: errorMsg };
    }

    return await sendEmailFlow({
        to: dummyToEmail,
        bcc,
        subject,
        text,
        html,
    });
}

export async function sendEventNotification(bcc: string[], event: Event) {
    const subject = `New Event: ${event.title}`;
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
    const eventUrl = `${baseUrl}/?redirect=/events/${event.id}`;
    const formattedDate = format(new Date(event.date.replace(/-/g, '/')), 'MM-dd-yyyy');
    const text = `A new neighborhood event has been announced: "${event.title}"!\n\nWhen: ${formattedDate} at ${event.time}\nWhere: ${event.location}\n\nFind out more and see details here: ${eventUrl}\n\nTo unsubscribe from these notifications, please update your settings in the Silver Lake Portal.`;
    const html = `
        <h2>New Neighborhood Event: ${event.title}</h2>
        <p>A new event has been added to the calendar!</p>
        <ul>
            <li><strong>What:</strong> ${event.title}</li>
            <li><strong>When:</strong> ${formattedDate} at ${event.time}</li>
            <li><strong>Where:</strong> ${event.location}</li>
        </ul>
        <p>You can find more details and add it to your calendar by clicking the link below:</p>
        <p><a href="${eventUrl}">View Event Details</a></p>
        <hr/>
        <p><small>To unsubscribe from these notifications, please update your settings in the Silver Lake Portal.</small></p>
    `;

    const dummyToEmail = process.env.RESEND_FROM_EMAIL;
    if (!dummyToEmail || dummyToEmail === 'noreply@yourcustomdomain.com') {
        const errorMsg = "RESEND_FROM_EMAIL is not set correctly. Cannot send event notification.";
        console.error(errorMsg);
        return { success: false, error: errorMsg };
    }

    return await sendEmailFlow({
        to: dummyToEmail,
        bcc,
        subject,
        text,
        html,
    });
}
