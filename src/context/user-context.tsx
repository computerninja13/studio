
"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { doc, setDoc } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import type { Resident } from "@/context/residents-context";

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'user';
  phone?: string;
  approved: boolean;
  residentDocExists: boolean;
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

  const userDocRef = useMemoFirebase(() => authUser?.uid && firestore ? doc(firestore, 'users', authUser.uid) : null, [authUser?.uid, firestore]);
  const residentDocRef = useMemoFirebase(() => authUser?.uid && firestore ? doc(firestore, 'residents', authUser.uid) : null, [authUser?.uid, firestore]);

  const { data: profileData, isLoading: profileLoading } = useDoc<any>(userDocRef);
  const { data: residentData, isLoading: residentLoading } = useDoc<Resident>(residentDocRef);
  
  // Overall loading is true if auth is loading, or if we have an auth user but are still waiting on their DB records.
  const isLoading = authLoading || (!!authUser && (profileLoading || residentLoading));

  const user = useMemo<User | null>(() => {
    // Don't construct the user object if authUser is missing OR if we are still loading the associated documents.
    // This prevents a partial user object from ever being created.
    if (!authUser || isLoading) {
      return null;
    }

    // Now we know all data sources are settled. We can safely build the complete user object.
    const safeUser: User = {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "New User",
        avatar: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/100/100`,
        role: 'user', 
        phone: authUser.phoneNumber || "",
        approved: residentData?.approved ?? false,
        residentDocExists: !!residentData,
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

    if (profileData) {
        if (typeof profileData.name === 'string') safeUser.name = profileData.name;
        if (typeof profileData.email === 'string') safeUser.email = profileData.email;
        if (typeof profileData.avatar === 'string') safeUser.avatar = profileData.avatar;
        if (profileData.role === 'admin' || profileData.role === 'user') safeUser.role = profileData.role;
        if (typeof profileData.phone === 'string') safeUser.phone = profileData.phone;
        if (profileData.notifications) safeUser.notifications = { ...safeUser.notifications, ...profileData.notifications };
        if (profileData.subscriptions) safeUser.subscriptions = { ...safeUser.subscriptions, ...profileData.subscriptions };
    }

    return safeUser;
  }, [authUser, isLoading, profileLoading, residentLoading, profileData, residentData]);

  const updateProfile = (payload: Partial<User>) => {
    if (!userDocRef) return;
    setDoc(userDocRef, payload, { merge: true });
  };
  
  const updateSettings = (payload: Partial<User['notifications']>, key: 'notifications' | 'subscriptions') => {
      if (!userDocRef) return;
      setDoc(userDocRef, { [key]: payload }, { merge: true });
  }

  // The context value. The `isLoading` flag is now the single source of truth for the loading state.
  // The `user` object will be null until `isLoading` is false.
  const value = {
    user,
    isLoading: isLoading || (!!authUser && !user),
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
