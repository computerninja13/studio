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
import { errorEmitter } from '@/firebase/error-emitter';
import {
  doc,
  writeBatch,
  collection,
  query,
  getDocs,
  serverTimestamp,
  getDoc,
  limit,
  type Query,
  type DocumentReference,
} from 'firebase/firestore';
import { FirestorePermissionError } from '@/firebase/errors';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Skeleton } from '@/components/ui/skeleton';
import seedData from '@/lib/seed-data.json';

// --- Presentation / View Components ---
// These are stateless and just render UI based on props or internal state.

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

const ErrorView = () => (
     <Card className="w-full max-w-lg shadow-2xl border-destructive">
        <CardHeader className="text-center">
            <Shield className="mx-auto h-12 w-12 text-destructive" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight text-destructive">
                An Error Occurred
            </CardTitle>
            <CardDescription>
                There was a problem checking your account status. Please try again later or contact support.
            </CardDescription>
        </CardHeader>
    </Card>
)

export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user, isUserLoading } = useAuthUser();
    const [view, setView] = useState<'loading' | 'admin_setup' | 'request_address' | 'pending_message' | 'error'>('loading');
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
            if (isUserLoading || !firestore || !user) {
                setView('loading');
                return;
            }

            try {
                // Check if the user already has a resident document
                const residentDocRef = doc(firestore, 'residents', user.id);
                const residentDocSnap = await getDoc(residentDocRef).catch(error => {
                    if (error.code === 'permission-denied') {
                        errorEmitter.emit('permission-error', new FirestorePermissionError({
                            operation: 'get',
                            path: residentDocRef.path
                        }));
                    }
                    throw error;
                });

                if (residentDocSnap.exists()) {
                    if (residentDocSnap.data().approved) {
                        router.replace('/dashboard');
                    } else {
                        setView('pending_message');
                    }
                    return;
                }

                // If no resident doc, check if this is the first user ever.
                const residentsQuery = query(collection(firestore, 'residents'), limit(1));
                const residentsSnapshot = await getDocs(residentsQuery).catch(error => {
                    if (error.code === 'permission-denied') {
                         // This is an internal type, but it's the only way to get the path
                        const path = (residentsQuery as any)._query.path.canonicalString();
                        errorEmitter.emit('permission-error', new FirestorePermissionError({
                            operation: 'list',
                            path: path,
                        }));
                    }
                    throw error;
                });

                if (residentsSnapshot.empty) {
                    // This is the first user. Trigger the admin setup and database seeding.
                    setView('admin_setup');
                    
                    // --- STEP 1: Create Admin User and Resident records ---
                    const adminCreationBatch = writeBatch(firestore);

                    // Prepare User document from seed, replacing placeholders
                    const userSeedData = JSON.parse(JSON.stringify(seedData.users[0]));
                    userSeedData.id = user.id;
                    userSeedData.name = user.displayName;
                    userSeedData.email = user.email;
                    userSeedData.avatar = user.photoURL || `https://picsum.photos/seed/${user.id}/100/100`;
                    userSeedData.createdAt = serverTimestamp();

                    const userRef = doc(firestore, 'users', user.id);
                    adminCreationBatch.set(userRef, userSeedData);

                    // Prepare Resident document from seed, replacing placeholders
                    const residentSeedData = JSON.parse(JSON.stringify(seedData.residents[0]));
                    residentSeedData.id = user.id;
                    residentSeedData.userId = user.id;
                    residentSeedData.name = user.displayName;
                    residentSeedData.email = user.email;
                    residentSeedData.requestDate = serverTimestamp();

                    const residentRef = doc(firestore, 'residents', user.id);
                    adminCreationBatch.set(residentRef, residentSeedData);

                    // Commit first batch
                    await adminCreationBatch.commit().catch(error => {
                        if (error.code === 'permission-denied') {
                            errorEmitter.emit('permission-error', new FirestorePermissionError({
                                operation: 'write',
                                path: '(batch operation)',
                                requestResourceData: { note: 'Batch write for initial admin creation failed.' }
                            }));
                        }
                        throw error;
                    });


                    // --- STEP 2: Seed remaining data as Admin ---
                    const dataSeedingBatch = writeBatch(firestore);

                    seedData.addresses.forEach(address => dataSeedingBatch.set(doc(firestore, 'addresses', address), {}));
                    seedData.rules.forEach(rule => dataSeedingBatch.set(doc(firestore, 'rules', rule.id), rule));
                    seedData.events.forEach(event => dataSeedingBatch.set(doc(firestore, 'events', event.id), event));
                    seedData.newsletters.forEach(newsletter => dataSeedingBatch.set(doc(firestore, 'newsletters', newsletter.id), newsletter));

                    // Commit second batch
                    await dataSeedingBatch.commit().catch(error => {
                        if (error.code === 'permission-denied') {
                            errorEmitter.emit('permission-error', new FirestorePermissionError({
                                operation: 'write',
                                path: '(batch operation)',
                                requestResourceData: { note: 'Batch write for initial database seeding failed.' }
                            }));
                        }
                        throw error;
                    });
                    
                    router.replace('/dashboard');

                } else {
                    // The system is already set up. This is a new user who needs to request access.
                    setView('request_address');
                    
                    setAddressesLoading(true);
                    
                    const addressesCollectionRef = collection(firestore, 'addresses');
                    const addressesSnapshot = await getDocs(addressesCollectionRef).catch(error => {
                        if (error.code === 'permission-denied') {
                             errorEmitter.emit('permission-error', new FirestorePermissionError({
                                operation: 'list',
                                path: 'addresses'
                            }));
                        }
                        throw error;
                    });
                    
                    const allResidentsCollectionRef = collection(firestore, 'residents');
                    const allResidentsSnapshot = await getDocs(allResidentsCollectionRef).catch(error => {
                        if (error.code === 'permission-denied') {
                             errorEmitter.emit('permission-error', new FirestorePermissionError({
                                operation: 'list',
                                path: 'residents'
                            }));
                        }
                        throw error;
                    });
                    
                    const addresses = addressesSnapshot.docs.map(doc => doc.id).sort();
                    const usedAddresses = new Set(allResidentsSnapshot.docs.map(doc => doc.data().address));
                    
                    const available = addresses.filter(addr => !usedAddresses.has(addr));
                    setAvailableAddresses(available);
                    setAddressesLoading(false);
                }
            } catch (error: any) {
                // The specific error has been emitted. We just need to handle the UI.
                setView('error');
            }
        };

        checkSystemState();

    }, [user, firestore, isUserLoading, router, toast]);

    const handleSubmitAddress = () => { // No longer async
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;

        setIsSubmitting(true);
        const residentDocRef = doc(firestore, 'residents', user.uid);
        const residentData = {
            id: user.uid,
            name: user.displayName,
            email: user.email,
            phone: user.phoneNumber || null,
            address: selectedAddress,
            approved: false,
            userId: user.uid,
            requestDate: serverTimestamp(),
        };

        // Use the non-blocking update function which has built-in error handling
        setDocumentNonBlocking(residentDocRef, residentData, {});

        // Optimistically update the UI
        setView('pending_message');
        setIsSubmitting(false);
    };

    if (view === 'loading') return <LoadingView />;
    if (view === 'pending_message') return <PendingMessageView />;
    if (view === 'admin_setup') return <SeedDatabaseView />;
    if (view === 'error') return <ErrorView />;
    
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
                    {addressesLoading ? (
                        <Skeleton className="h-10 w-full" />
                    ) : (
                        <Popover open={openAddressSelect} onOpenChange={setOpenAddressSelect}>
                            <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full justify-between">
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
                    )}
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
