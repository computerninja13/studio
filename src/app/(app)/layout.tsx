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
    // We can't make routing decisions until the user's auth state is resolved.
    if (isLoading) {
      return;
    }

    // If loading is finished and there's no user, or they are anonymous,
    // they should be on the login page.
    if (!user || user.id === 'anonymous') {
      router.replace('/');
      return;
    }

    const isPendingPage = pathname === '/pending-approval';

    // If a user is not approved, they should only be on the pending approval page.
    if (!user.approved && !isPendingPage) {
      router.replace('/pending-approval');
      return;
    }

    // If a user IS approved but somehow lands on the pending page, get them out.
    if (user.approved && isPendingPage) {
      router.replace('/dashboard');
      return;
    }
  }, [isLoading, user, pathname, router]);

  // Always show a loader while auth state is resolving.
  // This prevents content flashing and ensures routing logic in useEffect has the correct user state.
  if (isLoading) {
    return <FullPageLoader />;
  }

  // If user is not yet available after loading (which means a redirect is in progress),
  // continue showing the loader to prevent rendering children of a route the user shouldn't see.
  if (!user) {
    return <FullPageLoader />;
  }

  // If we are on the pending approval page, render a minimal layout.
  // The useEffect above ensures only unapproved users can be here.
  if (pathname === '/pending-approval') {
    return (
        <div className="flex min-h-screen items-center justify-center p-4 bg-muted/40">
            {children}
        </div>
    );
  }
  
  // If the user is approved and we're not on the pending page, render the full app layout.
  if (user.approved) {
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

  // As a final fallback, show the loader. This can happen during the brief
  // moment between a state update and the completion of a redirect.
  return <FullPageLoader />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
      <AppLayoutClient>{children}</AppLayoutClient>
  );
}
