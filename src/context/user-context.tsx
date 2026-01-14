
"use client";

import React, { createContext, useContext, useReducer, ReactNode } from "react";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const initialUserAvatar = PlaceHolderImages.find(img => img.id === 'user-1');

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: 'admin' | 'user';
  phone?: string;
  notifications: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    notificationFrequency: 'immediately' | 'daily' | 'weekly' | 'never';
  };
  subscriptions: {
    newsletters: boolean;
    events: boolean;
    alerts: boolean;
  }
};

type Action = 
    | { type: 'update_profile', payload: { name: string, email: string, phone: string, avatar: string | null } }
    | { type: 'update_notification_settings', payload: Partial<User['notifications']> }
    | { type: 'update_subscription_settings', payload: Partial<User['subscriptions']> };

type Dispatch = (action: Action) => void;

const initialState: User = {
  id: "user-99",
  name: "John Doe",
  email: "john.doe@example.com",
  avatar: initialUserAvatar?.imageUrl || null,
  role: 'admin',
  phone: '555-555-5555',
  notifications: {
    emailNotifications: true,
    pushNotifications: false,
    notificationFrequency: "immediately",
  },
  subscriptions: {
    newsletters: true,
    events: true,
    alerts: true,
  }
};

const UserStateContext = createContext<User | undefined>(undefined);
const UserDispatchContext = createContext<Dispatch | undefined>(undefined);

function userReducer(state: User, action: Action): User {
  switch (action.type) {
    case 'update_profile':
        return {
            ...state,
            ...action.payload
        }
    case "update_notification_settings":
        return {
            ...state,
            notifications: {
                ...state.notifications,
                ...action.payload
            }
        }
    case "update_subscription_settings":
        return {
            ...state,
            subscriptions: {
                ...state.subscriptions,
                ...action.payload
            }
        }
    default:
      return state;
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(userReducer, initialState);
  return (
    <UserStateContext.Provider value={state}>
      <UserDispatchContext.Provider value={dispatch}>
        {children}
      </UserDispatchContext.Provider>
    </UserStateContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserStateContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}

export function useUserDispatch() {
  const context = useContext(UserDispatchContext);
  if (context === undefined) {
    throw new Error("useUserDispatch must be used within a UserProvider");
  }
  return context;
}

    