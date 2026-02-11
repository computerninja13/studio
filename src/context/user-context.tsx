
"use client";

import React, { createContext, useContext, useMemo } from "react";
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
    
    // Base user from Auth, always available
    const safeUser: User = {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "New User",
        avatar: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/100/100`,
        role: 'user', // Default to 'user'
        phone: authUser.phoneNumber || "",
        approved: false, // Default to not approved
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

    // If profile data from Firestore is loaded, merge it
    if (profileData) {
        if (typeof profileData.name === 'string') safeUser.name = profileData.name;
        if (typeof profileData.email === 'string') safeUser.email = profileData.email;
        if (typeof profileData.avatar === 'string') safeUser.avatar = profileData.avatar;
        if (profileData.role === 'admin') safeUser.role = 'admin';
        if (typeof profileData.phone === 'string') safeUser.phone = profileData.phone;
        if (profileData.notifications) safeUser.notifications = { ...safeUser.notifications, ...profileData.notifications };
        if (profileData.subscriptions) safeUser.subscriptions = { ...safeUser.subscriptions, ...profileData.subscriptions };
    }
    
    // If resident data from Firestore is loaded, merge it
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
