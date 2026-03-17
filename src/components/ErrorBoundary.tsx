'use client';

import React from 'react';
import { logClientError } from '@/firebase/error-logging';
import { Button } from './ui/button';
import { AlertTriangle } from 'lucide-react';
import type { User } from '@/context/user-context';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  user: User | null;
  pathname: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  loggingFailed: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, loggingFailed: false };
  }

  static getDerivedStateFromError(error: Error): Pick<ErrorBoundaryState, 'hasError' | 'error'> {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  async componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // You can also log the error to an error reporting service
    console.error("Uncaught error:", error, errorInfo);
    const loggingSuccess = await logClientError({
        error,
        componentStack: errorInfo.componentStack,
        user: this.props.user,
        pathname: this.props.pathname,
    });

    if (!loggingSuccess) {
        this.setState({ loggingFailed: true });
    }
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div className="flex h-screen w-full items-center justify-center bg-background p-4">
            <div className="max-w-md text-center">
                <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
                <h1 className="mt-4 text-2xl font-bold font-headline">Something went wrong</h1>
                <p className="mt-2 text-muted-foreground">
                    An unexpected error occurred. Please try refreshing the page or clicking the button below.
                </p>
                
                {this.state.loggingFailed && (
                     <div className="mt-4 text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                        <p className="font-bold">Logging Failure</p>
                        <p>The attempt to log this error to the database failed. This is likely due to a permissions issue. The security rules for the `client_errors` collection may not have been deployed correctly.</p>
                    </div>
                )}

                {this.state.error && (
                    <p className="mt-4 text-xs text-muted-foreground bg-muted p-2 rounded-md">
                        Error: {this.state.error?.message}
                    </p>
                )}

                <Button onClick={() => window.location.reload()} className="mt-6">
                    Refresh Page
                </Button>
            </div>
        </div>
      );
    }

    return this.props.children;
  }
}
