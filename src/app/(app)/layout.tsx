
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

  // Always show a loader while user data is being fetched.
  if (isLoading) {
    return <FullPageLoader />;
  }
  
  // If loading is finished, but we still don't have a user, it means they are not authenticated.
  if (!user) {
    router.replace('/');
    return <FullPageLoader />;
  }

  // After loading is complete, we can safely make routing decisions.
  if (typeof window !== 'undefined') {
    if (user.id === 'anonymous') {
      router.replace('/');
      return <FullPageLoader />; // Show loader during redirect
    }
    
    if (!user.approved && pathname !== '/pending-approval') {
      router.replace('/pending-approval');
      return <FullPageLoader />; // Show loader during redirect
    }
    
    if (user.approved && pathname === '/pending-approval') {
      router.replace('/dashboard');
      return <FullPageLoader />; // Show loader during redirect
    }
  }

  // Render a minimal layout for the pending approval page itself.
  if (pathname === '/pending-approval') {
    return (
        <div className="flex min-h-screen items-center justify-center p-4 bg-muted/40">
            {children}
        </div>
    );
  }
  
  // If all checks pass, render the full app layout.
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

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <AppLayoutClient>{children}</AppLayoutClient>
    </UserProvider>
  );
}
