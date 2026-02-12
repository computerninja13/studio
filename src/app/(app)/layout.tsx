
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
    // This effect handles redirects, but only *after* all loading is complete.
    if (isLoading) {
      return; // Do nothing while data is loading. This is the key fix.
    }

    // After loading, if there's no authenticated user, they must go to the login page.
    if (!authUser) {
      router.replace("/");
      return;
    }
    
    // After loading, if the user is authenticated but not approved,
    // and they are not on the one page they are allowed to see, send them there.
    if (!appUser.approved && pathname !== '/pending-approval') {
        router.replace('/pending-approval');
        return;
    }
    
    // After loading, if the user IS approved but somehow landed on the pending page,
    // they should be on the dashboard.
    if (appUser.approved && pathname === '/pending-approval') {
        router.replace('/dashboard');
        return;
    }

  }, [isLoading, authUser, appUser.approved, router, pathname]);


  // RENDER LOGIC:
  // The render logic is now much simpler. Its only job is to show a loader
  // while the `useEffect` above waits for data and decides where to route the user.

  // 1. If we are in a loading state, always show the loader.
  if (isLoading) {
    return <FullPageLoader />;
  }

  // 2. If loading is finished but there's no authenticated user, the useEffect is about to
  // redirect. Show a loader to prevent a flash of the wrong content.
  if (!authUser) {
    return <FullPageLoader />;
  }
  
  // 3. Special case for the pending-approval page itself, which has a minimal layout.
  if (pathname === '/pending-approval') {
    // If the user isn't approved, it's correct to show this page.
    // If they *are* approved, the useEffect above will redirect them away shortly.
    return (
        <div className="flex min-h-screen items-center justify-center p-4 bg-muted/40">
            {children}
        </div>
    );
  }
  
  // 4. If we've passed all the checks and the user isn't approved yet, they'll be redirected
  // by the useEffect. To prevent a flash of the main layout, we'll show the loader.
  if (!appUser.approved) {
      return <FullPageLoader />;
  }

  // 5. If we've passed all the checks, it means the user is loaded, authenticated,
  // and approved to be on the current page. Render the full application layout.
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
