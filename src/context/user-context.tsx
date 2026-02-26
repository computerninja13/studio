
"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { doc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useDoc, useFirebase, useMemoFirebase } from '@/firebase';

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'user';
  providerId: string;
  phone?: string;
  address?: string;
  approved: boolean;
  isPending: boolean; // Derived state, true if user has address but is not approved
  isManaged: boolean;
  requestDate?: Timestamp;
  createdAt?: Timestamp;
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
  const { data: userDoc, isLoading: profileLoading } = useDoc<any>(userDocRef);
  
  const isLoading = authLoading || (!!authUser && profileLoading);

  const user = useMemo<User | null>(() => {
    if (!authUser || isLoading) {
      return null;
    }

    const isApproved = userDoc?.approved === true;
    const isPending = userDoc?.address && userDoc?.approved === false;

    // Base user object from auth state
    const safeUser: User = {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "New User",
        avatar: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/100/100`,
        providerId: authUser.providerData?.[0]?.providerId || 'password',
        role: 'user', 
        phone: authUser.phoneNumber || "",
        approved: false, // Default to false
        isPending: false, // Default to false
        isManaged: false,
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

    // If a user document exists in Firestore, merge its data
    if (userDoc) {
        safeUser.name = userDoc.name ?? safeUser.name;
        safeUser.email = userDoc.email ?? safeUser.email;
        safeUser.avatar = userDoc.avatar ?? safeUser.avatar;
        safeUser.role = userDoc.role ?? 'user';
        safeUser.phone = userDoc.phone ?? "";
        safeUser.address = userDoc.address;
        safeUser.approved = isApproved;
        safeUser.isPending = isPending;
        safeUser.isManaged = userDoc.isManaged ?? false;
        safeUser.requestDate = userDoc.requestDate;
        safeUser.createdAt = userDoc.createdAt;
        if (userDoc.notifications) safeUser.notifications = { ...safeUser.notifications, ...userDoc.notifications };
        if (userDoc.subscriptions) safeUser.subscriptions = { ...safeUser.subscriptions, ...userDoc.subscriptions };
    }

    return safeUser;
  }, [authUser, isLoading, userDoc]);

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
    isLoading: isLoading,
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
