import * as admin from "firebase-admin";
import * as functions from "firebase-functions";
import * as nodemailer from "nodemailer";

admin.initializeApp();

// Configure the email transport using the default SMTP transport and a GMail account.
// For other providers, use their respective SMTP settings.
// For example, if you're using SendGrid, you would use 'smtp.sendgrid.net'
const gmailEmail = functions.config().gmail.email;
const gmailPassword = functions.config().gmail.password;

const mailTransport = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: gmailEmail,
    pass: gmailPassword,
  },
});


const getAdminEmails = async (): Promise<string[]> => {
    const adminsSnapshot = await admin.firestore().collection('users').where('role', '==', 'admin').get();
    if (adminsSnapshot.empty) {
        console.log("No admin users found.");
        return [];
    }
    return adminsSnapshot.docs.map(doc => doc.data().email);
};

// Sends an email notification when a new user's approval status is set to false.
export const onNewUserRequest = functions.firestore
  .document("users/{userId}")
  .onCreate(async (snap) => {
    const newUser = snap.data();

    // If the user is already approved or doesn't need approval, do nothing.
    if (newUser.approved) {
      return null;
    }
    
    const adminEmails = await getAdminEmails();
    if(adminEmails.length === 0) return null;

    const mailOptions = {
      from: `"Silver Lake Portal" <${gmailEmail}>`,
      to: adminEmails.join(','),
      subject: "New Resident Requesting Approval",
      html: `
        <h1>New Resident Request</h1>
        <p>A new resident has signed up and is waiting for approval.</p>
        <ul>
          <li><strong>Name:</strong> ${newUser.name}</li>
          <li><strong>Email:</strong> ${newUser.email}</li>
          <li><strong>Address:</strong> ${newUser.address}</li>
        </ul>
        <p>Please go to the Admin Panel to approve or deny their request.</p>
      `,
    };

    try {
      await mailTransport.sendMail(mailOptions);
      console.log("New user approval email sent to admins.");
    } catch (error) {
      console.error("There was an error while sending the email:", error);
    }
    return null;
  });

// Sends an email notification when a new alert is submitted for approval.
export const onNewAlert = functions.firestore
  .document("alerts/{alertId}")
  .onCreate(async (snap) => {
    const newAlert = snap.data();

    // If the alert is already approved, do nothing.
    if (newAlert.approved) {
      return null;
    }

    const adminEmails = await getAdminEmails();
    if(adminEmails.length === 0) return null;


    const mailOptions = {
      from: `"Silver Lake Portal" <${gmailEmail}>`,
      to: adminEmails.join(','),
      subject: "New Alert Submitted for Approval",
      html: `
        <h1>New Neighborhood Alert</h1>
        <p>A new alert has been submitted by a resident and is waiting for approval.</p>
        <ul>
            <li><strong>Author:</strong> ${newAlert.author}</li>
            <li><strong>Title:</strong> ${newAlert.title}</li>
            <li><strong>Category:</strong> ${newAlert.category}</li>
            <li><strong>Description:</strong> ${newAlert.description}</li>
        </ul>
        <p>Please go to the Admin Panel to approve or deny this alert.</p>
      `,
    };

    try {
      await mailTransport.sendMail(mailOptions);
      console.log("New alert approval email sent to admins.");
    } catch (error) {
      console.error("There was an error while sending the email:", error);
    }

    return null;
  });
