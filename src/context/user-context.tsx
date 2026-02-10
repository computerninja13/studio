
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
    if (authLoading || (!profileData && profileLoading)) return null;
    if (!authUser) return null;

    const defaultNotifications = {
      emailNotifications: true,
      notificationFrequency: 'immediately' as const,
    };
    const defaultSubscriptions = {
      newsletters: true,
      events: true,
      alerts: true,
    };

    if (profileData) {
       const notifications = {
        emailNotifications: profileData.notifications?.emailNotifications ?? defaultNotifications.emailNotifications,
        notificationFrequency: profileData.notifications?.notificationFrequency ?? defaultNotifications.notificationFrequency,
      };

      const subscriptions = {
          newsletters: profileData.subscriptions?.newsletters ?? defaultSubscriptions.newsletters,
          events: profileData.subscriptions?.events ?? defaultSubscriptions.events,
          alerts: profileData.subscriptions?.alerts ?? defaultSubscriptions.alerts,
      };

      return {
        id: authUser.uid,
        email: authUser.email || profileData.email || "",
        name: profileData.name || authUser.displayName || "New User",
        avatar: profileData.avatar || authUser.photoURL || null,
        phone: profileData.phone || authUser.phoneNumber || "",
        role: profileData.role || 'user',
        notifications,
        subscriptions,
      };
    }
    
    // If authUser exists but profileData doesn't (even after loading),
    // it's an inconsistent state. We return a user object based on auth info
    // to prevent the app from breaking.
    return {
      id: authUser.uid,
      email: authUser.email || "",
      name: authUser.displayName || "New User",
      avatar: authUser.photoURL || null,
      role: 'user', // Default to 'user'
      phone: authUser.phoneNumber || "",
      notifications: defaultNotifications,
      subscriptions: defaultSubscriptions,
    };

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
