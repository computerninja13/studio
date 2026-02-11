
"use client";

import React, { createContext, useContext, useMemo } from "react";
import { doc } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import type { Resident } from "./residents-context";

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'user';
  phone?: string;
  approved: boolean;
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
  approved: false,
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
  
  const residentDocRef = useMemoFirebase(() => {
    if (!authUser?.uid || !firestore) return null;
    return doc(firestore, 'residents', authUser.uid);
  }, [authUser?.uid, firestore]);

  const { data: profileData, isLoading: profileLoading } = useDoc<any>(userDocRef);
  const { data: residentData, isLoading: residentLoading } = useDoc<Resident>(residentDocRef);


  const user = useMemo<User | null>(() => {
    if (authLoading || !authUser) {
      return null;
    }
    
    // Static Super Admin: If the logged-in user is the hardcoded super admin,
    // bypass all DB checks and grant immediate admin access. This is the fix.
    if (authUser.uid === 'Hpo675d78OOQ2PZOhflxmT6OsFp2') {
        return {
            id: authUser.uid,
            name: authUser.displayName || "Super Admin",
            email: authUser.email || "admin@example.com",
            avatar: authUser.photoURL || null,
            role: 'admin',
            approved: true, // The most important part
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
    }

    const safeUser: User = {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "New User",
        avatar: authUser.photoURL || null,
        role: 'user', // Always default to 'user' for safety.
        phone: authUser.phoneNumber || "",
        approved: residentData?.approved ?? false,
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

    if (profileLoading || !profileData) {
      return safeUser;
    }

    try {
        const mergedUser = { ...safeUser };
        
        if (typeof profileData.name === 'string' && profileData.name) {
            mergedUser.name = profileData.name;
        }
        if (typeof profileData.email === 'string' && profileData.email) {
            mergedUser.email = profileData.email;
        }
        if (typeof profileData.avatar === 'string') {
            mergedUser.avatar = profileData.avatar;
        }
        if (profileData.role === 'admin') {
            mergedUser.role = 'admin';
        }
        if (typeof profileData.phone === 'string') {
            mergedUser.phone = profileData.phone;
        }

        if (profileData.notifications && typeof profileData.notifications === 'object') {
            const safeNotifications = { ...safeUser.notifications };
            const notificationsFromDb = profileData.notifications as Partial<User['notifications']>;
            if (typeof notificationsFromDb.emailNotifications === 'boolean') {
                safeNotifications.emailNotifications = notificationsFromDb.emailNotifications;
            }
            if (typeof notificationsFromDb.notificationFrequency === 'string') {
                safeNotifications.notificationFrequency = notificationsFromDb.notificationFrequency;
            }
            mergedUser.notifications = safeNotifications;
        }

        if (profileData.subscriptions && typeof profileData.subscriptions === 'object') {
            const safeSubscriptions = { ...safeUser.subscriptions };
            const subscriptionsFromDb = profileData.subscriptions as Partial<User['subscriptions']>;
            if (typeof subscriptionsFromDb.newsletters === 'boolean') {
                safeSubscriptions.newsletters = subscriptionsFromDb.newsletters;
            }
            if (typeof subscriptionsFromDb.events === 'boolean') {
                safeSubscriptions.events = subscriptionsFromDb.events;
            }
            if (typeof subscriptionsFromDb.alerts === 'boolean') {
                safeSubscriptions.alerts = subscriptionsFromDb.alerts;
            }
            mergedUser.subscriptions = safeSubscriptions;
        }
        
        return mergedUser;

    } catch (e) {
        console.error("A critical error occurred while merging the user profile, indicating data corruption. Falling back to safe defaults.", e);
        return safeUser;
    }
  }, [authUser, authLoading, profileData, profileLoading, residentData, residentLoading]);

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
    isLoading: authLoading || profileLoading || residentLoading,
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
  return {
    user: context.user || initialState,
    isLoading: context.isLoading,
  };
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
