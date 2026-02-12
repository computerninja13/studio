'use client';

import { useState, useEffect } from 'react';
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
import { useFirebase, useUser } from '@/firebase';
import { doc, setDoc, writeBatch, collection, query, getDocs, serverTimestamp, limit, getDoc, type Firestore } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import seedData from '@/lib/seed-data.json';
import type { User } from '@/context/user-context';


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
                const userRef = doc(firestore, 'users', userData.id);
                batch.set(userRef, { ...userData, createdAt: serverTimestamp() }, { merge: true });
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
                batch.set(residentRef, { ...residentData, requestDate: serverTimestamp() });
            });

            // --- Seed Other Collections ---
            seedData.addresses.forEach(address => {
                batch.set(doc(firestore, 'addresses', address), {});
            });

            seedData.rules.forEach(rule => {
                batch.set(doc(firestore, 'rules', rule.id), rule);
            });

            seedData.events.forEach(event => {
                batch.set(doc(firestore, 'events', event.id), event);
            });
            
            seedData.newsletters.forEach(newsletter => {
                batch.set(doc(firestore, 'newsletters', newsletter.id), newsletter);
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
            router.refresh();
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

// --- Main Controller Component ---

export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user } = useUser();
    const router = useRouter();

    const [view, setView] = useState<'loading' | 'seed_database' | 'request_address' | 'pending_message'>('loading');

    useEffect(() => {
        // This effect will re-run whenever firestore or user objects change.
        // We will only proceed when both are available and valid.
        if (!firestore || !user || user.id === 'anonymous') {
            setView('loading'); // Keep showing loading until everything is ready
            return;
        }

        const checkSystemState = async () => {
            try {
                // Check if the user already has a resident document
                const residentDocRef = doc(firestore, 'residents', user.id);
                const residentDocSnap = await getDoc(residentDocRef);

                if (residentDocSnap.exists()) {
                    // User has a resident document, check if it's approved
                    if (residentDocSnap.data().approved) {
                        router.replace('/dashboard');
                    } else {
                        setView('pending_message');
                    }
                    return; // Stop further checks
                }

                // If no resident document for this user, check if any residents exist at all
                // This determines if this is the very first run for an admin.
                const residentsQuery = query(collection(firestore, 'residents'), limit(1));
                const residentsSnap = await getDocs(residentsQuery);

                if (residentsSnap.empty) {
                    // No residents in the database, this is the first admin setup
                    setView('seed_database');
                } else {
                    // The system is already set up, new user needs to request access
                    setView('request_address');
                }
            } catch (error) {
                // In case of any Firestore errors during the check
                console.error("Error checking system state:", error);
                // Revert to loading or an error state
                setView('loading'); 
            }
        };

        checkSystemState();

    }, [firestore, user, router]); // Dependencies are the data itself

    if (view === 'loading') {
        return <LoadingView />;
    }
    if (view === 'seed_database' && firestore && user) {
        return <SeedDatabaseView firestore={firestore} user={user} />;
    }
    if (view === 'request_address' && firestore && user) {
        return <RequestAddressView firestore={firestore} user={user} />;
    }
    if (view === 'pending_message') {
        return <PendingMessageView />;
    }

    return <LoadingView />;
}
