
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
import { Bell, Trash2, Newspaper, Calendar, Megaphone, Loader2, BellRing, RefreshCw, BellOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser, useUserDispatch } from "@/context/user-context";
import { useFirebase } from "@/firebase";
import { enablePushNotifications, disablePushNotifications } from "@/firebase/fcm";
import { Skeleton } from "@/components/ui/skeleton";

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
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');

  const checkPermission = useCallback(() => {
    if ('Notification' in window) {
        const status = Notification.permission;
        setPermissionStatus(status);
        setIsPushEnabled(status === 'granted');
    }
    setIsPushLoading(false);
  }, []);

  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  const handlePushToggle = async (checked: boolean) => {
    if (!user || !firebaseApp || !firestore) return;

    setIsPushLoading(true);
    try {
        if (checked) {
            const enabled = await enablePushNotifications(firebaseApp, firestore, user);
            setIsPushEnabled(enabled);
            if (enabled) {
                setPermissionStatus('granted');
                toast({
                    title: "Push Notifications Enabled",
                    description: "You will now receive alerts on this device.",
                });
            } else {
                setPermissionStatus(Notification.permission);
                if (Notification.permission === 'denied') {
                    toast({
                        title: "Permission Denied",
                        description: "You can grant permission in your browser settings if you change your mind.",
                        variant: "destructive"
                    });
                }
            }
        } else {
            await disablePushNotifications(firebaseApp, firestore, user);
            setIsPushEnabled(false);
            setPermissionStatus('default');
             toast({
                title: "Push Notifications Disabled",
                description: "You will no longer receive alerts on this device.",
            });
        }
    } catch (error: any) {
        console.error("Push notification toggle failed:", error);
        toast({
            title: "Operation Failed",
            description: error.message || "Could not update push notification settings.",
            variant: "destructive"
        });
    } finally {
        checkPermission();
        setIsPushLoading(false);
    }
  };

  const handleUpdatePassword = () => {
    // Add password update logic here
    toast({
      title: "Password Updated",
      description: "Your password has been changed successfully.",
    });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleDeleteAccount = () => {
    // Add account deletion logic here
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
           <CardContent>
              {isPushLoading ? (
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-3">
                          <Skeleton className="h-5 w-5 rounded-full" />
                          <div>
                              <Skeleton className="h-5 w-32" />
                              <Skeleton className="h-4 w-48 mt-1" />
                          </div>
                      </div>
                      <Skeleton className="h-6 w-11" />
                  </div>
              ) : permissionStatus === 'denied' ? (
                  <div className="p-4 rounded-lg border border-destructive/50 bg-destructive/10 text-center">
                      <div className="flex justify-center items-center gap-3 text-destructive">
                          <BellOff className="w-5 h-5" />
                          <p className="font-medium">Push Notifications Blocked</p>
                      </div>
                      <p className="text-sm text-destructive/90 mt-2">
                          To enable alerts, you must allow notifications for this site in your browser's settings.
                      </p>
                      <Button variant="outline" className="mt-4 w-full border-destructive text-destructive hover:bg-destructive/20 hover:text-destructive" onClick={() => window.location.reload()}>
                          <RefreshCw className="mr-2 h-4 w-4" />
                          I've updated my settings, reload page
                      </Button>
                  </div>
              ) : (
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-3">
                          <BellRing className="w-5 h-5 text-muted-foreground" />
                          <div>
                              <p className="font-medium">Enable Push Alerts</p>
                              <p className="text-sm text-muted-foreground">
                                  Get instant alerts on this device.
                              </p>
                          </div>
                      </div>
                      <Switch
                          checked={isPushEnabled}
                          onCheckedChange={handlePushToggle}
                          disabled={isPushLoading}
                      />
                  </div>
              )}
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
