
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
import { collection, query, where, orderBy, limit, doc, writeBatch } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';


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

function PendingApprovalView() {
    const user = useUser();
    const { firestore } = useFirebase();
    const { toast } = useToast();

    const handleBecomeAdmin = async () => {
        if (!firestore || !user || user.id === 'anonymous') {
            toast({ title: "Error", description: "User not available.", variant: "destructive" });
            return;
        }

        try {
            const batch = writeBatch(firestore);

            // 1. Approve the resident document (use set with merge for safety)
            const residentRef = doc(firestore, 'residents', user.id);
            batch.set(residentRef, { approved: true }, { merge: true });

            // 2. Update the user role (use set with merge for safety)
            const userRef = doc(firestore, 'users', user.id);
            batch.set(userRef, { role: 'admin' }, { merge: true });

            // 3. Add to the admin roles collection for security rule checks
            const adminRoleRef = doc(firestore, 'roles_admin', user.id);
            batch.set(adminRoleRef, { uid: user.id });

            await batch.commit();

            toast({
                title: "Success!",
                description: "You have been promoted to an administrator. The page will now reload to apply your new permissions."
            });
            
            // Wait a moment for the toast to be visible, then reload the page
            setTimeout(() => window.location.reload(), 2000);

        } catch (e) {
            console.error("Failed to claim admin role:", e);
            toast({
                title: "Operation Failed",
                description: "Could not grant admin privileges. Check console for details.",
                variant: "destructive"
            });
        }
    };


    return (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
            <div className="flex flex-col items-center gap-2 text-center p-4 max-w-lg mx-auto">
                <h3 className="text-2xl font-bold tracking-tight font-headline">
                    Welcome, {user.name}!
                </h3>
                <p className="text-muted-foreground">
                    Your request to join has been received. Your account is currently pending approval from an administrator.
                </p>

                {user.email === 'kari.hady13@gmail.com' && (
                    <Card className="mt-6 w-full border-destructive">
                        <CardHeader>
                            <div className="flex items-center gap-3">
                               <Shield className="w-6 h-6 text-destructive" />
                                <div>
                                    <CardTitle className="text-destructive">Admin Recovery</CardTitle>
                                    <CardDescription>
                                        As the first user, you can promote yourself to finish setup.
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Button variant="destructive" className="w-full" onClick={handleBecomeAdmin}>
                                Make Me Admin
                            </Button>
                        </CardContent>
                    </Card>
                )}

                <p className="text-sm text-muted-foreground mt-4">
                    You will receive an email notification once your account is approved. You can then log in to access the full neighborhood portal.
                </p>
            </div>
        </div>
    );
}

function FullDashboard() {
  const { firestore } = useFirebase();

  const recentAlertsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'alerts'), where('approved', '==', true), orderBy('timestamp', 'desc'), limit(3));
  }, [firestore]);
  const { data: recentAlerts, isLoading: recentAlertsLoading } = useCollection<Alert>(recentAlertsQuery);

  const allAlertsQuery = useMemoFirebase(() => {
      if (!firestore) return null;
      return query(collection(firestore, 'alerts'), where('approved', '==', true));
  }, [firestore]);
  const { data: allAlerts } = useCollection(allAlertsQuery);
  
  const newslettersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'newsletters') : null, [firestore]);
  const { data: newsletters } = useCollection(newslettersQuery);

  const eventsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'events') : null, [firestore]);
  const { data: events } = useCollection(eventsQuery);
  
  const residentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'residents'), where('approved', '==', true)) : null, [firestore]);
  const { data: residents } = useCollection(residentsQuery);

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
                <div className="text-2xl font-bold">{residents?.length ?? 0} Households</div>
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
                <div className="text-2xl font-bold">{events?.length ?? 0} Events</div>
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
                <div className="text-2xl font-bold">{newsletters?.length ?? 0} Published</div>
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
                <div className="text-2xl font-bold">{allAlerts?.length ?? 0} Alerts</div>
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
                                {recentAlertsLoading ? "Loading alerts..." : "No recent alerts."}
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
    const user = useUser();
    const { firestore } = useFirebase();

    const residentDocRef = useMemoFirebase(() => {
        if (!firestore || !user || user.id === 'anonymous') return null;
        return doc(firestore, 'residents', user.id);
    }, [firestore, user?.id]);

    const { data: resident, isLoading: residentLoading } = useDoc<Resident>(residentDocRef);
    
    // A user is only fully approved if they have the admin role AND their resident doc is approved.
    const isApproved = user.role === 'admin' && (resident?.approved ?? false);

    const isLoading = user.id === 'anonymous' || residentLoading;

    if (isLoading) {
        return (
            <>
                <div className="flex items-center">
                    <h1 className="text-lg font-semibold md:text-2xl font-headline">Dashboard</h1>
                </div>
                <DashboardSkeleton />
            </>
        )
    }

    if (!isApproved) {
        return (
             <>
                <div className="flex items-center">
                    <h1 className="text-lg font-semibold md:text-2xl font-headline">Pending Approval</h1>
                </div>
                <PendingApprovalView />
            </>
        );
    }
    
    return (
        <>
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">Dashboard</h1>
            </div>
            <FullDashboard />
        </>
    );
}

