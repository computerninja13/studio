
"use client";

import React, { createContext, useContext, useReducer, ReactNode } from "react";

// NOTE: This context is deprecated and being phased out.
// Data is now being fetched directly from Firebase in components.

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
    approved: boolean;
};

export type PendingAlert = Alert;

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
    userId: string;
    primaryMember: string;
    district: string;
    responsibilities: string[];
};

// All state is now derived from Firestore hooks in components.
type ResidentsState = {};
type Action = { type: string; payload?: any };
type Dispatch = (action: Action) => void;

const ResidentsStateContext = createContext<ResidentsState | undefined>(undefined);
const ResidentsDispatchContext = createContext<Dispatch | undefined>(undefined);

function residentsReducer(state: ResidentsState, action: Action): ResidentsState {
  return state;
}

const initialState: ResidentsState = {};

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
