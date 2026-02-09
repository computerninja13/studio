
"use client";

import React, { createContext, useContext, useReducer, ReactNode } from "react";

// NOTE: This context is deprecated and being phased out.
// Data is now being fetched directly from Firebase in components.

export type ResidentMember = {
    name: string;
    email: string;
    phone?: string;
    role: 'admin' | 'user';
    avatar: string;
    subscriptions: {
        newsletters: boolean;
        events: boolean;
        alerts: boolean;
    }
};

export type Resident = {
  id: string;
  address: string;
  userId: string;
  approved: boolean;
};

export type PendingApproval = {
    id: string;
    userId: string;
    name: string;
    email: string;
    phone?: string;
    address: string;
    requestDate: string;
};

export type Alert = {
    id: string;
    authorId: string;
    author: string;
    authorEmail?: string;
    authorPhone?: string;
    category: string;
    title: string;
    timestamp: string;
    description: string;
    image?: string | null;
    imageHint?: string;
};

export type PendingAlert = {
    id: string;
    authorId: string;
    author: string;
    authorEmail?: string;
    authorPhone?: string;
    title: string;
    category: string;
    description: string;
    image?: string | null;
    imageHint?: string;
};

export type RuleAndTip = {
    id: string;
    title: string;
    description: string;
    image?: string | null;
    imageHint?: string;
};

export type Newsletter = {
    id: string;
    name: string;
    publishedDate: string;
    pdfUrl: string;
};

export type Event = {
    id: string;
    title: string;
    description: string;
    date: string;
    time: string;
    location: string;
    image?: string | null;
    imageHint?: string;
};

export type BoardMember = {
    residentId: string;
    primaryMember: string;
    district: string;
    responsibilities: string[];
};

type ResidentsState = {
  // These are now empty as data is fetched from Firestore directly.
  residents: [];
  addresses: [];
  boardMembers: [];
};

type Action = { type: string; payload?: any };

type Dispatch = (action: Action) => void;

const ResidentsStateContext = createContext<ResidentsState | undefined>(undefined);
const ResidentsDispatchContext = createContext<Dispatch | undefined>(undefined);

function residentsReducer(state: ResidentsState, action: Action): ResidentsState {
  // All reducer logic is now a no-op as we move to Firebase.
  return state;
}

const initialState: ResidentsState = {
    residents: [],
    addresses: [],
    boardMembers: [],
};

export function ResidentsProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(residentsReducer, initialState);

  return (
    <ResidentsStateContext.Provider value={state}>
      <ResidentsDispatchContext.Provider value={dispatch}>
        {children}
      </ResidentsDispatchContext.Provider>
    </ResidentsStateContext.Provider>
  );
}

export function useResidents() {
  const context = useContext(ResidentsStateContext);
  if (context === undefined) {
    throw new Error("useResidents must be used within a ResidentsProvider");
  }
  return context;
}

export function useResidentsDispatch() {
  const context = useContext(ResidentsDispatchContext);
  if (context === undefined) {
    throw new Error("useResidentsDispatch must be used within a ResidentsProvider");
  }
  return context;
}

    