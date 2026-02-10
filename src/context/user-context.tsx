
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

    const defaultUser: User = {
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

    if (profileLoading) {
      // While the profile is loading, return a basic version of the user
      // to prevent the UI from crashing.
      return defaultUser;
    }
    
    if (!profileData) {
      // If no profile exists in Firestore, return the default user from auth.
      return defaultUser;
    }

    try {
      // This is the robust way to merge the data.
      // It handles cases where profileData.notifications or .subscriptions are null.
      const notificationsFromDb = (profileData.notifications && typeof profileData.notifications === 'object') ? profileData.notifications : {};
      const subscriptionsFromDb = (profileData.subscriptions && typeof profileData.subscriptions === 'object') ? profileData.subscriptions : {};

      return {
        id: authUser.uid,
        name: typeof profileData.name === 'string' && profileData.name ? profileData.name : defaultUser.name,
        email: typeof profileData.email === 'string' && profileData.email ? profileData.email : defaultUser.email,
        avatar: typeof profileData.avatar === 'string' ? profileData.avatar : defaultUser.avatar,
        role: profileData.role === 'admin' || profileData.role === 'user' ? profileData.role : defaultUser.role,
        phone: typeof profileData.phone === 'string' ? profileData.phone : defaultUser.phone,
        notifications: {
          ...defaultUser.notifications,
          ...notificationsFromDb,
        },
        subscriptions: {
          ...defaultUser.subscriptions,
          ...subscriptionsFromDb,
        },
      };
    } catch (e) {
      // If any other unexpected error occurs during merging, fall back to the safe default user.
      console.error("Error constructing user profile, falling back to default:", e);
      return defaultUser;
    }

  }, [authUser, authLoading, profileData, profileLoading]);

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
