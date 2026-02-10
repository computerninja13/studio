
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
    if (authLoading || !authUser) return null;
    if (profileLoading && !profileData) return null; // Wait for initial load

    // Start with a safe baseline from auth data
    const safeUser: User = {
      id: authUser.uid,
      email: authUser.email || "",
      name: authUser.displayName || "New User",
      avatar: authUser.photoURL || null,
      role: 'user',
      phone: authUser.phoneNumber || "",
      notifications: {
        emailNotifications: true,
        notificationFrequency: 'immediately',
      },
      subscriptions: {
        newsletters: true,
        events: true,
        alerts: true,
      },
    };

    // If we have profile data from Firestore, defensively merge it.
    if (profileData && typeof profileData === 'object') {
        if (typeof profileData.name === 'string') safeUser.name = profileData.name;
        if (typeof profileData.email === 'string') safeUser.email = profileData.email;
        if (typeof profileData.avatar === 'string') safeUser.avatar = profileData.avatar;
        if (typeof profileData.phone === 'string') safeUser.phone = profileData.phone;
        if (profileData.role === 'admin' || profileData.role === 'user') safeUser.role = profileData.role;

        // Defensively merge notifications
        if (profileData.notifications && typeof profileData.notifications === 'object') {
            if (typeof profileData.notifications.emailNotifications === 'boolean') {
                safeUser.notifications.emailNotifications = profileData.notifications.emailNotifications;
            }
            if (['immediately', 'daily', 'weekly', 'never'].includes(profileData.notifications.notificationFrequency)) {
                safeUser.notifications.notificationFrequency = profileData.notifications.notificationFrequency;
            }
        }

        // Defensively merge subscriptions
        if (profileData.subscriptions && typeof profileData.subscriptions === 'object') {
            if (typeof profileData.subscriptions.newsletters === 'boolean') {
                safeUser.subscriptions.newsletters = profileData.subscriptions.newsletters;
            }
            if (typeof profileData.subscriptions.events === 'boolean') {
                safeUser.subscriptions.events = profileData.subscriptions.events;
            }
            if (typeof profileData.subscriptions.alerts === 'boolean') {
                safeUser.subscriptions.alerts = profileData.subscriptions.alerts;
            }
        }
    }

    return safeUser;
    
  }, [authUser, profileData, authLoading, profileLoading]);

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
