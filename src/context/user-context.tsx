
"use client";

import React, { createContext, useContext, useMemo } from "react";
import { doc } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates";

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'user';
  phone?: string;
  notifications: {
    emailNotifications: boolean;
    notificationFrequency: 'immediately' | 'daily' | 'weekly' | 'never';
  };
  subscriptions: {
    newsletters: boolean;
    events: boolean;
    alerts: boolean;
  }
};

type UserContextType = {
    user: User | null;
    isLoading: boolean;
    updateProfile: (payload: Partial<User>) => void;
    updateNotificationSettings: (payload: Partial<User['notifications']>) => void;
    updateSubscriptionSettings: (payload: Partial<User['subscriptions']>) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const initialState: User = {
  id: "anonymous",
  name: "Guest",
  email: "",
  avatar: null,
  role: 'user',
  phone: '',
  notifications: {
    emailNotifications: false,
    notificationFrequency: "never",
  },
  subscriptions: {
    newsletters: false,
    events: false,
    alerts: false,
  }
};

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser, isUserLoading: authLoading } = useFirebaseAuth();
  const { firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!authUser?.uid || !firestore) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [authUser?.uid, firestore]);
  
  const { data: profileData, isLoading: profileLoading } = useDoc<any>(userDocRef);

  const user = useMemo<User | null>(() => {
    if (authLoading || !authUser) {
      return null;
    }

    // Start with a baseline, guaranteed-safe user object from auth data.
    // This is the object we will return if the profile data is missing or corrupt.
    const baselineUser: User = {
      id: authUser.uid,
      email: authUser.email || "",
      name: authUser.displayName || "New User",
      avatar: authUser.photoURL || null,
      role: 'user', // Default role
      phone: authUser.phoneNumber || "",
      notifications: { // Default notifications
        emailNotifications: true,
        notificationFrequency: 'immediately',
      },
      subscriptions: { // Default subscriptions
        newsletters: true,
        events: true,
        alerts: true,
      },
    };

    // If there's no profile data yet (still loading or doesn't exist),
    // return the safe baseline object immediately.
    if (!profileData || typeof profileData !== 'object') {
        return baselineUser;
    }

    // If we have profile data, create a new object by layering the validated
    // fields from Firestore on top of our safe baseline.
    const finalUser = { ...baselineUser };

    // Validate and apply simple fields
    if (typeof profileData.name === 'string' && profileData.name) finalUser.name = profileData.name;
    if (typeof profileData.email === 'string' && profileData.email) finalUser.email = profileData.email;
    if (typeof profileData.avatar === 'string') finalUser.avatar = profileData.avatar;
    if (typeof profileData.phone === 'string') finalUser.phone = profileData.phone;
    if (profileData.role === 'admin' || profileData.role === 'user') finalUser.role = profileData.role;

    // Validate and apply the nested 'notifications' object
    // This check handles if `notifications` is null, undefined, or not an object.
    if (profileData.notifications && typeof profileData.notifications === 'object') {
      if (typeof profileData.notifications.emailNotifications === 'boolean') {
        finalUser.notifications.emailNotifications = profileData.notifications.emailNotifications;
      }
      if (['immediately', 'daily', 'weekly', 'never'].includes(profileData.notifications.notificationFrequency)) {
        finalUser.notifications.notificationFrequency = profileData.notifications.notificationFrequency;
      }
    }

    // Validate and apply the nested 'subscriptions' object
    // This check handles if `subscriptions` is null, undefined, or not an object.
    if (profileData.subscriptions && typeof profileData.subscriptions === 'object') {
      if (typeof profileData.subscriptions.newsletters === 'boolean') {
        finalUser.subscriptions.newsletters = profileData.subscriptions.newsletters;
      }
      if (typeof profileData.subscriptions.events === 'boolean') {
        finalUser.subscriptions.events = profileData.subscriptions.events;
      }
      if (typeof profileData.subscriptions.alerts === 'boolean') {
        finalUser.subscriptions.alerts = profileData.subscriptions.alerts;
      }
    }
    
    return finalUser;

  }, [authUser, profileData, authLoading]);

  const updateProfile = (payload: Partial<User>) => {
    if (!userDocRef) return;
    setDocumentNonBlocking(userDocRef, payload, { merge: true });
  };
  
  const updateSettings = (payload: Partial<User['notifications']>, key: 'notifications' | 'subscriptions') => {
      if (!userDocRef) return;
      setDocumentNonBlocking(userDocRef, { [key]: payload }, { merge: true });
  }

  const value = {
    user,
    isLoading: authLoading || profileLoading,
    updateProfile,
    updateNotificationSettings: (payload: Partial<User['notifications']>) => updateSettings(payload, 'notifications'),
    updateSubscriptionSettings: (payload: Partial<User['subscriptions']>) => updateSettings(payload, 'subscriptions')
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  // Return initial state while loading or if logged out to prevent crashes
  return context.user || initialState;
}

// This hook now returns the update functions directly
export function useUserDispatch() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUserDispatch must be used within a UserProvider");
  }
  return {
    update_profile: context.updateProfile,
    update_notification_settings: context.updateNotificationSettings,
    update_subscription_settings: context.updateSubscriptionSettings,
  };
}
