"use client";

import * as React from "react";
import Link from "next/link";
import { AppLogo } from "@/components/icons";
import { MainNav } from "@/components/layout/main-nav";
import { UserNav } from "@/components/layout/user-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useUser } from "@/context/user-context";
import { useRouter, usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";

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
    // This is the single source of truth for routing logic for the protected app.
    // It will only run after the user's auth and profile status are fully resolved.
    if (isLoading) {
      return;
    }

    // Case 1: User is not logged in. Redirect to login, remembering where they wanted to go.
    if (!user) {
      router.replace(`/?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    // Case 2: User is logged in, but their account has not been approved yet.
    if (!user.approved) {
      // Redirect to the pending page, unless they are already there.
      if (pathname !== '/pending-approval') {
         router.replace('/pending-approval');
      }
    }
  }, [isLoading, user, pathname, router]);

  // --- RENDER LOGIC ---
  
  // The gatekeeper: only render the full app layout if we have a fully loaded,
  // authenticated, and approved user. Otherwise, show a loader.
  // The useEffect above will handle redirecting away from this state.
  if (isLoading || !user || !user.approved) {
    return <FullPageLoader />;
  }
  
  // By this point, we have a logged-in, approved user. We can safely render the app.
  return (
    <ErrorBoundary user={user} pathname={pathname}>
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
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation Menu</SheetTitle>
                  <SheetDescription>A list of links to navigate the application.</SheetDescription>
                </SheetHeader>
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
    </ErrorBoundary>
  );
}


export default function AppLayout({ children }: { children: React.ReactNode }) {
  // This layout now wraps all pages in the (app) group.
  // The UserProvider is in the root layout, so context is available here.
  return <AppLayoutClient>{children}</AppLayoutClient>;
}
