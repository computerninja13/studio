

// This file contains shared data type definitions for the application.
// It was previously a React Context provider but has been deprecated
// in favor of direct Firebase queries in components.
import type { Timestamp } from 'firebase/firestore';

export type Alert = {
    id: string;
    authorId: string;
    author: string;
    authorEmail?: string;
    authorPhone?: string;
    category: string;
    title: string;
    timestamp: any;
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
    description:.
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

export type ManualMember = {
    id: string;
    name: string;
    address: string;
    email?: string;
    phone?: string;
    avatar?: string;
    createdAt: any; // Changed to any to handle strings from manual entry or Timestamps
}
