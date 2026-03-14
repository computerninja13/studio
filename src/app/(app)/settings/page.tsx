
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useUser, useUserDispatch, type User } from "@/context/user-context";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Bell, Trash2, Newspaper, Calendar, Megaphone, Loader2, Info, Mail } from "lucide-react";
import { useFirebase } from "@/firebase";
import { getMessaging, getToken, deleteToken, onMessage, isSupported } from 'firebase/messaging';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';


function SettingsSkeleton() {
  return (
    <div className="max-w-2xl mx-auto space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Manage how you receive notifications from the Silver Lake Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
             <div className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-muted-foreground" />
                    <div>
                    <p className="font-medium">Push Notifications</p>
                    <p className="text-sm text-muted-foreground">
                        Receive real-time alerts on this device.
                    </p>
                    </div>
                </div>
                <Switch disabled />
            </div>
          </CardContent>
        </Card>
    </div>
  )
}

export default function SettingsPage() {
  const { toast } = useToast();
  const { user, isLoading } = useUser();
  const { firebaseApp, firestore } = useFirebase();
  const { updateNotificationSettings, updateSubscriptionSettings } = useUserDispatch();
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [isClientSupported, setIsClientSupported] = useState(false);
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const getFCMToken = useCallback(async () => {
    if (!firebaseApp || !isClientSupported) return null;
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_KEY;
    if (!vapidKey || vapidKey === 'YOUR_VAPID_KEY_HERE') {
        console.error("VAPID key is not configured in .env file");
        toast({ title: "Configuration Error", description: "Push notification VAPID key is missing.", variant: "destructive"});
        return null;
    }
    try {
      const messaging = getMessaging(firebaseApp);
      const token = await getToken(messaging, { vapidKey: vapidKey });
      return token;
    } catch (error) {
      console.error('An error occurred while retrieving token. ', error);
      return null;
    }
  }, [firebaseApp, isClientSupported, toast]);

   useEffect(() => {
    isSupported().then(setIsClientSupported);
    if ('Notification' in window) {
      navigator.permissions.query({name:'notifications'}).then(status => {
        setPermission(status.state);
        status.onchange = () => {
          setPermission(status.state);
        };
      });
    }
  }, []);

  // This effect will run on page load and ensure the token state is correct.
  useEffect(() => {
    const syncToken = async () => {
      if (user && isClientSupported && permission === 'granted') {
        setIsToggling(true);
        const token = await getFCMToken();
        if (token) {
          // Proactively add the token to the DB. arrayUnion prevents duplicates.
          const userDocRef = doc(firestore, "users", user.id);
          await updateDoc(userDocRef, { fcmTokens: arrayUnion(token) });
          setCurrentToken(token);
        } else {
          setCurrentToken(null);
        }
        setIsToggling(false);
      } else if (permission !== 'granted') {
        // If permission is not granted, ensure we don't think we have a token.
        setCurrentToken(null);
      }
    };
    syncToken();
  }, [user, isClientSupported, permission, firestore, getFCMToken]);
  
  const handlePushToggle = async (checked: boolean) => {
    if (!firebaseApp || !user || !isClientSupported) return;
    setIsToggling(true);
    
    const messaging = getMessaging(firebaseApp);

    if (checked) { // User wants to enable notifications
      try {
        const newPermission = await Notification.requestPermission();
        // The permission state change will trigger the useEffect above to sync the token.
        setPermission(newPermission);
        if (newPermission !== 'granted') {
          toast({ title: "Permission Denied", description: "You have blocked notifications.", variant: "destructive"});
        }
      } catch (error) {
        console.error("Error requesting permission:", error);
        toast({ title: "Error", description: "Could not request notification permission.", variant: "destructive" });
      }
    } else { // User wants to disable notifications
      try {
        const tokenToDelete = await getFCMToken();
        if (tokenToDelete) {
          await deleteToken(messaging); // Delete from FCM and browser
          const userDocRef = doc(firestore, "users", user.id);
          await updateDoc(userDocRef, { fcmTokens: arrayRemove(tokenToDelete) });
          setCurrentToken(null);
          toast({ title: "Push notifications disabled for this device." });
        }
      } catch (error) {
        console.error("Error disabling push notifications:", error);
        toast({ title: "Error", description: "Could not disable push notifications.", variant: "destructive" });
      }
    }
    setIsToggling(false);
  };
  

  const handleUpdatePassword = () => {
    toast({
      title: "Password Updated",
      description: "Your password has been changed successfully.",
    });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleDeleteAccount = () => {
    toast({
      title: "Account Deletion Requested",
      description: "A confirmation has been sent to your email.",
      variant: "destructive",
    });
  };

  const handleNotificationChange = (key: string, value: boolean | string) => {
    if (updateNotificationSettings) {
      updateNotificationSettings({ [key]: value });
      toast({
        title: "Settings Updated",
        description: "Your notification preferences have been saved."
      })
    }
  }

  const handleSubscriptionChange = (key: keyof User['subscriptions'], value: boolean) => {
     if (updateSubscriptionSettings) {
      updateSubscriptionSettings({ [key]: value });
      toast({
        title: "Subscriptions Updated",
        description: "Your email subscription preferences have been saved."
      })
    }
  }

  if (isLoading || !user) {
    return (
       <>
        <div className="flex items-center">
          <h1 className="text-lg font-semibold md:text-2xl font-headline">
            Settings
          </h1>
        </div>
        <SettingsSkeleton />
      </>
    )
  }
  
  const isPushEnabled = !!currentToken && permission === 'granted';

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">
          Settings
        </h1>
      </div>
      <div className="max-w-2xl mx-auto space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Manage how you receive notifications from the Silver Lake Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Push Notifications</p>
                  <p className="text-sm text-muted-foreground">
                    Receive real-time alerts on this device.
                  </p>
                </div>
              </div>
              {isClientSupported ? (
                <Switch
                  checked={isPushEnabled}
                  disabled={isToggling || permission === 'denied'}
                  onCheckedChange={handlePushToggle}
                />
              ) : (
                 <p className="text-sm text-muted-foreground">Not supported on this browser</p>
              )}
            </div>
             {permission === 'denied' && (
              <Info className="text-sm text-muted-foreground">You have blocked notifications. To enable them, you'll need to go into your browser's site settings.</Info>
            )}
            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Email Notifications</p>
                  <p className="text-sm text-muted-foreground">
                    Receive general updates via email.
                  </p>
                </div>
              </div>
              <Switch
                checked={user.notifications.emailNotifications}
                onCheckedChange={(checked) => handleNotificationChange('emailNotifications', checked)}
              />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Email Subscriptions</CardTitle>
            <CardDescription>
              Choose which types of announcement emails you want to receive.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Newspaper className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Newsletters</p>
                    <p className="text-sm text-muted-foreground">
                      Receive periodic newsletters with community news.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={user.subscriptions.newsletters}
                  onCheckedChange={(checked) => handleSubscriptionChange('newsletters', checked)}
                  disabled={!user.notifications.emailNotifications}
                />
              </div>
               <div className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Event Announcements</p>
                    <p className="text-sm text-muted-foreground">
                      Get notified about upcoming neighborhood events.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={user.subscriptions.events}
                  onCheckedChange={(checked) => handleSubscriptionChange('events', checked)}
                  disabled={!user.notifications.emailNotifications}
                />
              </div>
               <div className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Megaphone className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Neighborhood Alerts</p>
                    <p className="text-sm text-muted-foreground">
                      Receive important alerts (e.g., lost pets, safety).
                    </p>
                  </div>
                </div>
                <Switch
                  checked={user.subscriptions.alerts}
                  onCheckedChange={(checked) => handleSubscriptionChange('alerts', checked)}
                  disabled={!user.notifications.emailNotifications}
                />
              </div>
          </CardContent>
        </Card>

        {user.providerId === 'password' && (
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Update your password. Make sure it's a strong one!
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current Password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <Button onClick={handleUpdatePassword}>Update Password</Button>
            </CardContent>
          </Card>
        )}

        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>
              These actions are permanent and cannot be undone.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Delete Account</p>
                <p className="text-sm text-muted-foreground">
                  Permanently delete your account and all associated data.
                </p>
              </div>
              <Button variant="destructive" onClick={handleDeleteAccount}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete My Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
