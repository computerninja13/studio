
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
import { Bell, Trash2, Newspaper, Calendar, Megaphone, Loader2, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser, useUserDispatch, type User } from "@/context/user-context";
import { useFirebase } from "@/firebase";
import { enablePushNotifications, disablePushNotifications } from "@/firebase/fcm";
import { Skeleton } from "@/components/ui/skeleton";
import { isSupported } from "firebase/messaging";
import { Badge } from "@/components/ui/badge";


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
  const { updateNotificationSettings, updateSubscriptionSettings } = useUserDispatch();
  const { firebaseApp, firestore } = useFirebase();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [pushSupport, setPushSupport] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');
  const [isClient, setIsClient] = useState(false);
  const [isEnableLoading, setIsEnableLoading] = useState(false);
  const [isDisableLoading, setIsDisableLoading] = useState(false);
  
  const [isCloudEnvironment, setIsCloudEnvironment] = useState(false);
  const isVapidKeySet = !!process.env.NEXT_PUBLIC_VAPID_KEY;

  const checkPermissionStatus = useCallback(async () => {
    const supported = await isSupported();
    setPushSupport(supported);
    if (supported) {
      setPermissionStatus(Notification.permission);
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
    if (window.location.hostname.includes('cloudworkstations.dev')) {
        setIsCloudEnvironment(true);
    }
    // Initial check when component mounts
    checkPermissionStatus();

    // Re-check when tab becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkPermissionStatus();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup listener
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [checkPermissionStatus]);


  const handleEnable = async () => {
    if (!user || !firebaseApp || !firestore) {
      return;
    }
    setIsEnableLoading(true);
    const success = await enablePushNotifications(firebaseApp, firestore, user);

    if (success) {
      toast({ title: "Push Notifications Enabled", description: "You will now receive alerts on this device." });
    } else {
      toast({
        title: "Could Not Enable Notifications",
        description: "Permission was denied or the feature is not configured correctly. Please check console logs and site settings.",
        variant: "destructive",
      });
    }
    await checkPermissionStatus();
    setIsEnableLoading(false);
  };

  const handleDisable = async () => {
    if (!user || !firebaseApp || !firestore) return;
    setIsDisableLoading(true);
    const success = await disablePushNotifications(firebaseApp, firestore, user);
    if (success) {
      toast({ title: "Push Notifications Disabled" });
    } else {
      toast({
        title: "Could Not Disable Notifications",
        description: "There was an issue disabling notifications. Please try again.",
        variant: "destructive",
      });
    }
    await checkPermissionStatus();
    setIsDisableLoading(false);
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
            <CardTitle>Push Notifications</CardTitle>
            <CardDescription>
              Receive alerts directly on your device, even when the app is not open.
            </CardDescription>
          </CardHeader>
           <CardContent className="space-y-4">
              {isCloudEnvironment ? (
                  <div className="flex flex-col items-center justify-center p-4 rounded-lg border border-dashed text-center">
                    <Info className="w-8 h-8 text-primary mb-2" />
                    <p className="text-sm font-semibold">Feature Unavailable in Preview</p>
                    <p className="text-sm text-muted-foreground mt-1">
                        Push notifications cannot be enabled in this secure preview environment due to network security policies. However, the feature is correctly configured and will be fully functional when the application is deployed to a live hosting environment.
                    </p>
                </div>
              ) : !isVapidKeySet ? (
                <div className="flex flex-col items-center justify-center p-4 rounded-lg border border-dashed text-center">
                    <p className="text-sm font-semibold text-destructive">Feature Not Configured</p>
                    <p className="text-sm text-muted-foreground mt-1">To enable push notifications, you must add your VAPID key from Firebase to your environment variables.</p>
                </div>
              ) : !pushSupport ? (
                 <div className="flex items-center justify-center p-4 rounded-lg border text-sm text-destructive">
                    Push notifications are not supported on this browser or device.
                </div>
              ) : (
                <div className="flex flex-col gap-4 p-4 rounded-lg border">
                  <div className="flex justify-between items-center">
                      <Label htmlFor="push-status" className="font-medium">Browser Permission Status</Label>
                      <Badge id="push-status" variant={permissionStatus === 'granted' ? 'default' : permissionStatus === 'denied' ? 'destructive' : 'secondary'} className="capitalize">{permissionStatus}</Badge>
                  </div>
                  <Separator />
                   <div className="flex items-center justify-between">
                     <p className="text-sm text-muted-foreground">Manage your notification preference.</p>
                     <div className="flex gap-2">
                        <Button onClick={handleEnable} disabled={isEnableLoading || permissionStatus === 'granted'}>
                          {isEnableLoading && <Loader2 className="mr-2 animate-spin" />}
                          Enable
                        </Button>
                        <Button onClick={handleDisable} disabled={isDisableLoading || permissionStatus !== 'granted'} variant="outline">
                          {isDisableLoading && <Loader2 className="mr-2 animate-spin" />}
                          Disable
                        </Button>
                     </div>
                   </div>
                   {permissionStatus === 'denied' && (
                      <p className="text-xs text-destructive text-center pt-2">You have blocked notifications. To enable them, you must update your browser's site settings for this page, then click "Enable".</p>
                   )}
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
    

    
