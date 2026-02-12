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
import { useFirebase, useUser as useAuthUser } from '@/firebase';
import { doc, setDoc, writeBatch, collection, query, getDocs, serverTimestamp, getDoc, limit } from 'firebase/firestore';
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

const SeedDatabaseView = () => (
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


export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    // Use the simple auth hook, not the complex context hook, to break the circular dependency.
    const { user, isUserLoading } = useAuthUser();
    const [view, setView] = useState<'loading' | 'admin_setup' | 'request_address' | 'pending_message'>('loading');
    const router = useRouter();
    const { toast } = useToast();

    // State for the 'request_address' view
    const [availableAddresses, setAvailableAddresses] = useState<string[]>([]);
    const [addressesLoading, setAddressesLoading] = useState(true);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const checkSystemState = async () => {
            // This is the main gate. It ensures that user and firestore are fully loaded
            // before any logic that depends on them is executed.
            if (isUserLoading || !firestore || !user) {
                setView('loading'); // It will stay in loading if this condition is true.
                return;
            }

            // --- User and Firestore are now guaranteed to be valid ---
            try {
                // 1. Check if the user already has a resident document.
                const residentDocRef = doc(firestore, 'residents', user.uid);
                const residentDocSnap = await getDoc(residentDocRef);

                if (residentDocSnap.exists()) {
                    // User has a record. Redirect or show pending message.
                    if (residentDocSnap.data().approved) {
                        router.replace('/dashboard');
                    } else {
                        setView('pending_message');
                    }
                    return;
                }

                // 2. If no resident doc, check if this is the first user ever.
                const residentsQuery = query(collection(firestore, 'residents'), limit(1));
                const residentsSnapshot = await getDocs(residentsQuery);

                if (residentsSnapshot.empty) {
                    // This is the first user. Trigger the admin setup and database seeding.
                    setView('admin_setup');
                    
                    const batch = writeBatch(firestore);

                    // Seed Users - dynamically replace placeholders with real admin user data
                    seedData.users.forEach((u) => {
                        const userData: any = { ...u };
                        if (userData.id === 'REPLACE_WITH_ADMIN_UID') userData.id = user.uid;
                        if (userData.email === 'REPLACE_WITH_ADMIN_EMAIL') userData.email = user.email;
                        if (userData.name === 'Admin User') userData.name = user.displayName;
                        
                        const userRef = doc(firestore, 'users', userData.id);
                        batch.set(userRef, { ...userData, createdAt: serverTimestamp() }, { merge: true });
                    });

                    // Seed Residents - dynamically replace placeholders
                    seedData.residents.forEach((r) => {
                        const residentData: any = { ...r };
                        if (residentData.id === 'REPLACE_WITH_ADMIN_UID') {
                            residentData.id = user.uid;
                            residentData.userId = user.uid;
                        }
                        if (residentData.email === 'REPLACE_WITH_ADMIN_EMAIL') residentData.email = user.email;
                        if (residentData.name === 'Admin User') residentData.name = user.displayName;

                        const residentRef = doc(firestore, 'residents', residentData.id);
                        batch.set(residentRef, { ...residentData, requestDate: serverTimestamp() }, { merge: true });
                    });
                    
                    // Seed Other Collections
                    seedData.addresses.forEach(address => batch.set(doc(firestore, 'addresses', address), {}));
                    seedData.rules.forEach(rule => batch.set(doc(firestore, 'rules', rule.id), rule));
                    seedData.events.forEach(event => batch.set(doc(firestore, 'events', event.id), event));
                    seedData.newsletters.forEach(newsletter => batch.set(doc(firestore, 'newsletters', newsletter.id), newsletter));

                    await batch.commit();
                    router.replace('/dashboard');

                } else {
                    // The system is already set up. This is a new user who needs to request access.
                    setView('request_address');
                    
                    setAddressesLoading(true);
                    const addressesSnapshot = await getDocs(collection(firestore, 'addresses'));
                    const allResidentsSnapshot = await getDocs(collection(firestore, 'residents'));
                    
                    const addresses = addressesSnapshot.docs.map(doc => doc.id).sort();
                    const usedAddresses = new Set(allResidentsSnapshot.docs.map(doc => doc.data().address));
                    
                    const available = addresses.filter(addr => !usedAddresses.has(addr));
                    setAvailableAddresses(available);
                    setAddressesLoading(false);
                }
            } catch (error) {
                console.error("Critical Error in Approval Workflow:", error);
                toast({ title: "Error", description: "Could not determine account status. Please try again later.", variant: "destructive" });
            }
        };

        checkSystemState();

    }, [user, firestore, isUserLoading, router, toast]);

    const handleSubmitAddress = async () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;

        setIsSubmitting(true);
        try {
            const residentDocRef = doc(firestore, 'residents', user.uid);
            await setDoc(residentDocRef, {
                id: user.uid,
                name: user.displayName,
                email: user.email,
                phone: user.phoneNumber || null,
                address: selectedAddress,
                approved: false,
                userId: user.uid,
                requestDate: serverTimestamp(),
            });
            setView('pending_message'); // Transition to the pending message view
            
        } catch (error) {
             console.error("Error creating resident request:", error);
             toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };


    if (view === 'loading') {
        return <LoadingView />;
    }
    
    if (view === 'pending_message') {
        return <PendingMessageView />;
    }
    
    if (view === 'admin_setup') {
        return <SeedDatabaseView />;
    }
    
    if (view === 'request_address') {
        return (
            <Card className="w-full max-w-lg shadow-2xl">
                <CardHeader className="text-center">
                    <Home className="mx-auto h-12 w-12 text-primary" />
                    <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                        One Last Step!
                    </CardTitle>
                    <CardDescription>
                        {`Welcome, ${user?.displayName || 'Guest'}! To complete your registration, please select your address to request access.`}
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
    
    // Default fallback
    return <LoadingView />;
}
