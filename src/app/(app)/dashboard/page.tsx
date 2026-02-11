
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
import { useUser } from '@/context/user-context';
import { useCollection, useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit, doc, setDoc } from 'firebase/firestore';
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

    const handlePrepareAccount = async () => {
        if (!firestore || !user || user.id === 'anonymous') {
            toast({ title: "Error", description: "Could not prepare account. User not found.", variant: "destructive" });
            return;
        }
        
        const residentRef = doc(firestore, 'residents', user.id);
        const address = `1 Super Admin Way, UID ${user.id.substring(0, 5)}`;
        const addressRef = doc(firestore, 'addresses', address);

        try {
            // Ensure the special address exists for this admin
            await setDoc(addressRef, {}, { merge: true });

            // Create or update the resident document to be in a pending state
            await setDoc(residentRef, {
                id: user.id,
                userId: user.id,
                name: user.name || "Super Admin",
                email: user.email,
                phone: user.phone || null,
                address: address,
                approved: false,
                requestDate: new Date().toISOString(),
            }, { merge: true });

            toast({
                title: "Account Ready for Approval",
                description: "You can now go to the Admin Panel to approve your account.",
            });
        } catch (error: any) {
            console.error("Error preparing account:", error);
            toast({ title: "Error", description: `Could not prepare account: ${error.message}`, variant: "destructive" });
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
                    Your account needs to be approved within the application. Prepare your account, then approve it in the Admin Panel.
                </p>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                    <Button onClick={handlePrepareAccount}>Prepare My Account</Button>
                    <Button asChild variant="secondary">
                        <Link href="/admin">Go to Admin Panel</Link>
                    </Button>
                </div>
                 <p className="text-xs text-muted-foreground mt-4 max-w-sm">
                   <span className="font-semibold">Step 1:</span> Click "Prepare My Account" to create the necessary pending entry for your user.<br/><br/>
                   <span className="font-semibold">Step 2:</span> Click "Go to Admin Panel", find your name in the list, and click "Approve".
                </p>
            </div>
        </div>
    );
}

function PendingApprovalView() {
    const user = useUser();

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

export default function Dashboard() {
    const { user, isLoading: isUserLoading } = useUser();
    const { firestore } = useFirebase();

    // --- Data Fetching ---
    const residentDocRef = useMemoFirebase(() => {
        if (!firestore || !user?.id || user.id === 'anonymous') return null;
        return doc(firestore, 'residents', user.id);
    }, [firestore, user?.id]);

    const { data: resident, isLoading: residentLoading } = useDoc<Resident>(residentDocRef);
    
    // --- State Calculation ---
    const isApproved = resident?.approved ?? false;
    const isSuperAdmin = user?.id === 'Hpo675d78OOQ2PZOhflxmT6OsFp2';
    const isAuthLoading = isUserLoading || (user?.id !== 'anonymous' && residentLoading);

    // Conditionally fetch data only if approved to prevent permission errors
    const recentAlertsQuery = useMemoFirebase(() => 
        (firestore && isApproved) ? query(collection(firestore, 'alerts'), where('approved', '==', true), orderBy('timestamp', 'desc'), limit(3)) : null
    , [firestore, isApproved]);

    const allAlertsQuery = useMemoFirebase(() => 
        (firestore && isApproved) ? query(collection(firestore, 'alerts'), where('approved', '==', true)) : null
    , [firestore, isApproved]);
  
    const newslettersQuery = useMemoFirebase(() => 
        (firestore && isApproved) ? collection(firestore, 'newsletters') : null
    , [firestore, isApproved]);

    const eventsQuery = useMemoFirebase(() => 
        (firestore && isApproved) ? collection(firestore, 'events') : null
    , [firestore, isApproved]);
  
    const residentsQuery = useMemoFirebase(() => 
        (firestore && isApproved) ? query(collection(firestore, 'residents'), where('approved', '==', true)) : null
    , [firestore, isApproved]);

    const { data: recentAlerts, isLoading: recentAlertsLoading } = useCollection<Alert>(recentAlertsQuery);
    const { data: allAlertsData, isLoading: allAlertsLoading } = useCollection(allAlertsQuery);
    const { data: newslettersData, isLoading: newslettersLoading } = useCollection(newslettersQuery);
    const { data: eventsData, isLoading: eventsLoading } = useCollection(eventsQuery);
    const { data: residentsData, isLoading: residentsDataLoading } = useCollection(residentsQuery);
    
    const isDashboardDataLoading = isApproved && (recentAlertsLoading || allAlertsLoading || newslettersLoading || eventsLoading || residentsDataLoading);

    // --- Render Logic ---
    const renderHeader = () => {
        if (isAuthLoading) return "Loading...";
        if (isSuperAdmin && !isApproved) return "Admin Setup";
        if (isApproved) return "Dashboard";
        return "Pending Approval";
    };

    const renderContent = () => {
        if (isAuthLoading || isDashboardDataLoading) {
            return <DashboardSkeleton />;
        }
        
        // Case 1: Super Admin who is NOT approved.
        if (isSuperAdmin && !isApproved) {
            return <SuperAdminApprovalView />;
        }
        
        // Case 2: Any user who IS approved.
        if (isApproved) {
            const stats = {
              residents: residentsData?.length ?? 0,
              events: eventsData?.length ?? 0,
              newsletters: newslettersData?.length ?? 0,
              alerts: allAlertsData?.length ?? 0,
            };
            return <FullDashboardView stats={stats} recentAlerts={recentAlerts} />;
        }
        
        // Case 3: Any non-admin user who is NOT approved.
        return <PendingApprovalView />;
    };

    return (
        <>
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">{renderHeader()}</h1>
            </div>
            {renderContent()}
        </>
    );
}

    