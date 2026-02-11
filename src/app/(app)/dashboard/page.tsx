
"use client";

import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BookUser,
  CalendarDays,
  Newspaper,
  Shield,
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
import { useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { collection, query, where, orderBy, limit, doc, writeBatch, getDocs } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';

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
            </div>
        </div>
      </div>
    );
}

function FullDashboardView({ stats, recentAlerts }: { stats: { residents: number; events: number; newsletters: number; alerts: number; }; recentAlerts: Alert[] | null; }) {
  return (
      <div
        className="flex flex-1 rounded-lg border border-dashed shadow-sm"
      >
        <div className="flex flex-col gap-4 p-4 w-full">
            <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                    Residents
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
            <Card>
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
            <Card>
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
            <Card>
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
                            <TableCell className="text-right">{new Date(alert.timestamp).toLocaleDateString()}</TableCell>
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
            </div>
        </div>
      </div>
  );
}

function SuperAdminApprovalView() {
    const { user } = useUser();
    const { firestore } = useFirebase();
    const { toast } = useToast();

    const handlePrepareAccount = () => {
        if (!firestore || !user || user.id === 'anonymous') {
            toast({ title: "Error", description: "Could not prepare account. User not found.", variant: "destructive" });
            return;
        }
    
        const batch = writeBatch(firestore);
        const userDocRef = doc(firestore, 'users', user.id);
        const residentRef = doc(firestore, 'residents', user.id);
        const address = `1 Super Admin Way`;
        const addressRef = doc(firestore, 'addresses', address);

        const userData = { role: 'admin' };
        const residentData = {
            id: user.id,
            address: address,
            approved: true,
            userId: user.id,
            email: user.email,
            name: user.name || 'Admin',
            requestDate: new Date().toISOString(),
        };

        batch.set(addressRef, {}, { merge: true });
        batch.set(userDocRef, userData, { merge: true });
        batch.set(residentRef, residentData, { merge: true });
        
        batch.commit()
          .then(() => {
            toast({
                title: "Super Admin Account Created!",
                description: "Your account is now a fully approved administrator. The page will now reload.",
            });
            setTimeout(() => window.location.reload(), 1000);
          })
          .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
              path: 'BATCH_WRITE',
              operation: 'write',
              requestResourceData: { 
                  note: "A batch write failed. One of the following operations was denied.",
                  operations: [
                    { path: addressRef.path, data: {} },
                    { path: userDocRef.path, data: userData },
                    { path: residentRef.path, data: residentData },
                  ]
              },
            });
            errorEmitter.emit('permission-error', permissionError);
          });
    };

    return (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
            <div className="flex flex-col items-center gap-2 text-center p-4 max-w-lg mx-auto">
                <Shield className="h-12 w-12 text-primary" />
                <h3 className="text-2xl font-bold tracking-tight font-headline">
                    Final Admin Setup
                </h3>
                <p className="text-muted-foreground">
                   To complete the setup, click the button below to provision your account as the Super Admin. This is a one-time action.
                </p>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                    <Button onClick={handlePrepareAccount}>Prepare My Admin Account</Button>
                </div>
                 <p className="text-xs text-muted-foreground mt-4 max-w-sm">
                   Clicking this button will create the necessary user and resident records with full administrative privileges and an 'approved' status, bypassing the standard approval queue.
                </p>
            </div>
        </div>
    );
}

function PendingApprovalView() {
    const { user } = useUser();

    return (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
            <div className="flex flex-col items-center gap-2 text-center p-4 max-w-lg mx-auto">
                <h3 className="text-2xl font-bold tracking-tight font-headline">
                    Welcome, {user.name || 'User'}!
                </h3>
                <p className="text-muted-foreground">
                    Your account is pending approval. Once an administrator approves your request, you will have full access to the portal.
                </p>
            </div>
        </div>
    );
}

function DashboardContents() {
    const { firestore } = useFirebase();

    const recentAlertsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'alerts'), where('approved', '==', true), orderBy('timestamp', 'desc'), limit(3)) : null
    , [firestore]);

    const allAlertsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'alerts'), where('approved', '==', true)) : null
    , [firestore]);
  
    const newslettersQuery = useMemoFirebase(() => 
        firestore ? collection(firestore, 'newsletters') : null
    , [firestore]);

    const eventsQuery = useMemoFirebase(() => 
        firestore ? collection(firestore, 'events') : null
    , [firestore]);
  
    const residentsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'residents'), where('approved', '==', true)) : null
    , [firestore]);

    const { data: recentAlerts, isLoading: recentAlertsLoading } = useCollection<Alert>(recentAlertsQuery);
    const { data: allAlertsData, isLoading: allAlertsLoading } = useCollection(allAlertsQuery);
    const { data: newslettersData, isLoading: newslettersLoading } = useCollection(newslettersQuery);
    const { data: eventsData, isLoading: eventsLoading } = useCollection(eventsQuery);
    const { data: residentsData, isLoading: residentsDataLoading } = useCollection(residentsQuery);
    
    const isDashboardDataLoading = recentAlertsLoading || allAlertsLoading || newslettersLoading || eventsLoading || residentsDataLoading;

    if (isDashboardDataLoading) {
        return <DashboardSkeleton />;
    }

    const stats = {
      residents: residentsData?.length ?? 0,
      events: eventsData?.length ?? 0,
      newsletters: newslettersData?.length ?? 0,
      alerts: allAlertsData?.length ?? 0,
    };
    return <FullDashboardView stats={stats} recentAlerts={recentAlerts} />;
}


export default function Dashboard() {
    const { user, isLoading: isUserLoading } = useUser();
    const { firestore } = useFirebase();
    const [showAdminSetup, setShowAdminSetup] = useState<boolean | null>(null);

    useEffect(() => {
        if (user && user.id !== 'anonymous' && firestore) {
            const usersRef = collection(firestore, 'users');
            const q = query(usersRef, where('role', '==', 'admin'), limit(1));
            
            getDocs(q).then(adminSnapshot => {
                setShowAdminSetup(adminSnapshot.empty);
            }).catch(err => {
                console.error("Failed to check for admin users:", err);
                setShowAdminSetup(false);
            });
        } else if (!isUserLoading) {
            setShowAdminSetup(false);
        }
    }, [user, isUserLoading, firestore]);

    const isApproved = user?.approved ?? false;

    const renderContent = () => {
        if (isUserLoading || showAdminSetup === null) {
            return <DashboardSkeleton />;
        }
        
        if (showAdminSetup) {
            return <SuperAdminApprovalView />;
        }
        
        if (isApproved) {
            return <DashboardContents />;
        }
        
        return <PendingApprovalView />;
    };

    const getHeader = () => {
        if (isUserLoading || showAdminSetup === null) return "Loading...";
        if (showAdminSetup) return "Admin Setup";
        if (isApproved) return "Dashboard";
        return "Pending Approval";
    };

    return (
        <>
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">{getHeader()}</h1>
            </div>
            {renderContent()}
        </>
    );
}
