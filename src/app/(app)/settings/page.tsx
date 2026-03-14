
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
import { enablePushNotifications, disablePushNotifications } from "@/firebase/fcm";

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

function PushNotificationManager() {
    const { firebaseApp, firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();
    
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [isProcessing, setIsProcessing] = useState(false);
    
    useEffect(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            setPermission(Notification.permission);
        }
    }, []);

    const handlePushToggle = async (enabled: boolean) => {
        if (!firebaseApp || !firestore || !user) return;
        
        setIsProcessing(true);
        try {
            if (enabled) {
                const success = await enablePushNotifications(firebaseApp, firestore, user);
                if (success) {
                    toast({ title: "Push Notifications Enabled", description: "You will now receive alerts on this device." });
                    setPermission('granted');
                }
            } else {
                const success = await disablePushNotifications(firebaseApp, firestore, user);
                if (success) {
                    toast({ title: "Push Notifications Disabled", description: "You will no longer receive alerts on this device." });
                     // Manually set to default to re-prompt if needed, as browser might not update immediately
                    setPermission('default');
                }
            }
        } catch (error: any) {
            console.error(error);
            toast({
              title: "Update Failed",
              description: error.message || "Could not update push notification settings.",
              variant: "destructive"
            });
        } finally {
            setIsProcessing(false);
        }
    };
    
    const isChecked = permission === 'granted';

    return (
        <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <div>
                <p className="font-medium">Push Notifications</p>
                <p className="text-sm text-muted-foreground">
                {permission === 'denied' ? "You have blocked notifications." : "Receive real-time alerts on this device."}
                </p>
            </div>
            </div>
            <Switch
                checked={isChecked}
                onCheckedChange={handlePushToggle}
                disabled={permission === 'denied' || isProcessing}
            />
        </div>
    )
}

export default function SettingsPage() {
  const { toast } = useToast();
  const { user, isLoading } = useUser();
  const { updateNotificationSettings, updateSubscriptionSettings } = useUserDispatch();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);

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

  if (isLoading || !user || !isClient) {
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
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Manage how you receive notifications from the Silver Lake Portal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <PushNotificationManager />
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
