import * as admin from "firebase-admin";
import * as functions from "firebase-functions";
import * as nodemailer from "nodemailer";

admin.initializeApp();

// Configure the email transport using the default SMTP transport and a GMail account.
// For other providers, you may need to change the service and port.
const gmailEmail = functions.config().gmail.email;
const gmailPassword = functions.config().gmail.password;

// Create a Nodemailer transporter object.
const mailTransport = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: gmailEmail,
    pass: gmailPassword,
  },
});

// Function to fetch all admin users' emails.
const getAdminEmails = async (): Promise<string[]> => {
    const db = admin.firestore();
    const adminsSnapshot = await db.collection("users").where("role", "==", "admin").get();
    if (adminsSnapshot.empty) {
        console.log("No admin users found.");
        return [];
    }
    return adminsSnapshot.docs.map((doc) => doc.data().email);
};

// Sends an email notification to all admins when a new user requests to join.
export const onNewUserRequest = functions.firestore
    .document("users/{userId}")
    .onCreate(async (snap) => {
        const newUser = snap.data();

        if (newUser.approved) {
            return null;
        }

        const adminEmails = await getAdminEmails();
        if (adminEmails.length === 0) return null;

        const mailOptions = {
            from: `"Silver Lake Portal" <${gmailEmail}>`,
            to: adminEmails.join(","),
            subject: "New Resident Request Pending Approval",
            html: `<h1>New Resident Request</h1><p>A new resident has requested to join the portal and is awaiting approval.</p><ul><li><strong>Name:</strong> ${newUser.name}</li><li><strong>Email:</strong> ${newUser.email}</li><li><strong>Address:</strong> ${newUser.address}</li></ul><p>Please visit the <a href="https://studio-2619566836-c0e28.web.app/admin">Admin Panel</a> to approve or deny their request.</p>`,
        };

        try {
            await mailTransport.sendMail(mailOptions);
            console.log("New user approval email sent to admins.");
        } catch (error) {
            console.error("Error sending new user email:", error);
        }
        return null;
    });

// Sends an email notification to all admins when a new alert is submitted.
export const onNewAlertSubmitted = functions.firestore
    .document("alerts/{alertId}")
    .onCreate(async (snap) => {
        const newAlert = snap.data();

        if (newAlert.approved) {
            return null;
        }

        const adminEmails = await getAdminEmails();
        if (adminEmails.length === 0) return null;

        const mailOptions = {
            from: `"Silver Lake Portal" <${gmailEmail}>`,
            to: adminEmails.join(","),
            subject: "New Neighborhood Alert Pending Approval",
            html: `<h1>New Alert Submitted</h1><p>A new alert has been submitted by a resident and is awaiting approval.</p><ul><li><strong>Author:</strong> ${newAlert.author}</li><li><strong>Category:</strong> ${newAlert.category}</li><li><strong>Title:</strong> ${newAlert.title}</li></ul><p>Please visit the <a href="https://studio-2619566836-c0e28.web.app/admin">Admin Panel</a> to approve or deny the alert.</p>`,
        };

        try {
            await mailTransport.sendMail(mailOptions);
            console.log("New alert approval email sent to admins.");
        } catch (error) {
            console.error("Error sending new alert email:", error);
        }
        return null;
    });

// Sends a welcome email to a user when their account is approved.
export const onUserApproved = functions.firestore
    .document("users/{userId}")
    .onUpdate(async (change) => {
        const before = change.before.data();
        const after = change.after.data();

        if (before.approved === false && after.approved === true) {
            const mailOptions = {
                from: `"Silver Lake Portal" <${gmailEmail}>`,
                to: after.email,
                subject: "Your Account Has Been Approved!",
                html: `<h1>Welcome to the Silver Lake Portal!</h1><p>Hello ${after.name},</p><p>Your account has been approved by an administrator. You can now log in and access all the features of the resident portal.</p><p><a href="https://studio-2619566836-c0e28.web.app/">Click here to log in</a></p>`,
            };

            try {
                await mailTransport.sendMail(mailOptions);
                console.log(`Approval email sent to ${after.email}.`);
            } catch (error) {
                console.error("Error sending approval email:", error);
            }
        }
        return null;
    });

const getSubscribedUserEmails = async (topic: "newsletters" | "events" | "alerts") => {
    const db = admin.firestore();
    const usersSnapshot = await db.collection("users")
        .where("approved", "==", true)
        .where(`subscriptions.${topic}`, "==", true)
        .get();
    
    if (usersSnapshot.empty) return [];
    return usersSnapshot.docs.map((doc) => doc.data().email);
};

export const onNotificationQueued = functions.firestore
    .document("notifications/{notificationId}")
    .onCreate(async (snap) => {
        const notification = snap.data();
        const { type, id } = notification;

        let subject = "";
        let html = "";
        let emails: string[] = [];

        if (type === "newsletter") {
            const newsletterDoc = await admin.firestore().collection("newsletters").doc(id).get();
            if (!newsletterDoc.exists) return null;
            const newsletter = newsletterDoc.data();
            if (!newsletter) return null;
            
            subject = `New Newsletter Published: ${newsletter.name}`;
            html = `<h1>New Newsletter: ${newsletter.name}</h1><p>A new newsletter has been published. <a href="https://studio-2619566836-c0e28.web.app/newsletters/${id}">Click here to view it.</a></p>`;
            emails = await getSubscribedUserEmails("newsletters");
        } else if (type === "event") {
            const eventDoc = await admin.firestore().collection("events").doc(id).get();
            if (!eventDoc.exists) return null;
            const event = eventDoc.data();
            if (!event) return null;

            subject = `New Event: ${event.title}`;
            html = `<h1>New Event: ${event.title}</h1><p>${event.description}</p><p><strong>When:</strong> ${event.date} at ${event.time}</p><p><strong>Where:</strong> ${event.location}</p><p><a href="https://studio-2619566836-c0e28.web.app/events/${id}">View event details here.</a></p>`;
            emails = await getSubscribedUserEmails("events");
        }

        if (emails.length === 0) {
            console.log(`No subscribers for notification type ${type}.`);
            return null;
        }

        const mailOptions = {
            from: `"Silver Lake Portal" <${gmailEmail}>`,
            to: emails.join(","),
            subject,
            html,
        };

        try {
            await mailTransport.sendMail(mailOptions);
            console.log(`Notification email for ${type} ID ${id} sent to ${emails.length} subscribers.`);
        } catch (error) {
            console.error("Error sending notification email:", error);
        }
        
        // Delete the notification document to prevent re-sending on function retry.
        return snap.ref.delete();
    });
