
"use client";

import { PlaceHolderImages } from "@/lib/placeholder-images";
import React, { createContext, useContext, useReducer, ReactNode } from "react";

type NotificationSettings = {
  emailNotifications: boolean;
  pushNotifications: boolean;
  notificationFrequency: string;
};

type User = {
  name: string;
  email: string;
  phone: string;
  avatar: string | null;
  role: 'admin' | 'user';
  notifications: NotificationSettings;
};

type Action = 
  | {
      type: "update_user";
      payload: Partial<Omit<User, 'notifications'>>;
    }
  | {
      type: "update_notification_settings";
      payload: Partial<NotificationSettings>;
    };

type Dispatch = (action: Action) => void;

const initialUserAvatar = PlaceHolderImages.find((img) => img.id === "user-1");

const initialState: User = {
  name: "John Doe",
  email: "john.doe@example.com",
  phone: "123-456-7890",
  avatar: initialUserAvatar?.imageUrl || null,
  role: 'admin',
  notifications: {
    emailNotifications: true,
    pushNotifications: false,
    notificationFrequency: "immediately",
  },
};

const UserStateContext = createContext<User | undefined>(undefined);
const UserDispatchContext = createContext<Dispatch | undefined>(undefined);

function userReducer(state: User, action: Action): User {
  switch (action.type) {
    case "update_user":
      return { ...state, ...action.payload };
    case "update_notification_settings":
      return {
        ...state,
        notifications: {
          ...state.notifications,
          ...action.payload,
        },
      };
    default:
      throw new Error(`Unknown action type`);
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
