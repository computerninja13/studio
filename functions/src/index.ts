
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

admin.initializeApp();

// It is recommended to set these via `firebase functions:config:set`
// See: https://firebase.google.com/docs/functions/config-env
const gmailEmail = functions.config().gmail?.email;
const gmailPassword = functions.config().gmail?.password;

// We will use a temporary 'unconfigured' state if the email/password are not set.
// This allows the function to deploy without error, and we can log a clear message.
const isConfigured = gmailEmail && gmailPassword;

const mailTransport = isConfigured ? nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: gmailEmail,
        pass: gmailPassword,
    },
}) : null;

async function getAdminEmails(): Promise<string[]> {
    const db = admin.firestore();
    const adminsSnapshot = await db.collection("users").where("role", "==", "admin").get();
    if (adminsSnapshot.empty) {
        console.log("No admins found to notify.");
        return [];
    }
    return adminsSnapshot.docs.map((doc) => doc.data().email).filter(Boolean);
}

async function sendEmailToAdmins(subject: string, text: string, html: string) {
    if (!isConfigured || !mailTransport) {
        console.error("Email notifications are not configured. Please run `firebase functions:config:set gmail.email` and `gmail.password`.");
        return;
    }

    const adminEmails = await getAdminEmails();
    if (adminEmails.length === 0) {
        return;
    }

    const mailOptions = {
        from: `"Silver Lake Portal" <${gmailEmail}>`,
        to: adminEmails.join(","),
        subject: subject,
        text: text,
        html: html,
    };

    try {
        await mailTransport.sendMail(mailOptions);
        console.log(`Notification email sent to: ${adminEmails.join(", ")}`);
    } catch (error) {
        console.error("There was an error while sending the email:", error);
    }
}

export const onNewUserRequest = functions.firestore
    .document("users/{userId}")
    .onCreate(async (snap, context) => {
        const newUser = snap.data();

        // If user is already approved (e.g. seeded), do nothing.
        if (newUser.approved) {
            return null;
        }

        const subject = "New Resident Request on Silver Lake Portal";
        const text = `A new resident, ${newUser.name} (${newUser.email}) at ${newUser.address}, has requested access to the portal. Please log in to the admin panel to approve or deny their request.`;
        const html = `<p>A new resident, <strong>${newUser.name}</strong> (${newUser.email}) at <strong>${newUser.address}</strong>, has requested access to the portal.</p><p>Please log in to the admin panel to approve or deny their request.</p>`;
        
        await sendEmailToAdmins(subject, text, html);
        return null;
    });

export const onNewAlert = functions.firestore
    .document("alerts/{alertId}")
    .onCreate(async (snap, context) => {
        const newAlert = snap.data();

        if (newAlert.approved) {
            return null;
        }
        
        const subject = "New Alert Pending Approval on Silver Lake Portal";
        const text = `A new alert, "${newAlert.title}", has been submitted by ${newAlert.author} and is waiting for approval. Please log in to the admin panel to review it.`;
        const html = `<p>A new alert, "<strong>${newAlert.title}</strong>", has been submitted by <strong>${newAlert.author}</strong> and is waiting for approval.</p><p>Please log in to the admin panel to review it.</p>`;

        await sendEmailToAdmins(subject, text, html);
        return null;
    });
