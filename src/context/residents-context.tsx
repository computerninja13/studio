
"use client";

import React, { createContext, useContext, useReducer, ReactNode, useMemo } from "react";
import { residents as initialResidents, pendingApprovals as initialPendingApprovals, alerts as initialAlerts, rulesAndTips as initialRulesAndTips } from "@/lib/data";
import { format } from "date-fns";

export type Resident = {
  id: string;
  name: string;
  address: string;
  members: string[];
  contact: string;
  avatar: string;
};

export type PendingApproval = {
    id: string;
    name: string;
    email: string;
    address: string;
    requestDate: string;
};

export type Alert = {
    id: string;
    category: string;
    title: string;
    timestamp: string;
    author: string;
    description: string;
    image?: string | null;
    imageHint?: string;
};

export type PendingAlert = {
    id: string;
    title: string;
    category: string;
    description: string;
    author: string;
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

type ResidentsState = {
  residents: Resident[];
  pendingApprovals: PendingApproval[];
  alerts: Alert[];
  pendingAlerts: PendingAlert[];
  rulesAndTips: RuleAndTip[];
};

type Action = 
  | { type: "APPROVE_USER"; payload: { id: string }; }
  | { type: "DENY_USER"; payload: { id: string }; }
  | { type: "ADD_PENDING_ALERT"; payload: PendingAlert; }
  | { type: "APPROVE_ALERT"; payload: { id: string }; }
  | { type: "DENY_ALERT"; payload: { id: string }; }
  | { type: "ADD_RULE"; payload: RuleAndTip }
  | { type: "UPDATE_RULE"; payload: RuleAndTip }
  | { type: "DELETE_RULE"; payload: { id: string } };

type Dispatch = (action: Action) => void;

const initialState: ResidentsState = {
  residents: initialResidents,
  pendingApprovals: initialPendingApprovals,
  alerts: initialAlerts,
  pendingAlerts: [],
  rulesAndTips: initialRulesAndTips,
};

const ResidentsStateContext = createContext<ResidentsState | undefined>(undefined);
const ResidentsDispatchContext = createContext<Dispatch | undefined>(undefined);

function residentsReducer(state: ResidentsState, action: Action): ResidentsState {
  switch (action.type) {
    case "APPROVE_USER": {
      const userToApprove = state.pendingApprovals.find(p => p.id === action.payload.id);
      if (!userToApprove) return state;

      const newResident: Resident = {
          id: `res-${new Date().getTime()}`, // simple unique id
          name: userToApprove.name,
          address: userToApprove.address,
          members: [userToApprove.name],
          contact: userToApprove.email,
          avatar: `https://picsum.photos/seed/${userToApprove.id}/100/100`,
      };

      return {
        ...state,
        residents: [...state.residents, newResident],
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
    default:
      return state;
  }
}

export function ResidentsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(residentsReducer, initialState);

  const contextValue = useMemo(() => {
    return state;
  }, [state]);

  return (
    <ResidentsStateContext.Provider value={contextValue}>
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

    