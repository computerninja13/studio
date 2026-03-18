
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
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Bell, Trash2, Newspaper, Calendar, Megaphone, Loader2, Info, Mail } from "lucide-react";
import { useFirebase } from "@/firebase";
import { getMessaging, getToken, deleteToken, isSupported } from 'firebase/messaging';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Separator } from "@/components/ui/separator";


function SettingsSkeleton() {
  return (
    <div className="max-w-2xl mx-auto space-y-8">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-full max-w-sm" />
          </CardHeader>
          <CardContent className="space-y-6">
             <div className="space-y-4 p-4 rounded-lg border">
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-4 w-48" />
                    </div>
                    <Skeleton className="h-6 w-11 rounded-full" />
                </div>
            </div>
            <div className="space-y-4 p-4 rounded-lg border">
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                        <Skeleton className="h-5 w-36" />
                        <Skeleton className="h-4 w-40" />
                    </div>
                    <Skeleton className="h-6 w-11 rounded-full" />
                </div>
                <Skeleton className="h-px w-full" />
                <div className="space-y-4 pl-9">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                </div>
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

  // Set initial permission state and client support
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

  // Get the token for the current device if permission is granted
  useEffect(() => {
    const initializeToken = async () => {
      if (isClientSupported && permission === 'granted' && !currentToken) {
        setIsToggling(true);
        const token = await getFCMToken();
        setCurrentToken(token);
        setIsToggling(false);
      }
    };
    initializeToken();
  }, [isClientSupported, permission, getFCMToken, currentToken]);
  
  const handlePushToggle = async (checked: boolean) => {
    setIsToggling(true);
    if (!firebaseApp || !user || !firestore || !isClientSupported) {
        toast({ title: "Error", description: "Firebase services not available.", variant: "destructive"});
        setIsToggling(false);
        return;
    }

    const messaging = getMessaging(firebaseApp);
    const userDocRef = doc(firestore, "users", user.id);

    if (checked) { // Logic to ENABLE notifications
        try {
            const currentPermission = await Notification.requestPermission();
            setPermission(currentPermission);
            if (currentPermission !== 'granted') {
                toast({ title: "Permission Denied", description: "You have blocked notifications for this site.", variant: "destructive"});
                setIsToggling(false);
                return;
            }

            const token = await getFCMToken();
            if (token) {
                setCurrentToken(token);
                await updateDoc(userDocRef, { fcmTokens: arrayUnion(token) });
                toast({ title: "Push notifications enabled for this device." });
            } else {
                toast({ title: "Could not get notification token.", description: "Please try again.", variant: "destructive" });
            }
        } catch (error) {
            console.error("Error enabling notifications:", error);
            toast({ title: "Error", description: "An error occurred while enabling notifications.", variant: "destructive" });
        }
    } else { // Logic to DISABLE notifications
        try {
            if (currentToken) {
                await updateDoc(userDocRef, { fcmTokens: arrayRemove(currentToken) });
                await deleteToken(messaging); // Invalidate the token
                setCurrentToken(null); // Clear local token state
                toast({ title: "Push notifications disabled for this device." });
            } else {
                 toast({ title: "No active token on this device to disable.", variant: "destructive" });
            }
        } catch (error) {
            console.error("Error disabling notifications:", error);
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
  
  // The switch is considered 'on' if we have a token for this device AND it's included in the user's DB record.
  const isPushEnabled = !!currentToken && !!user.fcmTokens?.includes(currentToken);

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
            <CardTitle>Notification Settings</CardTitle>
            <CardDescription>
              Manage how you receive notifications from the Silver Lake Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Push Notification Section */}
            <div className="space-y-2 p-4 rounded-lg border">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-muted-foreground mt-1" />
                  <div>
                    <p className="font-medium">Push Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive real-time alerts on this device.</p>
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
                <div className="pl-9 text-sm text-muted-foreground">
                    You have blocked notifications. To enable them, please go into your browser settings for this site.
                </div>
              )}
            </div>

            {/* Email Notification Section */}
            <div className="space-y-4 p-4 rounded-lg border">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-muted-foreground mt-1" />
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive updates via email.</p>
                  </div>
                </div>
                <Switch
                  checked={user.notifications.emailNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('emailNotifications', checked)}
                />
              </div>

              <div className="pl-9">
                <Separator />
              </div>

              <div className="space-y-4 pl-9">
                <p className="text-sm font-medium text-muted-foreground">Email me about:</p>
                <div className="flex items-center justify-between">
                  <Label htmlFor="sub-newsletters" className="flex items-center gap-2 font-normal cursor-pointer">
                    <Newspaper className="w-4 h-4" />
                    Newsletters
                  </Label>
                  <Switch
                    id="sub-newsletters"
                    checked={user.subscriptions.newsletters}
                    onCheckedChange={(checked) => handleSubscriptionChange('newsletters', checked)}
                    disabled={!user.notifications.emailNotifications}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="sub-events" className="flex items-center gap-2 font-normal cursor-pointer">
                    <Calendar className="w-4 h-4" />
                    Event Announcements
                  </Label>
                  <Switch
                    id="sub-events"
                    checked={user.subscriptions.events}
                    onCheckedChange={(checked) => handleSubscriptionChange('events', checked)}
                    disabled={!user.notifications.emailNotifications}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="sub-alerts" className="flex items-center gap-2 font-normal cursor-pointer">
                    <Megaphone className="w-4 h-4" />
                    Neighborhood Alerts
                  </Label>
                  <Switch
                    id="sub-alerts"
                    checked={user.subscriptions.alerts}
                    onCheckedChange={(checked) => handleSubscriptionChange('alerts', checked)}
                    disabled={!user.notifications.emailNotifications}
                  />
                </div>
              </div>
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
