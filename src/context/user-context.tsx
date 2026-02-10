
"use client";

import React, { createContext, useContext, useMemo, useEffect } from "react";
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
  
  const { data: profileData, isLoading: profileLoading } = useDoc<Omit<User, 'id' | 'email'>>(userDocRef);

  const user = useMemo<User | null>(() => {
    // While auth is loading, or we have no authUser, we can't create a user object.
    if (authLoading || !authUser) return null;
    // While the profile is loading for the first time, also wait.
    if (!profileData && profileLoading) return null;

    try {
      const defaultNotifications = {
        emailNotifications: true,
        notificationFrequency: 'immediately' as const,
      };
      const defaultSubscriptions = {
        newsletters: true,
        events: true,
        alerts: true,
      };

      // This is the fallback for when there's no profile data in Firestore yet.
      // We build a user from auth info and defaults.
      if (!profileData) {
        return {
          id: authUser.uid,
          email: authUser.email || "",
          name: authUser.displayName || "New User",
          avatar: authUser.photoURL || null,
          role: 'user',
          phone: authUser.phoneNumber || "",
          notifications: defaultNotifications,
          subscriptions: defaultSubscriptions,
        };
      }

      // If we have profileData, build the user object carefully.
      const notifications = (profileData.notifications && typeof profileData.notifications === 'object')
        ? {
            emailNotifications: profileData.notifications.emailNotifications ?? defaultNotifications.emailNotifications,
            notificationFrequency: profileData.notifications.notificationFrequency ?? defaultNotifications.notificationFrequency,
          }
        : defaultNotifications;

      const subscriptions = (profileData.subscriptions && typeof profileData.subscriptions === 'object')
        ? {
            newsletters: profileData.subscriptions.newsletters ?? defaultSubscriptions.newsletters,
            events: profileData.subscriptions.events ?? defaultSubscriptions.events,
            alerts: profileData.subscriptions.alerts ?? defaultSubscriptions.alerts,
          }
        : defaultSubscriptions;

      return {
        id: authUser.uid,
        email: authUser.email || profileData.email || "",
        name: profileData.name || authUser.displayName || "New User",
        avatar: profileData.avatar || authUser.photoURL || null,
        phone: profileData.phone || "",
        role: profileData.role || 'user',
        notifications,
        subscriptions,
      };

    } catch (e) {
      // If any error occurs during the above logic (e.g., unexpected data format),
      // log it and return a safe, minimal user object to prevent the app from crashing.
      console.error("Critical error building user profile, creating safe fallback:", e);
      return {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "Fallback User",
        avatar: authUser.photoURL || null,
        role: 'user',
        phone: "",
        notifications: { emailNotifications: false, notificationFrequency: "never" },
        subscriptions: { newsletters: false, events: false, alerts: false },
      };
    }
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
