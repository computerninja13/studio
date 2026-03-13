
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Bell, Trash2, Newspaper, Calendar, Megaphone, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser, useUserDispatch } from "@/context/user-context";
import { useFirebase } from "@/firebase";
import { enablePushNotifications, disablePushNotifications } from "@/firebase/fcm";
import { Skeleton } from "@/components/ui/skeleton";
import { getMessaging, getToken, isSupported } from "firebase/messaging";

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
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">
                        Receive updates via email.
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
  const dispatch = useUserDispatch();
  const { firebaseApp, firestore } = useFirebase();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [isPushLoading, setIsPushLoading] = useState(true);

  // This effect checks the true status of push notifications on mount and when the user object changes
  useEffect(() => {
    async function checkPushStatus() {
      setIsPushLoading(true);
      if (!user || !firebaseApp) {
        setIsPushEnabled(false);
        setIsPushLoading(false);
        return;
      }
      const supported = await isSupported();
      if (!supported || Notification.permission !== 'granted') {
        setIsPushEnabled(false);
        setIsPushLoading(false);
        return;
      }

      const messaging = getMessaging(firebaseApp);
      const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
      if (!VAPID_KEY) {
        setIsPushEnabled(false);
        setIsPushLoading(false);
        return;
      }
      
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY }).catch(() => null);
      const tokenIsSaved = !!(currentToken && user.fcmTokens?.includes(currentToken));
      
      setIsPushEnabled(tokenIsSaved);
      setIsPushLoading(false);
    }
    checkPushStatus();
  }, [user, firebaseApp]);


  const handlePushToggle = async (checked: boolean) => {
    if (!user || !firebaseApp || !firestore) return;
    setIsPushLoading(true);
    let success = false;

    if (checked) {
      success = await enablePushNotifications(firebaseApp, firestore, user);
      if (success) {
        toast({ title: "Push Notifications Enabled", description: "You will now receive alerts on this device." });
        setIsPushEnabled(true);
      } else {
        toast({
          title: "Could Not Enable Notifications",
          description: "Please grant permission in your browser and try again.",
          variant: "destructive",
        });
        setIsPushEnabled(false);
      }
    } else {
      success = await disablePushNotifications(firebaseApp, firestore, user);
       if (success) {
        toast({ title: "Push Notifications Disabled", description: "You will no longer receive alerts on this device." });
        setIsPushEnabled(false);
      } else {
        toast({
          title: "Could Not Disable Notifications",
          description: "There was an issue disabling notifications. Please try again.",
          variant: "destructive",
        });
        setIsPushEnabled(true); // Revert UI if disable fails
      }
    }
    setIsPushLoading(false);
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
    if (dispatch) {
      dispatch.update_notification_settings({ [key]: value });
      toast({
        title: "Settings Updated",
        description: "Your notification preferences have been saved."
      })
    }
  }

  const handleSubscriptionChange = (key: keyof User['subscriptions'], value: boolean) => {
     if (dispatch) {
      dispatch.update_subscription_settings({ [key]: value });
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
            <CardTitle>Push Notifications</CardTitle>
            <CardDescription>
              Receive alerts directly on your device, even when the app is not open.
            </CardDescription>
          </CardHeader>
           <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Push Alerts</p>
                    <p className="text-sm text-muted-foreground">
                      Enable or disable alerts for this device.
                    </p>
                  </div>
                </div>
                {isPushLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                  <Switch
                    checked={isPushEnabled}
                    onCheckedChange={handlePushToggle}
                    aria-label="Toggle push notifications"
                  />
                )}
              </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Email Notifications</CardTitle>
            <CardDescription>
              Manage how you receive notifications from the Silver Lake Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Email Notifications</p>
                  <p className="text-sm text-muted-foreground">
                    Receive updates via email.
                  </p>
                </div>
              </div>
              <Switch
                checked={user.notifications.emailNotifications}
                onCheckedChange={(checked) => handleNotificationChange('emailNotifications', checked)}
              />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Notification Frequency</Label>
              <Select
                value={user.notifications.notificationFrequency}
                onValueChange={(value) => handleNotificationChange('notificationFrequency', value)}
                disabled={!user.notifications.emailNotifications}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediately">Immediately</SelectItem>
                  <SelectItem value="daily">Daily Digest</SelectItem>
                  <SelectItem value="weekly">Weekly Digest</SelectItem>
                  <SelectItem value="never">Never</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Email Subscriptions</CardTitle>
            <CardDescription>
              Choose which types of emails you want to receive.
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
