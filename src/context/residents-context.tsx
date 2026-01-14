
"use client";

import React, { createContext, useContext, useReducer, ReactNode, useMemo } from "react";
import { format } from "date-fns";
import * as data from '@/lib/data';

export type ResidentMember = {
    name: string;
    email: string;
    phone?: string;
    role: 'admin' | 'user';
    avatar: string;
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
  addresses: string[];
  boardMembers: BoardMember[];
};

type Action = 
  | { type: "SET_INITIAL_DATA"; payload: Omit<ResidentsState, 'pendingApprovals' | 'pendingAlerts'> }
  | { type: "ADD_PENDING_APPROVAL"; payload: PendingApproval }
  | { type: "APPROVE_USER"; payload: { id: string }; }
  | { type: "DENY_USER"; payload: { id: string }; }
  | { type: "ADD_PENDING_ALERT"; payload: PendingAlert; }
  | { type: "APPROVE_ALERT"; payload: { id: string }; }
  | { type: "DENY_ALERT"; payload: { id: string }; }
  | { type: "DELETE_ALERT"; payload: { id: string }; }
  | { type: "ADD_RULE"; payload: RuleAndTip }
  | { type: "UPDATE_RULE"; payload: RuleAndTip }
  | { type: "DELETE_RULE"; payload: { id: string } }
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
  switch (action.type) {
    case "SET_INITIAL_DATA":
        return {
            ...state,
            residents: sortResidentsByAddress(action.payload.residents),
            alerts: action.payload.alerts,
            rulesAndTips: action.payload.rulesAndTips,
            addresses: action.payload.addresses,
            boardMembers: action.payload.boardMembers
        };
    case "ADD_PENDING_APPROVAL":
        return {
            ...state,
            pendingApprovals: [action.payload, ...state.pendingApprovals],
        };
    case "APPROVE_USER": {
        const userToApprove = state.pendingApprovals.find(p => p.id === action.payload.id);
        if (!userToApprove) return state;

        const existingResident = state.residents.find(r => r.address === userToApprove.address);

        let updatedResidents;
        const newMemberId = `member-${new Date().getTime()}`;
        const newMember: ResidentMember = { 
            name: userToApprove.name, 
            email: userToApprove.email,
            phone: userToApprove.phone,
            role: 'user',
            avatar: `https://picsum.photos/seed/${newMemberId}/100/100`,
        };

        if (existingResident) {
            // Add member to existing household
            updatedResidents = state.residents.map(r => {
                if (r.address === userToApprove.address) {
                    return {
                        ...r,
                        members: [...r.members, newMember].sort((a,b) => a.name.localeCompare(b.name)),
                    };
                }
                return r;
            });
        } else {
            // Create a new household
            const newId = `res-${new Date().getTime()}`;
            const newResident: Resident = {
                id: newId,
                address: userToApprove.address,
                members: [newMember],
            };
            updatedResidents = [...state.residents, newResident];
        }

        return {
            ...state,
            residents: sortResidentsByAddress(updatedResidents),
            pendingApprovals: state.pendingApprovals.filter(p => p.id !== action.payload.id),
        };
    }
    case "DENY_USER":
      return {
        ...state,
        pendingApprovals: state.pendingApprovals.filter(p => p.id !== action.payload.id),
      };
    case "ADD_PENDING_ALERT":
        return {
            ...state,
            pendingAlerts: [...state.pendingAlerts, action.payload],
        };
    case "APPROVE_ALERT": {
        const alertToApprove = state.pendingAlerts.find(a => a.id === action.payload.id);
        if (!alertToApprove) return state;

        const newAlert: Alert = {
            id: `alert-${new Date().getTime()}`,
            timestamp: format(new Date(), "PP"),
            ...alertToApprove,
            authorId: alertToApprove.authorId,
            authorEmail: alertToApprove.authorEmail,
            authorPhone: alertToApprove.authorPhone,
        };
        
        return {
            ...state,
            alerts: [newAlert, ...state.alerts],
            pendingAlerts: state.pendingAlerts.filter(a => a.id !== action.payload.id),
        };
    }
    case "DENY_ALERT":
        return {
            ...state,
            pendingAlerts: state.pendingAlerts.filter(a => a.id !== action.payload.id),
        };
    case "DELETE_ALERT":
        return {
            ...state,
            alerts: state.alerts.filter(a => a.id !== action.payload.id),
        };
    case "ADD_RULE":
      return {
        ...state,
        rulesAndTips: [action.payload, ...state.rulesAndTips],
      };
    case "UPDATE_RULE":
      return {
        ...state,
        rulesAndTips: state.rulesAndTips.map(rule => 
          rule.id === action.payload.id ? action.payload : rule
        ),
      };
    case "DELETE_RULE":
      return {
        ...state,
        rulesAndTips: state.rulesAndTips.filter(r => r.id !== action.payload.id),
      };
    case "ADD_ADDRESS":
        if (state.addresses.includes(action.payload.address)) {
            return state; // Prevent duplicates
        }
        return {
            ...state,
            addresses: [...state.addresses, action.payload.address].sort(),
        };
    case "ADD_ADDRESSES": {
        const uniqueNewAddresses = [...new Set(action.payload.addresses)];
        const newAddresses = uniqueNewAddresses.filter(
            (addr) => !state.addresses.includes(addr)
        );
        if (newAddresses.length === 0) {
            return state;
        }
        return {
            ...state,
            addresses: [...state.addresses, ...newAddresses].sort(),
        };
    }
    case "DELETE_ADDRESS":
        return {
            ...state,
            addresses: state.addresses.filter(addr => addr !== action.payload.address),
        };
    case "ADD_BOARD_MEMBER":
        // Prevent adding a resident who is already a board member
        if (state.boardMembers.some(m => m.residentId === action.payload.residentId)) {
            return state;
        }
        return {
            ...state,
            boardMembers: [...state.boardMembers, action.payload],
        };
    case "UPDATE_BOARD_MEMBER":
        return {
            ...state,
            boardMembers: state.boardMembers.map(member =>
                member.residentId === action.payload.residentId ? action.payload : member
            ),
        };
    case "DELETE_BOARD_MEMBER":
        return {
            ...state,
            boardMembers: state.boardMembers.filter(m => m.residentId !== action.payload.residentId),
        };
    case "UPDATE_MEMBER_ROLE": {
        const { residentId, memberName, role } = action.payload;
        return {
            ...state,
            residents: state.residents.map(resident => {
                if (resident.id === residentId) {
                    return {
                        ...resident,
                        members: resident.members.map(member => 
                            member.name === memberName ? { ...member, role } : member
                        )
                    };
                }
                return resident;
            })
        };
    }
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
    addresses: [],
    boardMembers: [],
};

export function ResidentsProvider({ 
    children, 
    initialResidents,
    initialPendingApprovals,
    initialAlerts,
    initialRules,
    initialAddresses,
    initialBoardMembers,
}: { 
    children: ReactNode,
    initialResidents: Resident[],
    initialPendingApprovals: PendingApproval[],
    initialAlerts: Omit<Alert, 'timestamp'>[],
    initialRules: RuleAndTip[],
    initialAddresses: string[],
    initialBoardMembers: BoardMember[],
}) {
    const [state, dispatch] = useReducer(residentsReducer, {
        ...initialState,
        residents: sortResidentsByAddress(initialResidents),
        pendingApprovals: initialPendingApprovals,
        alerts: initialAlerts.map(a => ({...a, timestamp: format(new Date(), "PP")})),
        pendingAlerts: [], // Start with no pending alerts from mock
        rulesAndTips: initialRules,
        addresses: initialAddresses.sort(),
        boardMembers: initialBoardMembers,
    });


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
