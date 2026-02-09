
"use client";

import React, { createContext, useContext, useReducer, ReactNode, useMemo } from "react";
import { format } from "date-fns";

// NOTE: This context is now using an empty initial state as we transition to Firebase.
// The pages using this will show no data until they are migrated to use Firestore hooks.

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
  members: ResidentMember[];
};

export type PendingApproval = {
    id: string;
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
    pdfUrl?: string;
};

export type Newsletter = {
    id: string;
    name: string;
    publishedDate: string;
    pdfUrl?: string;
    pdf?: File | null;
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
  residents: Resident[];
  pendingApprovals: PendingApproval[];
  alerts: Alert[];
  pendingAlerts: PendingAlert[];
  rulesAndTips: RuleAndTip[];
  newsletters: Newsletter[];
  events: Event[];
  addresses: string[];
  boardMembers: BoardMember[];
};

type Action = 
  | { type: "ADD_PENDING_APPROVAL"; payload: PendingApproval }
  | { type: "APPROVE_USER"; payload: { id: string }; }
  | { type: "DENY_USER"; payload: { id: string }; }
  | { type: "DELETE_RESIDENT"; payload: { id: string }; }
  | { type: "DELETE_MEMBER_FROM_HOUSEHOLD"; payload: { residentId: string; memberEmail: string; } }
  | { type: "ADD_PENDING_ALERT"; payload: PendingAlert; }
  | { type: "APPROVE_ALERT"; payload: { id: string }; }
  | { type: "DENY_ALERT"; payload: { id: string }; }
  | { type: "DELETE_ALERT"; payload: { id: string }; }
  | { type: "ADD_RULE"; payload: RuleAndTip }
  | { type: "UPDATE_RULE"; payload: RuleAndTip }
  | { type: "DELETE_RULE"; payload: { id: string } }
  | { type: "ADD_NEWSLETTER"; payload: Newsletter }
  | { type: "UPDATE_NEWSLETTER"; payload: Newsletter }
  | { type: "DELETE_NEWSLETTER"; payload: { id: string } }
  | { type: "ADD_EVENT"; payload: Event }
  | { type: "UPDATE_EVENT"; payload: Event }
  | { type: "DELETE_EVENT"; payload: { id: string } }
  | { type: "ADD_ADDRESS"; payload: { address: string } }
  | { type: "ADD_ADDRESSES"; payload: { addresses: string[] } }
  | { type: "DELETE_ADDRESS"; payload: { address: string } }
  | { type: "ADD_BOARD_MEMBER"; payload: BoardMember }
  | { type: "UPDATE_BOARD_MEMBER"; payload: BoardMember }
  | { type: "DELETE_BOARD_MEMBER"; payload: { residentId: string } }
  | { type: "UPDATE_MEMBER_ROLE", payload: { residentId: string, memberName: string, role: 'admin' | 'user' }};

type Dispatch = (action: Action) => void;

const ResidentsStateContext = createContext<ResidentsState | undefined>(undefined);
const ResidentsDispatchContext = createContext<Dispatch | undefined>(undefined);

const sortResidentsByAddress = (residents: Resident[]) => {
    const getStreetInfo = (address: string) => {
        const match = address.match(/^(\d+)\s+(.*)$/);
        if (!match) return { number: Infinity, street: address.toLowerCase() };
        const streetName = match[2].toLowerCase();
        const houseNumber = parseInt(match[1], 10);
        return { number: houseNumber, street: streetName };
    };

    return [...residents].sort((a, b) => {
        const aInfo = getStreetInfo(a.address);
        const bInfo = getStreetInfo(b.address);

        if (aInfo.street < bInfo.street) return -1;
        if (aInfo.street > bInfo.street) return 1;
        if (aInfo.number < bInfo.number) return -1;
        if (aInfo.number > bInfo.number) return 1;
        return 0;
    });
};

function residentsReducer(state: ResidentsState, action: Action): ResidentsState {
  // All reducer logic is now a no-op as we move to Firebase.
  // This will be removed in a future step.
  switch (action.type) {
    default:
      return state;
  }
}

const initialState: ResidentsState = {
    residents: [],
    pendingApprovals: [],
    alerts: [],
    pendingAlerts: [],
    rulesAndTips: [],
    newsletters: [],
    events: [],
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
