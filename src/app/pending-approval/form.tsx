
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
import { useFirebase } from '@/firebase';
import { useUser } from '@/context/user-context';
import {
  doc,
  writeBatch,
  collection,
  query,
  getDocs,
  serverTimestamp,
  getDoc,
  limit,
} from 'firebase/firestore';
import { FirestorePermissionError, errorEmitter } from '@/firebase';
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
    const { user, isLoading: isUserLoading } = useUser();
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
                // Check if this is the first user. This is the most important check.
                const usersQuery = query(collection(firestore, 'users'), limit(1));
                const usersSnapshot = await getDocs(usersQuery).catch(error => {
                    if (error.code === 'permission-denied') {
                        const path = 'users';
                        errorEmitter.emit('permission-error', new FirestorePermissionError({
                            operation: 'list',
                            path: path,
                        }));
                    }
                    throw error;
                });
                
                // If there are no users in the database, this MUST be the first user (admin).
                // Run the setup process unconditionally. This will create or overwrite any
                // malformed records for this user and set them up correctly as an admin.
                if (usersSnapshot.empty) {
                    setView('admin_setup');
                    
                    const adminCreationBatch = writeBatch(firestore);
                    const userSeedData = JSON.parse(JSON.stringify(seedData.users[0]));
                    userSeedData.id = user.id;
                    userSeedData.name = user.name;
                    userSeedData.email = user.email;
                    userSeedData.avatar = user.avatar || `https://picsum.photos/seed/${user.id}/100/100`;
                    userSeedData.createdAt = serverTimestamp();

                    const userRef = doc(firestore, 'users', user.id);
                    adminCreationBatch.set(userRef, userSeedData);

                    const residentSeedData = JSON.parse(JSON.stringify(seedData.residents[0]));
                    residentSeedData.id = user.id;
                    residentSeedData.userId = user.id;
                    residentSeedData.name = user.name;
                    residentSeedData.email = user.email;
                    residentSeedData.requestDate = serverTimestamp(); // `approved` is true in this seed data

                    const residentRef = doc(firestore, 'residents', user.id);
                    adminCreationBatch.set(residentRef, residentSeedData);

                    await adminCreationBatch.commit();
                    
                    const dataSeedingBatch = writeBatch(firestore);
                    seedData.addresses.forEach(address => dataSeedingBatch.set(doc(firestore, 'addresses', address), {}));
                    seedData.rules.forEach(rule => dataSeedingBatch.set(doc(firestore, 'rules', rule.id), rule));
                    seedData.events.forEach(event => dataSeedingBatch.set(doc(firestore, 'events', event.id), event));
                    seedData.newsletters.forEach(newsletter => dataSeedingBatch.set(doc(firestore, 'newsletters', newsletter.id), newsletter));

                    await dataSeedingBatch.commit();
                    
                    router.replace('/dashboard');
                    return; // Stop execution here
                }
                
                // If we are here, it means other users exist, so we are not the first admin.
                // Now, check if a resident doc exists for the CURRENT user.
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
                    // A doc exists. They are pending. The layout will handle redirecting when they are approved.
                    setView('pending_message');
                } else {
                    // No doc exists. They are a new user who needs to select an address.
                    setView('request_address');
                    setAddressesLoading(true);
                    
                    const addressesCollectionRef = collection(firestore, 'addresses');
                    const addressesSnapshot = await getDocs(addressesCollectionRef);
                    
                    const allResidentsCollectionRef = collection(firestore, 'residents');
                    const allResidentsSnapshot = await getDocs(allResidentsCollectionRef);
                    
                    const addresses = addressesSnapshot.docs.map(doc => doc.id).sort();
                    const usedAddresses = new Set(allResidentsSnapshot.docs.map(doc => doc.data().address));
                    
                    const available = addresses.filter(addr => !usedAddresses.has(addr));
                    setAvailableAddresses(available);
                    setAddressesLoading(false);
                }
            } catch (error: any) {
                if (error.code === 'permission-denied') {
                    // This will catch permission errors from the batch commits which don't have their own .catch blocks
                    errorEmitter.emit('permission-error', new FirestorePermissionError({
                        operation: 'write',
                        path: '/ (during initial admin setup)',
                        requestResourceData: { note: "Failed during initial database seeding. A batch write operation was denied." }
                    }));
                } else {
                    // For other errors (network, etc.), we can log and show the generic error UI.
                    console.error("Error in checkSystemState:", error); 
                    setView('error');
                }
            }
        };

        checkSystemState();

    }, [user, firestore, isUserLoading, router, toast]);

    const handleSubmitAddress = () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;
    
        setIsSubmitting(true);
        
        const batch = writeBatch(firestore);
    
        const residentData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || null,
            address: selectedAddress,
            approved: false,
            userId: user.id,
            requestDate: serverTimestamp(),
        };
        const residentDocRef = doc(firestore, 'residents', user.id);
        batch.set(residentDocRef, residentData);
    
        const userData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || "",
            avatar: user.avatar || `https://picsum.photos/seed/${user.id}/100/100`,
            role: 'user',
            notifications: { emailNotifications: true, notificationFrequency: "immediately" },
            subscriptions: { newsletters: true, events: true, alerts: true },
            createdAt: serverTimestamp(),
        };
        const userDocRef = doc(firestore, 'users', user.id);
        batch.set(userDocRef, userData);
    
        batch.commit()
            .then(() => {
                setView('pending_message');
            })
            .catch((error) => {
                if (error.code === 'permission-denied') {
                    const fsError = new FirestorePermissionError({
                        operation: 'write',
                        path: `batch write to users/${user.id} and residents/${user.id}`,
                        requestResourceData: { user: userData, resident: residentData }
                    });
                    errorEmitter.emit('permission-error', fsError);
                } else {
                    console.error("Error creating resident/user records:", error);
                    toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
                }
            })
            .finally(() => {
                setIsSubmitting(false);
            });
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
                        {`Welcome, ${user?.name || 'Guest'}! To complete your registration, please select your address to request access.`}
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
