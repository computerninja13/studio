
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
import { Bell, Trash2, Newspaper, Calendar, Megaphone, Loader2, Info, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser, useUserDispatch, type User } from "@/context/user-context";
import { Skeleton } from "@/components/ui/skeleton";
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

function PushNotificationManager() {
    const { user } = useUser();
    const { firebaseApp, firestore } = useFirebase();
    const { toast } = useToast();
    
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if ('Notification' in window) {
            setPermission(Notification.permission);
        }
    }, []);

    const handleEnablePush = async () => {
        if (!user || !firebaseApp || !firestore) return;
        setIsProcessing(true);
        try {
            await enablePushNotifications(firebaseApp, firestore, user);
            toast({ title: "Push Notifications Enabled", description: "You will now receive notifications on this device."});
            setPermission('granted');
        } catch (err: any) {
            console.error("[PUSH NOTIFICATION ERROR]", err);
            if (err.code === 'messaging/token-subscribe-failed') {
                toast({
                    title: "Action Required: Enable API",
                    description: "A one-time setup is required. Please enable the 'FCM Registration API' in your Google Cloud project and try again.",
                    variant: "destructive",
                    duration: 10000,
                });
            } else if (err.code === 'messaging/permission-blocked' || err.message === 'Permission not granted.') {
                toast({ 
                    title: "Permission Denied", 
                    description: "You have blocked push notifications. To enable them, please update your browser settings.", 
                    variant: "destructive"
                });
                setPermission('denied');
            } else {
                toast({
                    title: "Error Enabling Notifications",
                    description: err.message || "An unexpected error occurred.",
                    variant: "destructive",
                });
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDisablePush = async () => {
        if (!user || !firebaseApp || !firestore) return;
        setIsProcessing(true);
        const success = await disablePushNotifications(firebaseApp, firestore, user);
         if (success) {
            toast({ title: "Push Notifications Disabled", description: "You will no longer receive notifications on this device.", variant: "destructive" });
            setPermission('default');
        } else {
            toast({ title: "Could Not Disable", description: "An error occurred while disabling notifications.", variant: "destructive"});
        }
        setIsProcessing(false);
    }
    
    if (permission === 'granted') {
        return (
             <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium">Push Notifications Enabled</p>
                  <p className="text-sm text-muted-foreground">
                    You are set to receive push notifications on this device.
                  </p>
                </div>
              </div>
              <Button onClick={handleDisablePush} variant="destructive" size="sm" disabled={isProcessing}>
                {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                Disable
              </Button>
            </div>
        )
    }

    return (
        <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Enable Push Notifications</p>
                  <p className="text-sm text-muted-foreground">
                    {permission === 'denied' ? 'You have blocked notifications. Please enable them in your browser settings.' : 'Receive alerts and updates directly on your device.'}
                  </p>
                </div>
            </div>
            <Button onClick={handleEnablePush} disabled={permission === 'denied' || isProcessing}>
              {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
              Enable
            </Button>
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

  const isProduction = process.env.NODE_ENV === 'production';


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
            {isProduction ? (
              <PushNotificationManager />
            ) : (
               <div className="flex items-start gap-3 p-4 rounded-lg border bg-amber-50 border-amber-200">
                <Info className="w-5 h-5 mt-1 text-amber-600 shrink-0" />
                <div>
                  <p className="font-medium text-amber-800">Push Notifications Disabled in Preview</p>
                  <p className="text-sm text-amber-700">
                    This feature is only available on the live, published version of the application and is disabled in this development preview.
                  </p>
                </div>
              </div>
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

    

    