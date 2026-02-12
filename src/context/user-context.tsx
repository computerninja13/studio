
"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { doc, setDoc } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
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

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser, isUserLoading: authLoading } = useFirebaseAuth();
  const { firestore } = useFirebase();

  const [hasFinishedInitialLoad, setHasFinishedInitialLoad] = useState(false);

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

  const isLoading = authLoading || profileLoading || residentLoading || !hasFinishedInitialLoad;

  useEffect(() => {
    if (!authLoading && !profileLoading && !residentLoading) {
      // This effect marks that the first wave of loading (auth, profile, resident) is complete.
      // The main isLoading flag will stay true until this happens at least once.
      setHasFinishedInitialLoad(true);
    }
  }, [authLoading, profileLoading, residentLoading]);

  const user = useMemo<User | null>(() => {
    // Don't try to construct a user object until auth is resolved.
    if (authLoading || !authUser) {
      return null;
    }
    
    // Start with a safe default user object based on auth data.
    const safeUser: User = {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "New User",
        avatar: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/100/100`,
        role: 'user', 
        phone: authUser.phoneNumber || "",
        approved: false, 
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

    // If profile data from Firestore is available, merge it.
    if (profileData) {
        if (typeof profileData.name === 'string') safeUser.name = profileData.name;
        if (typeof profileData.email === 'string') safeUser.email = profileData.email;
        if (typeof profileData.avatar === 'string') safeUser.avatar = profileData.avatar;
        if (profileData.role === 'admin' || profileData.role === 'user') safeUser.role = profileData.role;
        if (typeof profileData.phone === 'string') safeUser.phone = profileData.phone;
        if (profileData.notifications) safeUser.notifications = { ...safeUser.notifications, ...profileData.notifications };
        if (profileData.subscriptions) safeUser.subscriptions = { ...safeUser.subscriptions, ...profileData.subscriptions };
    }
    
    // If resident data from Firestore is available, merge it.
    if(residentData) {
        if(typeof residentData.approved === 'boolean') safeUser.approved = residentData.approved;
    }

    return safeUser;
  }, [authUser, authLoading, profileData, residentData]);

  const updateProfile = (payload: Partial<User>) => {
    if (!userDocRef) return;
    setDoc(userDocRef, payload, { merge: true });
  };
  
  const updateSettings = (payload: Partial<User['notifications']>, key: 'notifications' | 'subscriptions') => {
      if (!userDocRef) return;
      setDoc(userDocRef, { [key]: payload }, { merge: true });
  }

  const value = {
    user,
    isLoading,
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
    user: context.user,
    isLoading: context.isLoading,
  };
}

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
