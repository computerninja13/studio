
"use client";

import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BookUser,
  CalendarDays,
  Newspaper,
  AlertTriangle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type Alert } from '@/context/residents-context';
import { useUser } from "@/context/user-context";
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import type { User } from '@/context/user-context';
import { useToast } from '@/hooks/use-toast';
import { logClientError } from '@/firebase/error-logging';

function DashboardSkeleton() {
    return (
      <div className="flex flex-1 rounded-lg border border-dashed shadow-sm p-4 lg:p-6 w-full">
        <div className="w-full space-y-6">
            <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
                <Skeleton className="h-28 rounded-lg" />
                <Skeleton className="h-28 rounded-lg" />
                <Skeleton className="h-28 rounded-lg" />
                <Skeleton className="h-28 rounded-lg" />
            </div>
            <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
                <Skeleton className="xl:col-span-2 h-80 rounded-lg" />
                 <Skeleton className="h-80 rounded-lg" />
            </div>
        </div>
      </div>
    );
}

function FullDashboardView({ stats, recentAlerts, user }: { stats: { residents: number; events: number; newsletters: number; alerts: number; }; recentAlerts: Alert[] | null; user: User | null; }) {
  const { toast } = useToast();

  const handleTestError = async () => {
    const testError = new Error("This is a direct test of the error logging system.");
    const success = await logClientError({
        error: testError,
        componentStack: "Directly triggered from Dashboard test button.",
        user: user,
        pathname: "/dashboard",
    });

    if (success) {
        toast({
            title: "Success: Error Logged",
            description: "The test error was successfully written to the database. Check the Admin panel.",
        });
    } else {
        toast({
            variant: "destructive",
            title: "Failure: Error Not Logged",
            description: "The write to the 'client_errors' collection was blocked. This is a Firestore security rules issue.",
        });
    }
  };

  const getAlertDate = (timestamp: any): string => {
    if (!timestamp) {
      return "Pending...";
    }
    // Most reliable: check for Firestore Timestamp object
    if (timestamp instanceof Timestamp) {
      return timestamp.toDate().toLocaleDateString();
    }
    // Fallback for object with toDate method (older SDK versions or different structures)
    if (timestamp && typeof timestamp.toDate === 'function') {
      return timestamp.toDate().toLocaleDateString();
    }
    // Fallback for string or number representation
    try {
      const date = new Date(timestamp);
      // Check if the created date is valid
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString();
      }
    } catch (e) {
      // The constructor failed, fall through to invalid
    }
    return "Invalid Date";
  };
  
  return (
      <div
        className="flex flex-1 rounded-lg border border-dashed shadow-sm"
      >
        <div className="flex flex-col gap-4 p-4 w-full">
            <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
            <Link href="/directory" className="block">
              <Card className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                      Households
                  </CardTitle>
                  <BookUser className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                  <div className="text-2xl font-bold">{stats.residents} Households</div>
                  <p className="text-xs text-muted-foreground">
                      Currently in the directory
                  </p>
                  </CardContent>
              </Card>
            </Link>
            <Link href="/events" className="block">
              <Card className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                      Upcoming Events
                  </CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                  <div className="text-2xl font-bold">{stats.events} Events</div>
                  <p className="text-xs text-muted-foreground">
                      Scheduled for this summer
                  </p>
                  </CardContent>
              </Card>
            </Link>
            <Link href="/newsletters" className="block">
              <Card className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Newsletters</CardTitle>
                  <Newspaper className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                  <div className="text-2xl font-bold">{stats.newsletters} Published</div>
                  <p className="text-xs text-muted-foreground">
                      Catch up on the latest news
                  </p>
                  </CardContent>
              </Card>
            </Link>
            <Link href="/alerts" className="block">
              <Card className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                  <div className="text-2xl font-bold">{stats.alerts} Alerts</div>
                  <p className="text-xs text-muted-foreground">
                      Currently active in the neighborhood
                  </p>
                  </CardContent>
              </Card>
            </Link>
            </div>
            <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
            <Card className="xl:col-span-2">
                <CardHeader className="flex flex-row items-center">
                <div className="grid gap-2">
                    <CardTitle>Recent Alerts</CardTitle>
                    <CardDescription>
                    The latest updates and announcements in your neighborhood.
                    </CardDescription>
                </div>
                <Button asChild size="sm" className="ml-auto gap-1">
                    <Link href="/alerts">
                    View All
                    <ArrowUpRight className="h-4 w-4" />
                    </Link>
                </Button>
                </CardHeader>
                <CardContent>
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Alert</TableHead>
                        <TableHead className="hidden sm:table-cell">Type</TableHead>
                        <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {recentAlerts && recentAlerts.length > 0 ? (
                      recentAlerts.map(alert => (
                        <TableRow key={alert.id}>
                            <TableCell>
                            <div className="font-medium">{alert.title}</div>
                            <div className="hidden text-sm text-muted-foreground md:inline">
                                by {alert.author}
                            </div>
                            </TableCell>
                            <TableCell className="hidden sm:table-cell">
                                <Badge className="text-xs" variant={alert.category === 'Announcement' ? 'default' : alert.category === 'Lost/Found Pet' ? 'destructive' : 'secondary'}>
                                    {alert.category}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right">{getAlertDate(alert.timestamp)}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={3} className="h-24 text-center">
                                {"No recent alerts."}
                            </TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive"/> Test Error Logging</CardTitle>
                    <CardDescription>Click the button below to test the client-side error logging system directly.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button
                        variant="destructive"
                        onClick={handleTestError}
                    >
                        Generate Test Error
                    </Button>
                </CardContent>
            </Card>
            </div>
        </div>
      </div>
  );
}

function DashboardContents() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoadingHook } = useUser();

    const residentsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'users'), where('approved', '==', true)) : null, 
        [firestore]
    );
    const { data: approvedUsers, isLoading: usersLoading } = useCollection<User>(residentsQuery);

    const eventsQuery = useMemoFirebase(() => 
        firestore ? collection(firestore, 'events') : null, 
        [firestore]
    );
    const { data: events, isLoading: eventsLoading } = useCollection(eventsQuery);

    const newslettersQuery = useMemoFirebase(() => 
        firestore ? collection(firestore, 'newsletters') : null, 
        [firestore]
    );
    const { data: newsletters, isLoading: newslettersLoading } = useCollection(newslettersQuery);

    const recentAlertsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'alerts'), where('approved', '==', true), orderBy("timestamp", "desc"), limit(5)) : null, 
        [firestore]
    );
    const { data: recentAlerts, isLoading: recentAlertsLoading } = useCollection<Alert>(recentAlertsQuery);

    const allAlertsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'alerts'), where('approved', '==', true)) : null,
        [firestore]
    );
    const { data: allAlerts, isLoading: allAlertsLoading } = useCollection<Alert>(allAlertsQuery);


    const stats = useMemo(() => {
        const householdCount = new Set((approvedUsers || []).map(u => u.address).filter(Boolean)).size;
        return {
            residents: householdCount,
            events: events?.length ?? 0,
            newsletters: newsletters?.length ?? 0,
            alerts: allAlerts?.length ?? 0,
        };
    }, [approvedUsers, events, newsletters, allAlerts]);
    
    const isDataLoading = usersLoading || eventsLoading || newslettersLoading || recentAlertsLoading || allAlertsLoading || isUserLoadingHook;

    if (isDataLoading) {
      return <DashboardSkeleton />;
    }

    return <FullDashboardView stats={stats} recentAlerts={recentAlerts} user={user} />;
}


export default function Dashboard() {
    const { user, isLoading } = useUser();

    if (isLoading) {
        return (
            <>
                <div className="flex items-center">
                    <h1 className="text-lg font-semibold md:text-2xl font-headline">Dashboard</h1>
                </div>
                <DashboardSkeleton />
            </>
        );
    }
    
    return (
        <>
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">Dashboard</h1>
            </div>
            <DashboardContents />
        </>
    );
}
