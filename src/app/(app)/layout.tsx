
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
import { useDoc, useFirebase, useMemoFirebase } from "@/firebase";
import type { Resident } from "@/context/residents-context";
import { doc } from "firebase/firestore";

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
  const { user, isLoading: isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const pathname = usePathname();

  // This layout is now the gatekeeper. It fetches the resident document itself.
  const residentDocRef = useMemoFirebase(() => {
    if (!user?.id || !firestore) return null;
    return doc(firestore, 'residents', user.id);
  }, [user?.id, firestore]);

  const { data: residentData, isLoading: isResidentLoading } = useDoc<Resident>(residentDocRef);

  // The overall loading state depends on the user identity AND their resident status.
  const isLoading = isUserLoading || isResidentLoading;
  
  React.useEffect(() => {
    // Wait until all authentication and authorization data has been loaded.
    if (isLoading) {
      return; 
    }

    const isPendingPage = pathname === '/pending-approval';
    const isApproved = residentData?.approved === true;

    if (!user || user.id === 'anonymous') {
      // If there's no authenticated user at all, send them to the public login page.
      router.replace('/');
    } else if (!isApproved && !isPendingPage) {
      // If the user is logged in but NOT approved, they must be on the pending page.
      router.replace('/pending-approval');
    } else if (isApproved && isPendingPage) {
      // If an approved user somehow lands on the pending page, send them to the dashboard.
      router.replace('/dashboard');
    }
  }, [isLoading, user, residentData, pathname, router]);

  // --- RENDER LOGIC ---
  // This logic is now conservative. It only shows content when it's certain the user
  // should be there. In all other cases, it shows a loader while the useEffect handles redirection.

  // 1. While any data is loading, always show a full page loader.
  if (isLoading) {
    return <FullPageLoader />;
  }

  const isPendingPage = pathname === '/pending-approval';
  const isApproved = residentData?.approved === true;

  // 2. If user is approved AND they are on a valid, protected page, show the full app.
  if (user && isApproved && !isPendingPage) {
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

  // 3. If user is not approved AND they are on the correct pending page, show that page.
  if (user && !isApproved && isPendingPage) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 bg-muted/40">
        {children}
      </div>
    );
  }
  
  // 4. For all other cases (e.g., login transition, redirecting),
  // show a loader to prevent any content flash. The useEffect is handling the redirect.
  return <FullPageLoader />;
}


export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
      <AppLayoutClient>{children}</AppLayoutClient>
  );
}
