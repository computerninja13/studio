
"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { doc, setDoc, onSnapshot, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';

const getHighResGooglePhoto = (url: string | null): string | null => {
  if (url && url.includes('lh3.googleusercontent.com') && url.includes('=')) {
    // Replace the size parameter (e.g., '=s96-c') with one for a higher resolution image
    return url.split('=')[0] + '=s512-c';
  }
  return url;
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'user';
  providerId: string;
  phone?: string | null;
  address?: string;
  approved: boolean;
  requestDate?: Timestamp;
  createdAt?: Timestamp | string;
  fcmTokens?: string[];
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
}

type UserDispatchContextType = {
    updateProfile: (payload: Partial<User>) => void;
    updateNotificationSettings: (payload: Partial<User['notifications']>) => void;
    updateSubscriptionSettings: (payload: Partial<User['subscriptions']>) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);
const UserDispatchContext = createContext<UserDispatchContextType | undefined>(undefined);


export function UserProvider({ children }: { children: React.ReactNode }) {
  const { auth, firestore } = useFirebase();
  const { user: authUser, isUserLoading: authLoading } = useFirebaseAuth();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) {
      setIsLoading(true);
      return;
    }

    if (!authUser) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const userDocRef = doc(firestore, 'users', authUser.uid);

    const unsubscribe = onSnapshot(userDocRef, (userDocSnap) => {
      const initialAvatar = getHighResGooglePhoto(authUser.photoURL);
      
      const baseUser: User = {
        id: authUser.uid,
        email: authUser.email || "",
        name: authUser.displayName || "New User",
        avatar: initialAvatar || `https://picsum.photos/seed/${authUser.uid}/100/100`,
        providerId: authUser.providerData?.[0]?.providerId || 'password',
        role: 'user',
        approved: false,
        fcmTokens: [],
        notifications: { emailNotifications: true, notificationFrequency: 'immediately' },
        subscriptions: { newsletters: true, events: true, alerts: true },
      };

      if (userDocSnap.exists()) {
        const userDoc = userDocSnap.data();
        
        baseUser.name = userDoc.name ?? baseUser.name;
        baseUser.email = userDoc.email ?? baseUser.email;
        baseUser.avatar = getHighResGooglePhoto(userDoc.avatar) ?? initialAvatar ?? `https://picsum.photos/seed/${authUser.uid}/100/100`;
        baseUser.role = userDoc.role ?? 'user';
        baseUser.phone = userDoc.phone ?? null;
        baseUser.address = userDoc.address;
        baseUser.approved = userDoc.approved ?? false;
        baseUser.requestDate = userDoc.requestDate;
        baseUser.createdAt = userDoc.createdAt;
        baseUser.fcmTokens = userDoc.fcmTokens ?? [];
        if (userDoc.notifications) baseUser.notifications = { ...baseUser.notifications, ...userDoc.notifications };
        if (userDoc.subscriptions) baseUser.subscriptions = { ...baseUser.subscriptions, ...userDoc.subscriptions };
      }
      
      setUser(baseUser);
      setIsLoading(false);

    }, (error) => {
        console.error("Error listening to user document:", error);
        const initialAvatarOnError = getHighResGooglePhoto(authUser.photoURL);
        // Fallback to auth-only info if firestore fails
        const baseUserOnError: User = {
            id: authUser.uid,
            email: authUser.email || "",
            name: authUser.displayName || "New User",
            avatar: initialAvatarOnError || `https://picsum.photos/seed/${authUser.uid}/100/100`,
            providerId: authUser.providerData?.[0]?.providerId || 'password',
            role: 'user', 
            approved: false,
            fcmTokens: [],
            notifications: { emailNotifications: true, notificationFrequency: 'immediately' },
            subscriptions: { newsletters: true, events: true, alerts: true },
        };
        setUser(baseUserOnError);
        setIsLoading(false);
    });

    return () => unsubscribe(); // Cleanup snapshot listener on unmount

  }, [authUser, authLoading, firestore]);

  const updateProfile = (payload: Partial<User>) => {
    if (!user) return;
    const userDocRef = doc(firestore, 'users', user.id);
    setDoc(userDocRef, payload, { merge: true }).catch(error => {
        console.error("Failed to update profile in Firestore:", error);
    });
    setUser(prevUser => prevUser ? { ...prevUser, ...payload } : null);
  };
  
  const updateSettings = (payload: Partial<User['notifications'] | User['subscriptions']>, key: 'notifications' | 'subscriptions') => {
      if (!user) return;
      const userDocRef = doc(firestore, 'users', user.id);
      setDoc(userDocRef, { [key]: payload }, { merge: true }).catch(error => {
        console.error(`Failed to update ${key} in Firestore:`, error);
      });

      setUser(prevUser => {
        if (!prevUser) return null;
        return {
          ...prevUser,
          [key]: {
            ...prevUser[key],
            ...payload
          }
        }
      });
  }
  
  const dispatchValue = useMemo(() => ({
    updateProfile,
    updateNotificationSettings: (payload: Partial<User['notifications']>) => updateSettings(payload, 'notifications'),
    updateSubscriptionSettings: (payload: Partial<User['subscriptions']>) => updateSettings(payload, 'subscriptions')
  }), [user, firestore]);


  return (
    <UserContext.Provider value={{ user, isLoading }}>
        <UserDispatchContext.Provider value={dispatchValue}>
            {children}
        </UserDispatchContext.Provider>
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
  const context = useContext(UserDispatchContext);
  if (context === undefined) {
    throw new Error("useUserDispatch must be used within a UserProvider");
  }
  return context;
}

    