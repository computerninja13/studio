'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronsUpDown, Home, Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser, useCollection, useDoc, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { doc, setDoc, writeBatch, collection, query, where, getDocs, serverTimestamp, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/context/user-context';
import type { Resident } from '@/context/residents-context';
import seedData from '@/lib/seed-data.json';


function PendingApprovalSkeleton() {
    return (
        <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
                <Home className="mx-auto h-12 w-12 text-primary" />
                <Skeleton className="h-8 w-48 mx-auto mt-4" />
                <Skeleton className="h-4 w-full max-w-sm mx-auto mt-2" />
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <Skeleton className="h-10 w-full" />
                </div>
            </CardContent>
        </Card>
    )
}

function AlreadyApprovedView() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/dashboard');
    }, [router]);

    return (
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader className="text-center">
            <Shield className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                Account Ready!
            </CardTitle>
            <CardDescription>
               Your account is already approved. Redirecting you to the dashboard...
            </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
}

function SeedDatabaseView({ user }: { user: User }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        if (!user || user.id === 'anonymous' || !firestore) {
            return;
        }

        const seedDatabase = async () => {
            const batch = writeBatch(firestore);

            // Seed Users - replacing placeholder with the actual logged-in user's info
            seedData.users.forEach((seedUser) => {
                let userData = { ...seedUser };
                if (seedUser.id === "REPLACE_WITH_ADMIN_UID") {
                    userData.id = user.id;
                    userData.email = user.email;
                }
                const userRef = doc(firestore, 'users', userData.id);
                // Use set with merge to ensure the role is updated even if the user doc was created on signup
                batch.set(userRef, userData, { merge: true });
            });

            // Seed Residents - replacing placeholder
            seedData.residents.forEach((seedResident) => {
                let residentData = { ...seedResident, requestDate: serverTimestamp() };
                if (seedResident.id === "REPLACE_WITH_ADMIN_UID") {
                    residentData.id = user.id;
                    residentData.userId = user.id;
                    residentData.email = user.email;
                    residentData.name = user.name;
                }
                const residentRef = doc(firestore, 'residents', residentData.id);
                batch.set(residentRef, residentData);
            });
            
            // Seed Addresses
            seedData.addresses.forEach(address => {
                const addressRef = doc(firestore, 'addresses', address);
                batch.set(addressRef, {});
            });
            
            // Seed Rules
            seedData.rules.forEach(rule => {
                const ruleRef = doc(firestore, 'rules', rule.id);
                batch.set(ruleRef, rule);
            });
            
            // Seed Events
            seedData.events.forEach(event => {
                const eventRef = doc(firestore, 'events', event.id);
                batch.set(eventRef, event);
            });
            
            // Seed Newsletters
            seedData.newsletters.forEach(newsletter => {
                const newsletterRef = doc(firestore, 'newsletters', newsletter.id);
                batch.set(newsletterRef, newsletter);
            });

            try {
                await batch.commit();
                toast({
                    title: "System Initialized!",
                    description: "Your admin account and sample data have been created.",
                });
                // The main layout will handle the redirect automatically now.
                // We don't need to force a reload or push navigation here.
            } catch (serverError) {
                console.error("Database seeding failed:", serverError);
                 toast({
                    title: "Database Seeding Failed",
                    description: "Could not initialize the database. Please check the console for errors.",
                    variant: "destructive"
                });
            }
        };

        seedDatabase();

    }, [user, firestore, toast, router]);

    return (
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader className="text-center">
            <Shield className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                Initializing System...
            </CardTitle>
            <CardDescription>
               No data found. Seeding the database with your admin account and sample data. Please wait...
            </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">You will be redirected automatically.</p>
        </CardContent>
      </Card>
    );
}

function StandardApprovalRequestView({ user }: { user: User }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");
    const [requestSent, setRequestSent] = useState(false);
    
    const addressesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'addresses');
    }, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  
    const availableAddresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

    const handleSubmit = async () => {
        if (!user || !user.id || user.id === 'anonymous') {
            toast({ title: "Authentication Error", description: "You must be logged in to submit a request.", variant: "destructive" });
            return;
        }
        if (!value) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        
        if (!firestore) {
             toast({ title: "Database Error", description: "Could not connect to the database.", variant: "destructive" });
             return;
        }

        try {
            const q = query(collection(firestore, 'residents'), where("address", "==", value));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                toast({ title: "Address Already Registered", description: "This address is already in use.", variant: "destructive" });
                return;
            }

            const residentDocRef = doc(firestore, 'residents', user.id);
            const dataToSet = {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone || null,
                address: value,
                approved: false,
                userId: user.id,
                requestDate: serverTimestamp(),
            };

            await setDoc(residentDocRef, dataToSet);
            setRequestSent(true);
            toast({ title: "Request Sent!", description: "Your request has been sent for approval." });

        } catch (error: any) {
            if (error.code && error.code.includes('permission-denied')) {
                 const permissionError = new FirestorePermissionError({
                    path: 'residents',
                    operation: 'list', 
                    requestResourceData: { note: "Failed to query for existing addresses during approval request." },
                });
                errorEmitter.emit('permission-error', permissionError);
            } else {
                 console.error("Error creating resident request:", error);
                 toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
            }
        }
    }
    
    const isSubmitting = !user || !user.id || user.id === 'anonymous' || addressesLoading;

    return (
        <Card className="w-full max-w-lg shadow-2xl">
          <CardHeader className="text-center">
            <Home className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
              {requestSent ? "Request Sent!" : "One Last Step!"}
            </CardTitle>
            <CardDescription>
              {requestSent 
                ? "Your request to join has been sent. You will be notified once an admin has approved your account." 
                : `Welcome, ${user.name}! To complete your registration, please select your address to request access.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!requestSent && (
              <>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-full justify-between" disabled={isSubmitting}>
                      {value ? value : "Select address..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                    <Command>
                      <CommandInput placeholder="Search address..." />
                      <CommandList>
                        <CommandEmpty>No address found.</CommandEmpty>
                        <CommandGroup>
                          {availableAddresses.map((address) => (
                            <CommandItem key={address} value={address} onSelect={(currentValue) => { setValue(currentValue); setOpen(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", value === address ? "opacity-100" : "opacity-0")}/>
                              {address}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                </Button>
              </>
            )}
            {requestSent && (
              <div className="text-center">
                <p className="text-muted-foreground mb-4">You can now close this page. We'll email you upon approval.</p>
              </div>
            )}
          </CardContent>
        </Card>
      );
}

function ApprovalFormStateController() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoading } = useUser();
    
    // Query to check if any documents exist in the residents collection at all.
    const residentsExistQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'residents'), limit(1));
    }, [firestore]);
    const { data: anyResidents, isLoading: anyResidentsLoading } = useCollection(residentsExistQuery);
    
    // Query for the current user's resident document to see if they are already approved or pending
    const userResidentQuery = useMemoFirebase(() => {
        if (!firestore || !user?.id || user.id === 'anonymous') return null;
        return doc(firestore, 'residents', user.id);
    }, [firestore, user]);
    const { data: userResidentDoc, isLoading: userResidentLoading } = useDoc<Resident>(userResidentQuery);


    const isLoading = isUserLoading || anyResidentsLoading || userResidentLoading;

    if (isLoading) {
        return <PendingApprovalSkeleton />;
    }

    if (!user || user.id === 'anonymous') {
      return (
          <Card className="w-full max-w-lg shadow-2xl">
              <CardHeader className="text-center">
                  <Shield className="mx-auto h-12 w-12 text-destructive" />
                  <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                      Authentication Error
                  </CardTitle>
                  <CardDescription>
                     Your user information could not be loaded. Please refresh the page.
                  </CardDescription>
              </CardHeader>
              <CardContent>
                  <Button onClick={() => window.location.reload()} className="w-full">
                    Refresh Page
                  </Button>
              </CardContent>
          </Card>
      )
    }

    // If the user's specific resident doc shows they are approved, they're good to go.
    if (userResidentDoc && userResidentDoc.approved) {
        return <AlreadyApprovedView />;
    }
    
    // If there are NO residents in the database at all, it's the first run. Seed the database.
    const systemIsPristine = anyResidents && anyResidents.length === 0;

    if (systemIsPristine) {
        return <SeedDatabaseView user={user} />;
    } else {
        // Otherwise, it's a standard user needing to select their address.
        return <StandardApprovalRequestView user={user} />;
    }
}


export function PendingApprovalForm() {
    return <ApprovalFormStateController />;
}
