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
import { doc, setDoc, writeBatch, collection, query, getDocs, serverTimestamp, getDoc, limit, type Firestore } from 'firebase/firestore';
import type { User } from '@/context/user-context';
import { Skeleton } from '@/components/ui/skeleton';
import seedData from '@/lib/seed-data.json';


// --- Presentation / View Components ---

const LoadingView = () => (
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

const PendingMessageView = () => (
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

function SeedDatabaseView({ user, firestore }: { user: User; firestore: Firestore }) {
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        const seedDatabase = async () => {
            const batch = writeBatch(firestore);

            // --- Seed Users ---
            seedData.users.forEach((u) => {
                const userData: any = { ...u };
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
                const residentData: any = { ...r };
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
                // After seeding, redirect to dashboard. The layout will handle the rest.
                router.replace('/dashboard');
            } catch (e) {
                console.error("Database seeding failed:", e);
                toast({title: "Setup Failed", description: "Could not initialize the database. Please try again.", variant: "destructive"});
            }
        };

        // Extra guard here just in case.
        if (user && firestore) {
            seedDatabase();
        }

    }, [user, firestore, router, toast]);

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

function RequestAddressView({ user, firestore, onComplete }: { user: User; firestore: Firestore; onComplete: () => void }) {
    const { toast } = useToast();
    const [availableAddresses, setAvailableAddresses] = useState<string[]>([]);
    const [addressesLoading, setAddressesLoading] = useState(true);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const fetchAddresses = async () => {
            if (!firestore) return;
            setAddressesLoading(true);
            try {
                const addressesSnapshot = await getDocs(collection(firestore, 'addresses'));
                const addresses = addressesSnapshot.docs.map(doc => doc.id).sort();
                
                const residentsSnapshot = await getDocs(collection(firestore, 'residents'));
                const usedAddresses = new Set(residentsSnapshot.docs.map(doc => doc.data().address));
                
                const available = addresses.filter(addr => !usedAddresses.has(addr));
                setAvailableAddresses(available);

            } catch (e) {
                console.error("Failed to fetch addresses:", e);
                toast({ title: "Error", description: "Could not load available addresses.", variant: "destructive" });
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

        setIsSubmitting(true);
        try {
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
            onComplete(); // Signal to the parent to change view
            
        } catch (error) {
             console.error("Error creating resident request:", error);
             toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
                <Home className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                    One Last Step!
                </CardTitle>
                <CardDescription>
                    {`Welcome, ${user.name}! To complete your registration, please select your address to request access.`}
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
                        <CommandEmpty>No available addresses found.</CommandEmpty>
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
                <Button onClick={handleSubmitAddress} disabled={addressesLoading || !selectedAddress || isSubmitting} className="w-full">
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                </Button>
            </CardContent>
        </Card>
    );
}

// --- Main Controller Component ---

export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoading } = useUser();
    const [view, setView] = useState<'loading' | 'admin_setup' | 'request_address' | 'pending_message'>('loading');
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        // Primary guard: Do not run any logic until both user and firestore are ready.
        if (isUserLoading || !firestore || !user) {
            return;
        }

        const checkSystemState = async () => {
            try {
                // Check if the user already has a resident document
                const residentDocRef = doc(firestore, 'residents', user.id);
                const residentDocSnap = await getDoc(residentDocRef);

                if (residentDocSnap.exists()) {
                    if (residentDocSnap.data().approved) {
                        router.replace('/dashboard');
                    } else {
                        setView('pending_message');
                    }
                    return;
                }

                // If no resident doc, check if ANY residents exist (to determine first run)
                const residentsCollectionRef = collection(firestore, 'residents');
                const residentsQuery = query(residentsCollectionRef, limit(1));
                const residentsSnapshot = await getDocs(residentsQuery);

                if (residentsSnapshot.empty) {
                    setView('admin_setup');
                } else {
                    setView('request_address');
                }
            } catch (error) {
                console.error("Error checking system state:", error);
                toast({ title: "Error", description: "Could not determine account status. Please try again.", variant: "destructive" });
                setView('request_address'); // Fallback to a safe state
            }
        };

        checkSystemState();

    }, [user, firestore, isUserLoading, router, toast]);

    // This switch statement renders the correct view based on the state determined by the useEffect.
    switch (view) {
        case 'loading':
            return <LoadingView />;
        
        // These views are only rendered when we are certain 'user' and 'firestore' are defined.
        case 'admin_setup':
            return <SeedDatabaseView user={user!} firestore={firestore!} />;
        
        case 'request_address':
            return <RequestAddressView user={user!} firestore={firestore!} onComplete={() => setView('pending_message')} />;
        
        case 'pending_message':
            return <PendingMessageView />;

        default:
            return <LoadingView />;
    }
}
