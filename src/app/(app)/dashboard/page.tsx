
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
import { type Alert, type Resident } from '@/context/residents-context';
import { useUser, useCollection, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit, doc, setDoc, getDoc, type Firestore } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/context/user-context';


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

function SuperAdminApprovalView({ user, firestore }: { user: User; firestore: Firestore | null }) {
    const { toast } = useToast();

    const handleCreateResidentEntry = async () => {
        if (!firestore || !user) {
            toast({
                title: "Error",
                description: "Firebase is not available. Please try again later.",
                variant: "destructive",
            });
            return;
        }

        const residentRef = doc(firestore, 'residents', user.id);
        
        try {
            const residentDoc = await getDoc(residentRef);

            if (residentDoc.exists()) {
                toast({
                    title: "Entry Already Exists",
                    description: "Your resident entry already exists. Go to the Admin Panel to approve it.",
                });
                return;
            }

            // To avoid conflicts, let's create a unique placeholder address.
            const placeholderAddress = `1 Super Admin Way, UID ${user.id.substring(0, 5)}`;
            const addressRef = doc(firestore, 'addresses', placeholderAddress);
            await setDoc(addressRef, {});

            await setDoc(residentRef, {
                id: user.id,
                userId: user.id,
                name: user.name || "Super Admin",
                email: user.email,
                phone: user.phone || null,
                address: placeholderAddress,
                approved: false,
                requestDate: new Date().toISOString(),
            });

            toast({
                title: "Resident Entry Created",
                description: "You can now go to the Admin Panel to approve your account.",
            });
        } catch (error: any) {
            console.error("Error creating resident entry:", error);
            toast({
                title: "Error",
                description: `Could not create resident entry: ${error.message}`,
                variant: "destructive",
            });
        }
    };

    return (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
            <div className="flex flex-col items-center gap-2 text-center p-4 max-w-lg mx-auto">
                <Shield className="h-12 w-12 text-primary" />
                <h3 className="text-2xl font-bold tracking-tight font-headline">
                    Admin Account Setup
                </h3>
                <p className="text-muted-foreground">
                    You are the Super Admin, but your account isn't linked to a resident entry yet. Create one, then approve it in the Admin Panel.
                </p>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                     <Button onClick={handleCreateResidentEntry}>Create My Resident Entry</Button>
                    <Button asChild variant="secondary">
                        <Link href="/admin">Go to Admin Panel</Link>
                    </Button>
                </div>
                 <p className="text-xs text-muted-foreground mt-4 max-w-sm">
                   <span className="font-semibold">Step 1:</span> Click "Create My Resident Entry". This will create a pending resident request for your account.<br/><br/>
                   <span className="font-semibold">Step 2:</span> Click "Go to Admin Panel", find your name in the list, and click "Approve".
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
                    Welcome, {user?.name}!
                </h3>
                <p className="text-muted-foreground">
                    Your account is pending approval. Once an administrator approves your request, you will have full access to the portal.
                </p>
            </div>
        </div>
    );
}

function FullDashboard() {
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

  const isDashboardLoading = recentAlertsLoading || allAlertsLoading || newslettersLoading || eventsLoading || residentsDataLoading;

  if (isDashboardLoading) {
    return <DashboardSkeleton />;
  }

  const stats = {
      residents: residentsData?.length ?? 0,
      events: eventsData?.length ?? 0,
      newsletters: newslettersData?.length ?? 0,
      alerts: allAlertsData?.length ?? 0,
  };
  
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


export default function Dashboard() {
    const { user, isUserLoading } = useUser();
    const { firestore } = useFirebase();

    const residentDocRef = useMemoFirebase(() => {
        if (!firestore || !user?.id || user.id === 'anonymous') return null;
        return doc(firestore, 'residents', user.id);
    }, [firestore, user?.id]);
    
    const { data: resident, isLoading: residentLoading } = useDoc<Resident>(residentDocRef);
    
    const isAuthLoading = isUserLoading || residentLoading;
    const isApproved = resident?.approved ?? false;
    const isSuperAdmin = user?.id === 'Hpo675d78OOQ2PZOhflxmT6OsFp2';

    const getHeaderTitle = () => {
        if (isAuthLoading) return "Loading...";
        if (isApproved) return "Dashboard";
        if (isSuperAdmin) return "Admin Setup";
        return "Pending Approval";
    };

    return (
        <>
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">{getHeaderTitle()}</h1>
            </div>
            
            {isAuthLoading ? (
                <DashboardSkeleton />
            ) : isApproved ? (
                <FullDashboard />
            ) : isSuperAdmin && user ? (
                <SuperAdminApprovalView user={user} firestore={firestore} />
            ) : (
                <PendingApprovalView />
            )}
        </>
    );
}
