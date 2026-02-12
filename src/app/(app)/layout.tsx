
"use client";

import * as React from "react";
import Link from "next/link";
import { AppLogo } from "@/components/icons";
import { MainNav } from "@/components/layout/main-nav";
import { UserNav } from "@/components/layout/user-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { UserProvider, useUser } from "@/context/user-context";
import { useUser as useAuthHook } from "@/firebase";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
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
  const { user: authUser, isUserLoading: isAuthLoading } = useAuthHook();
  const { user: appUser, isLoading: isAppUserLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  const isLoading = isAuthLoading || isAppUserLoading;

  useEffect(() => {
    // Wait until all loading is finished before making any routing decisions.
    if (isLoading) {
      return;
    }

    // Case 1: No authenticated user found. Redirect to the login page.
    if (!authUser) {
      router.replace("/");
      return;
    }
    
    // After loading, we have the final user state (`appUser`). Now we can check the approval status.
    // Case 2: The user is authenticated but not approved. They should be on the pending page.
    if (!appUser.approved && pathname !== '/pending-approval') {
        router.replace('/pending-approval');
        return;
    }
    
    // Case 3: The user IS approved but somehow landed on the pending page. Move them to the dashboard.
    if (appUser.approved && pathname === '/pending-approval') {
        router.replace('/dashboard');
        return;
    }

  }, [isLoading, authUser, appUser, router, pathname]);

  // Show a loader if data is still loading, if there's no auth user (while redirecting),
  // or if the user is not approved and not on the one page they are allowed to see.
  if (isLoading || !authUser || (!appUser.approved && pathname !== '/pending-approval')) {
    return <FullPageLoader />;
  }
  
  // Special case for the pending-approval page, which doesn't need the full layout
  if (pathname === '/pending-approval') {
    return (
        <div className="flex min-h-screen items-center justify-center p-4 bg-muted/40">
            {children}
        </div>
    );
  }

  // If we've passed all checks, the user is loaded, authenticated, and approved.
  // Render the full application layout.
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
            {/* Can add breadcrumbs or search here */}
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

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <AppLayoutClient>{children}</AppLayoutClient>
    </UserProvider>
  );
}
