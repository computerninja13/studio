'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronsUpDown, Home, Loader2, Shield } from "lucide-react";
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
import { useFirebase, useUser, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, setDoc, writeBatch, collection, query, getDocs, serverTimestamp, getDoc, type Firestore, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import seedData from '@/lib/seed-data.json';
import type { User } from '@/context/user-context';
import type { Resident } from '@/context/residents-context';


// --- Sub-components for different states ---

function LoadingView() {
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
    );
}

function PendingMessageView() {
     return (
        <Card className="w-full max-w-lg shadow-2xl">
          <CardHeader className="text-center">
            <Home className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
              Request Sent!
            </CardTitle>
            <CardDescription>
              Your request to join has been sent. You will be notified once an admin has approved your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">You can now close this page. We'll email you upon approval.</p>
          </CardContent>
        </Card>
    );
}

function SeedDatabaseView({ firestore, user }: { firestore: Firestore, user: User }) {
    const [status, setStatus] = useState<'seeding' | 'done' | 'error'>('seeding');
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        const seedDatabase = async () => {
            // This component is only rendered when firestore and user are valid, but an extra check doesn't hurt.
            if (!firestore || !user) {
                setStatus('error');
                toast({title: "Setup Failed", description: "Missing user or database information.", variant: "destructive"});
                return;
            }

            const batch = writeBatch(firestore);

            // --- Seed Users ---
            seedData.users.forEach((u) => {
                const userData: Partial<typeof u> & {id: string, email: string} = { ...u, id: u.id, email: u.email };
                if (userData.id === 'REPLACE_WITH_ADMIN_UID') {
                    userData.id = user.id;
                }
                if (userData.email === 'REPLACE_WITH_ADMIN_EMAIL') {
                    userData.email = user.email;
                }
                 if (userData.name === 'Admin User') {
                    userData.name = user.name;
                }
                const userRef = doc(firestore, 'users', userData.id);
                // Use set with merge to ensure the role is updated even if the user doc was created on signup
                batch.set(userRef, userData, { merge: true });
            });

            // --- Seed Residents ---
            seedData.residents.forEach((r) => {
                const residentData: Partial<typeof r> & {id: string, userId: string, name: string, email: string} = { ...r, id: r.id, userId: r.userId, name: r.name, email: r.email };
                if (residentData.id === 'REPLACE_WITH_ADMIN_UID') {
                    residentData.id = user.id;
                    residentData.userId = user.id;
                }
                 if (residentData.email === 'REPLACE_WITH_ADMIN_EMAIL') {
                    residentData.email = user.email;
                }
                 if (residentData.name === 'Admin User') {
                    residentData.name = user.name;
                }
                const residentRef = doc(firestore, 'residents', residentData.id);
                batch.set(residentRef, { ...residentData, requestDate: serverTimestamp() }, { merge: true });
            });

            // --- Seed Other Collections ---
            seedData.addresses.forEach(address => {
                const docRef = doc(firestore, 'addresses', address);
                batch.set(docRef, {});
            });

            seedData.rules.forEach(rule => {
                const docRef = doc(firestore, 'rules', rule.id);
                batch.set(docRef, rule);
            });

            seedData.events.forEach(event => {
                const docRef = doc(firestore, 'events', event.id);
                batch.set(docRef, event);
            });
            
            seedData.newsletters.forEach(newsletter => {
                const docRef = doc(firestore, 'newsletters', newsletter.id);
                batch.set(docRef, newsletter);
            });

            try {
                await batch.commit();
                setStatus('done');
            } catch (e) {
                console.error("Database seeding failed:", e);
                toast({title: "Setup Failed", description: "Could not initialize the database.", variant: "destructive"});
                setStatus('error');
            }
        };

        if (status === 'seeding') {
            seedDatabase();
        }
    }, [firestore, user, status, toast]);

    useEffect(() => {
        if (status === 'done') {
            router.replace('/dashboard');
        }
    }, [status, router]);

    return (
        <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
                <Shield className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                    Finalizing Admin Setup
                </CardTitle>
                <CardDescription>
                    Please wait while we prepare your account and seed the database. This should only take a moment.
                </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            </CardContent>
        </Card>
    );
}

function RequestAddressView({ firestore, user }: { firestore: Firestore, user: User }) {
    const { toast } = useToast();
    const [view, setView] = useState<'request_form' | 'pending_message'>('request_form');
    const [availableAddresses, setAvailableAddresses] = useState<string[]>([]);
    const [addressesLoading, setAddressesLoading] = useState(true);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);

     useEffect(() => {
        const fetchAddresses = async () => {
             if (!firestore) {
                setAddressesLoading(false);
                return;
            }
            try {
                const addressesCollection = collection(firestore, 'addresses');
                const addressDocs = await getDocs(addressesCollection);
                setAvailableAddresses(addressDocs.docs.map(doc => doc.id).sort());
            } catch (e) {
                console.error("Failed to fetch addresses:", e);
                toast({ title: "Error", description: "Could not load available addresses."});
            } finally {
                setAddressesLoading(false);
            }
        };
        fetchAddresses();
    }, [firestore, toast]);

    const handleSubmitAddress = async () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }

        if (!firestore || !user) {
            toast({ title: "Error", description: "User or database service not available.", variant: "destructive" });
            return;
        }

        try {
            const q = query(collection(firestore, 'residents'), where("address", "==", selectedAddress));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                toast({ title: "Address Already Registered", description: "This address is already in use.", variant: "destructive" });
                return;
            }

            const residentDocRef = doc(firestore, 'residents', user.id);
            await setDoc(residentDocRef, {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone || null,
                address: selectedAddress,
                approved: false,
                userId: user.id,
                requestDate: serverTimestamp(),
            });
            setView('pending_message');
            toast({ title: "Request Sent!", description: "Your request has been sent for approval." });

        } catch (error) {
             console.error("Error creating resident request:", error);
             toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
        }
    }

    if (view === 'pending_message') {
        return <PendingMessageView />;
    }
    
    return (
        <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
            <Home className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                One Last Step!
            </CardTitle>
            <CardDescription>
                {`Welcome, ${user?.name}! To complete your registration, please select your address to request access.`}
            </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <Popover open={openAddressSelect} onOpenChange={setOpenAddressSelect}>
                    <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-full justify-between" disabled={addressesLoading}>
                        {selectedAddress ? selectedAddress : "Select address..."}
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
                            <CommandItem key={address} value={address} onSelect={(currentValue) => { setSelectedAddress(currentValue); setOpenAddressSelect(false); }}>
                                <Check className={cn("mr-2 h-4 w-4", selectedAddress === address ? "opacity-100" : "opacity-0")}/>
                                {address}
                            </CommandItem>
                            ))}
                        </CommandGroup>
                        </CommandList>
                    </Command>
                    </PopoverContent>
                </Popover>
                <Button onClick={handleSubmitAddress} disabled={addressesLoading || !selectedAddress} className="w-full">
                    {addressesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                </Button>
            </CardContent>
        </Card>
    );
}

/**
 * This component acts as a state controller after the main user and firestore objects are loaded.
 * It queries the necessary documents to decide which view to render.
 */
function ApprovalFormStateController({ firestore, user }: { firestore: Firestore, user: User }) {
    const router = useRouter();

    // Query for the current user's resident document to see if they are already approved or pending
    const userResidentQuery = useMemoFirebase(() => {
        return doc(firestore, 'residents', user.id);
    }, [firestore, user.id]);
    const { data: userResidentDoc, isLoading: userResidentLoading } = useDoc<Resident>(userResidentQuery);
    
    // Query to check if any residents exist at all
    const anyResidentQuery = useMemoFirebase(() => {
        return query(collection(firestore, 'residents'), limit(1));
    }, [firestore]);
    const { data: anyResidents, isLoading: anyResidentsLoading } = useCollection(anyResidentQuery);

    const isLoading = userResidentLoading || anyResidentsLoading;

    if (isLoading) {
        return <LoadingView />;
    }

    // SCENARIO 1: User already has a resident document
    if (userResidentDoc) {
        if (userResidentDoc.approved) {
            // User is approved, redirect to dashboard
            router.replace('/dashboard');
            return <LoadingView />; // Show loader while redirecting
        } else {
            // User has a document but it's not approved yet
            return <PendingMessageView />;
        }
    }

    // SCENARIO 2: No resident document for user, check if system is fresh
    if (!anyResidents || anyResidents.length === 0) {
        // No residents exist at all, this must be the first admin setup
        return <SeedDatabaseView firestore={firestore} user={user} />;
    }

    // SCENARIO 3: System is set up, user has no resident doc, so show address request form
    return <RequestAddressView firestore={firestore} user={user} />;
}

// --- Main Controller Component ---
export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserContextLoading } = useUser();

    // This is the top-level guard. It waits until both the user context and firestore are fully loaded.
    // Once they are loaded, it passes them down to the state controller component.
    // This prevents any child components from trying to access undefined objects.
    if (isUserContextLoading || !firestore || !user || user.id === 'anonymous') {
        return <LoadingView />;
    }

    return <ApprovalFormStateController firestore={firestore} user={user} />;
}
