# Facebook Integration: Step-by-Step Setup Guide

This guide will walk you through the process of creating a Facebook "App" and getting the necessary credentials to allow the Silver Lake Portal to automatically post to your neighborhood's Facebook Page.

**You will need two pieces of information to give back to the portal:**
1.  **Your Facebook Page ID**
2.  **A Page Access Token**

Follow these steps carefully. You will need to be an administrator of your neighborhood's Facebook Page to complete them.

---

### Step 1: Register as a Facebook Developer

1.  Go to the Facebook for Developers website: [https://developers.facebook.com/](https://developers.facebook.com/)
2.  Click the **"Log In"** button in the top right. Log in with your personal Facebook account that has admin access to your neighborhood Page.
3.  If this is your first time here, you may be asked to **"Register"** as a developer. Follow the on-screen prompts to complete the registration. It's a quick process.

---

### Step 2: Create a New App

1.  Once you are logged in and registered, click on the **"My Apps"** button in the top right corner.
2.  Click the green **"Create App"** button.
3.  You will be asked to select an **"App Type"** or **"Use Case"**. Choose **"Business"**. This is the correct choice because it is designed for integrations that manage business assets like a Facebook Page. Click **"Next"**.
4.  On the next screen, provide some basic details:
    *   **App Display Name:** Give it a clear name, like "Silver Lake Portal Connector".
    *   **App Contact Email:** Your email address will be pre-filled.
    *   **Business Account (Optional):** If you have a Facebook Business Manager account, you can link it here. If not, you can leave this as "No Business Manager account selected".
5.  Click **"Create App"**. You may be asked to re-enter your Facebook password for security.

---

### Step 3: Add the "Facebook Graph API" Product

You will be taken to your new app's dashboard. Here, you need to add the specific tools for interacting with Facebook.

1.  On the app dashboard, scroll down until you see a list of products you can add.
2.  Find the **"Graph API Explorer"** and click the **"Set Up"** button on its card. *Alternatively, you can navigate via the left sidebar: "Tools" -> "Graph API Explorer".*

---

### Step 4: Get Your Page ID and a Page Access Token

The Graph API Explorer is a tool that lets you manually test API calls and, most importantly, generate the credentials we need.

1.  **Find Your Page ID:**
    *   Go to your neighborhood's Facebook Page in a separate browser tab.
    *   Click on the **"About"** section of your page.
    *   Scroll down to **"Page transparency"**.
    *   In the "Page transparency" section, you will see your **Page ID**. It's a long number. **Copy this ID and save it.** This is the first piece of information we need.

2.  **Generate a Page Access Token:**
    *   Go back to the **Graph API Explorer** tab.
    *   On the right side of the screen, you will see a section for "Access Token".
    *   Click the dropdown menu next to "User Token" and select **"Get Page Access Token"**.

    > **Troubleshooting: "Feature Unavailable" Error**
    > If you see an error at this stage that says "Feature Unavailable... we are updating additional details for this app," it is almost always because you need to add a Privacy Policy URL to your app's settings.
    > 1.  In the left-hand menu of your Facebook App dashboard, go to **"App Settings"** -> **"Basic"**.
    > 2.  Scroll down to find the **"Privacy Policy URL"** field.
    > 3.  In this field, enter the URL to your portal's privacy policy. For your site, this URL is: `https://studio-2619566836-c0e28.web.app/privacy-policy`
    > 4.  Save the changes at the bottom of the page.
    > 5.  Go back to the Graph API Explorer and try generating the Page Access Token again. The error should now be resolved.

    *   A dialog will appear. Find your neighborhood's Facebook Page in the list and select it.
    *   You will be asked to grant permissions. Make sure you grant the permission `pages_manage_posts`. This is essential for allowing the portal to create new posts.
    *   After you grant permission, the token in the "Access Token" field will change. It will now be a **Page Access Token**. **Copy this entire long string of letters and numbers and save it.** This is the second and most important piece of information.

---

### Step 5: Securely Store Your Credentials

You now have your **Page ID** and your **Page Access Token**. These are sensitive credentials and should be treated like passwords.

You will need to provide these to the portal developer (the AI) so they can be added to the secure `.env` file on the server. They will likely be stored as `FACEBOOK_PAGE_ID` and `FACEBOOK_PAGE_ACCESS_TOKEN`.

---

### Important Note: Long-Lived Tokens and App Review

*   **Short-Lived vs. Long-Lived Tokens:** The access token you just generated is a "short-lived" token, which means it will expire in about an hour. For the integration to work permanently, the code I write will need to exchange this short-lived token for a "long-lived" one that lasts for about 60 days. The function I build will handle this exchange automatically the first time it runs.

*   **Facebook App Review:** To get a permanent, non-expiring access token and ensure the integration runs smoothly, Facebook requires a simple "App Review". You will need to go to your App Dashboard, find the "App Review" section, and submit a request for the `pages_manage_posts` permission. You'll need to provide a short description of why you need this permission (e.g., "To automatically post new neighborhood alerts from our official community portal to our Facebook Page."). This is a standard process to prevent abuse of the platform.

Once you have completed these steps and provided the Page ID and Page Access Token, the coding part of the integration can begin.
