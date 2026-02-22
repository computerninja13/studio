"use client";

import * as React from "react";
import Link from "next/link";
import { AppLogo } from "@/components/icons";
import { MainNav } from "@/components/layout/main-nav";
import { UserNav } from "@/components/layout/user-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useUser } from "@/context/user-context";
import { useRouter, usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";

function FullPageLoader() {
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-sidebar md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Skeleton className="h-6 w-3/4" />
          </div>
          <div className="flex-1 p-2 space-y-2 lg:px-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <Skeleton className="h-9 w-9 rounded-md shrink-0 md:hidden" />
          <div className="w-full flex-1"></div>
          <Skeleton className="h-9 w-9 rounded-full" />
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          <Skeleton className="h-8 w-48" />
          <div className="flex-1 rounded-lg border border-dashed">
            {/* Empty state for loading */}
          </div>
        </main>
      </div>
    </div>
  );
}

function AppLayoutClient({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    // Wait until loading is fully complete before making any routing decisions.
    if (isLoading) {
      return;
    }

    const isAuthPage = pathname === '/' || pathname === '/signup' || pathname === '/forgot-password';

    // Handle logged out users
    if (!user) {
      if (!isAuthPage) {
        // If no user and we're not on an auth page, go to login, but preserve the
        // path they were trying to access.
        router.replace(`/?redirect=${encodeURIComponent(pathname)}`);
      }
      return; // Stop processing for logged out users
    }

    // From here, we know a 'user' object exists.

    // Handle users pending approval
    if (!user.approved) {
      if (pathname !== '/pending-approval') {
        router.replace('/pending-approval');
      }
    }
    // Handle approved users who land on the wrong pages
    else { // user.approved is true
      const isOnPendingPage = pathname === '/pending-approval';
      if (isOnPendingPage || isAuthPage) {
        // If an approved user lands on an auth page or the pending page,
        // they should always be sent to the dashboard.
        router.replace('/dashboard');
      }
    }
  }, [isLoading, user, pathname, router]);

  // --- RENDER LOGIC ---
  if (isLoading) {
    return <FullPageLoader />;
  }
  
  // Render the full app layout for an approved user.
  if (user && user.approved) {
    return (
      <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
        <div className="hidden border-r bg-sidebar md:block">
          <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
              <Link href="/" className="flex items-center gap-2 font-semibold text-sidebar-foreground">
                <AppLogo className="h-6 w-6" />
                <span className="">Silver Lake Portal</span>
              </Link>
            </div>
            <div className="flex-1">
              <MainNav />
            </div>
          </div>
        </div>
        <div className="flex flex-col">
          <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex flex-col bg-sidebar text-sidebar-foreground p-0">
                <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                  <Link href="/" className="flex items-center gap-2 font-semibold">
                    <AppLogo className="h-6 w-6" />
                    <span className="">Silver Lake Portal</span>
                  </Link>
                </div>
                <MainNav />
              </SheetContent>
            </Sheet>
            <div className="w-full flex-1">
            </div>
            <UserNav />
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
            {children}
          </main>
        </div>
      </div>
    );
  }

  // Render a minimal layout for the pending approval page.
  if (user && !user.approved && pathname === '/pending-approval') {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-muted/40">
        {children}
      </div>
    );
  }
  
  // Render the auth pages (login, signup) for a logged-out user.
  const isAuthPage = pathname === '/' || pathname === '/signup' || pathname === '/forgot-password';
  if (!user && isAuthPage) {
      return <>{children}</>;
  }
  
  // Fallback to the full page loader if none of the above conditions are met.
  return <FullPageLoader />;
}


export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
      <AppLayoutClient>{children}</AppLayoutClient>
  );
}
