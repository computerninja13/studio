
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
import { doc, setDoc, writeBatch, collection, query, getDocs, serverTimestamp, getDoc, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import seedData from '@/lib/seed-data.json';


// --- Presentation Components ---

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

const AdminSetupView = () => (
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

// --- Main Controller Component ---

export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserContextLoading } = useUser();
    const { toast } = useToast();
    const router = useRouter();

    const [view, setView] = useState<'loading' | 'admin_setup' | 'request_address' | 'pending_message'>('loading');
    
    // State for the 'request_address' view
    const [availableAddresses, setAvailableAddresses] = useState<string[]>([]);
    const [addressesLoading, setAddressesLoading] = useState(true);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);

    // Effect 1: Determines the correct view state once user and firestore are loaded.
    useEffect(() => {
        if (isUserContextLoading || !firestore || !user || user.id === 'anonymous') {
            return; // Wait until all core services and user data are loaded.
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

                // Check if this is the first run by querying the residents collection
                const residentsCollectionRef = collection(firestore, 'residents');
                const residentsQuery = query(residentsCollectionRef, limit(1));
                const residentsSnapshot = await getDocs(residentsQuery);

                if (residentsSnapshot.empty) {
                    setView('admin_setup'); // Trigger admin setup
                } else {
                    setView('request_address'); // Show address request form
                }
            } catch (error) {
                console.error("Error checking system state:", error);
                toast({ title: "Error", description: "Could not determine system state. Please try again.", variant: "destructive" });
                // Fallback to a safe state
                setView('request_address');
            }
        };

        checkSystemState();

    }, [isUserContextLoading, firestore, user, router, toast]);

    // Effect 2: Runs the database seeding logic only when the view is 'admin_setup'.
    useEffect(() => {
        if (view !== 'admin_setup' || !firestore || !user) {
            return; // Only run when state is correct and services are ready.
        }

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
                batch.set(userRef, { ...userData, createdAt: serverTimestamp() }, { merge: true });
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
                router.replace('/dashboard');
            } catch (e) {
                console.error("Database seeding failed:", e);
                toast({title: "Setup Failed", description: "Could not initialize the database.", variant: "destructive"});
                setView('request_address'); // Fallback on error
            }
        };

        seedDatabase();

    }, [view, firestore, user, router, toast]);

    // Effect 3: Loads available addresses for the 'request_address' view.
    useEffect(() => {
        if (view !== 'request_address' || !firestore) {
            return;
        }
        
        const fetchAddresses = async () => {
            setAddressesLoading(true);
            try {
                const addressesSnapshot = await getDocs(collection(firestore, 'addresses'));
                setAvailableAddresses(addressesSnapshot.docs.map(doc => doc.id).sort());
            } catch (e) {
                console.error("Failed to fetch addresses:", e);
                toast({ title: "Error", description: "Could not load available addresses.", variant: "destructive" });
            } finally {
                setAddressesLoading(false);
            }
        };
        fetchAddresses();
    }, [view, firestore, toast]);

    const handleSubmitAddress = async () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!firestore || !user) {
            toast({ title: "Error", description: "An unexpected error occurred. Please try again.", variant: "destructive" });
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
            
        } catch (error) {
             console.error("Error creating resident request:", error);
             toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
        }
    };

    // Render the correct view based on the current state
    switch (view) {
        case 'loading':
            return <LoadingView />;
        case 'admin_setup':
            return <AdminSetupView />;
        case 'pending_message':
            return <PendingMessageView />;
        case 'request_address':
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
        default:
            return <LoadingView />;
    }
}
