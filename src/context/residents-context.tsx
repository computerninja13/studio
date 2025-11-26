
"use client";

import React, { createContext, useContext, useReducer, ReactNode, useMemo } from "react";
import { residents as initialResidents, pendingApprovals as initialPendingApprovals } from "@/lib/data";

type Resident = {
  id: string;
  name: string;
  address: string;
  members: string[];
  contact: string;
  avatar: string;
};

type PendingApproval = {
    id: string;
    name: string;
    email: string;
    address: string;
    requestDate: string;
};

type ResidentsState = {
  residents: Resident[];
  pendingApprovals: PendingApproval[];
};

type Action = 
  | {
      type: "APPROVE_USER";
      payload: { id: string };
    }
  | {
      type: "DENY_USER";
      payload: { id: string };
    };

type Dispatch = (action: Action) => void;

const initialState: ResidentsState = {
  residents: initialResidents,
  pendingApprovals: initialPendingApprovals,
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
