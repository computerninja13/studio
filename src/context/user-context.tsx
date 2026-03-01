
"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { doc, setDoc, getDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useUser as useFirebaseAuth, useFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';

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

    const fetchUserDoc = async (firebaseUser: AuthUser) => {
      const userDocRef = doc(firestore, 'users', firebaseUser.uid);
      try {
        const userDocSnap = await getDoc(userDocRef);

        // This derived state is now only calculated on the client, inside the pending-approval page.
        // The base user object does not need to know about it.
        const isPending = userDocSnap.exists() && userDocSnap.data().address && userDocSnap.data().approved === false;

        const baseUser: User = {
          id: firebaseUser.uid,
          email: firebaseUser.email || "",
          name: firebaseUser.displayName || "New User",
          avatar: firebaseUser.photoURL || `https://picsum.photos/seed/${firebaseUser.uid}/100/100`,
          providerId: firebaseUser.providerData?.[0]?.providerId || 'password',
          role: 'user', 
          approved: false,
          notifications: { emailNotifications: true, notificationFrequency: 'immediately' },
          subscriptions: { newsletters: true, events: true, alerts: true },
        };

        if (userDocSnap.exists()) {
          const userDoc = userDocSnap.data();
          
          baseUser.name = userDoc.name ?? baseUser.name;
          baseUser.email = userDoc.email ?? baseUser.email;
          baseUser.avatar = userDoc.avatar ?? baseUser.avatar;
          baseUser.role = userDoc.role ?? 'user';
          baseUser.phone = userDoc.phone ?? null;
          baseUser.address = userDoc.address;
          baseUser.approved = userDoc.approved ?? false;
          baseUser.requestDate = userDoc.requestDate;
          baseUser.createdAt = userDoc.createdAt;
          if (userDoc.notifications) baseUser.notifications = { ...baseUser.notifications, ...userDoc.notifications };
          if (userDoc.subscriptions) baseUser.subscriptions = { ...baseUser.subscriptions, ...userDoc.subscriptions };

          // Add a special property just for the pending-approval page to use
          if (isPending) {
            (baseUser as any).isPending = true;
          }

        }
        
        setUser(baseUser);
      } catch (error) {
        console.error("Error fetching user document:", error);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchUserDoc(authUser);

  }, [authUser, authLoading, firestore]);

  const updateProfile = (payload: Partial<User>) => {
    if (!user) return;
    const userDocRef = doc(firestore, 'users', user.id);
    setDoc(userDocRef, payload, { merge: true });
    setUser(prevUser => prevUser ? { ...prevUser, ...payload } : null);
  };
  
  const updateSettings = (payload: Partial<User['notifications'] | User['subscriptions']>, key: 'notifications' | 'subscriptions') => {
      if (!user) return;
      const userDocRef = doc(firestore, 'users', user.id);
      setDoc(userDocRef, { [key]: payload }, { merge: true });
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
