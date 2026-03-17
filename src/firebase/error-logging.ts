'use client';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import type { User } from '@/context/user-context';

export interface LogErrorOptions {
  error: Error;
  componentStack?: string | null;
  user?: User | null;
  pathname: string;
}

export async function logClientError(options: LogErrorOptions): Promise<boolean> {
  try {
    const { firestore } = initializeFirebase();
    if (!firestore) {
        console.error("Firestore not available to log client error.");
        return false;
    };

    await addDoc(collection(firestore, 'client_errors'), {
      message: options.error.message,
      stack: options.error.stack || null,
      componentStack: options.componentStack || null,
      userId: options.user?.id || 'anonymous',
      userEmail: options.user?.email || 'anonymous',
      pathname: options.pathname,
      timestamp: serverTimestamp(),
    });
    return true;
  } catch (loggingError) {
    // If logging to Firestore fails, log to console as a last resort.
    console.error("Failed to log client error to Firestore:", loggingError);
    console.error("Original error:", options.error);
    return false;
  }
}
