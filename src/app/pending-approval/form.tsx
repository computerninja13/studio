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
import { useFirebase, useUser } from '@/firebase';
import { doc, setDoc, writeBatch, collection, query, where, getDocs, serverTimestamp, limit, getDoc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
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


export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoading } = useUser();
    const { toast } = useToast();
    const router = useRouter();

    const [status, setStatus] = useState('loading'); // 'loading', 'seeding', 'needs_approval_request', 'pending', 'approved'
    const [availableAddresses, setAvailableAddresses] = useState<string[]>([]);
    const [addressesLoading, setAddressesLoading] = useState(true);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);

    // The main state machine effect
    useEffect(() => {
        // Guard: Wait for everything to be ready.
        if (isUserLoading || !firestore || !user || user.id === 'anonymous') {
            return;
        }

        const checkSystemState = async () => {
            // Check if the user already has a resident document
            const residentDocRef = doc(firestore, 'residents', user.id);
            const residentDocSnap = await getDoc(residentDocRef).catch(() => null);

            if (residentDocSnap && residentDocSnap.exists()) {
                if (residentDocSnap.data().approved) {
                    setStatus('approved');
                } else {
                    setStatus('pending');
                }
                return; // User has a record, our job is done here.
            }

            // User has no resident record. Check if the system is pristine.
            const residentsQuery = query(collection(firestore, 'residents'), limit(1));
            const residentsSnap = await getDocs(residentsQuery);

            if (residentsSnap.empty) {
                // System is pristine. This is the first user. Begin seeding.
                setStatus('seeding');
                
                const batch = writeBatch(firestore);

                // Seed Users
                seedData.users.forEach((seedUser) => {
                    let userData = { ...seedUser };
                    if (seedUser.id === "REPLACE_WITH_ADMIN_UID") {
                        userData.id = user.id;
                        userData.email = user.email;
                        userData.name = user.name;
                    }
                    const userRef = doc(firestore, 'users', userData.id);
                    batch.set(userRef, userData, { merge: true });
                });

                // Seed Residents
                seedData.residents.forEach((seedResident) => {
                    let residentData: any = { ...seedResident };
                    if (seedResident.id === "REPLACE_WITH_ADMIN_UID") {
                        residentData.id = user.id;
                        residentData.userId = user.id;
                        residentData.email = user.email;
                        residentData.name = user.name;
                        residentData.requestDate = serverTimestamp();
                    }
                    const residentRef = doc(firestore, 'residents', residentData.id);
                    batch.set(residentRef, residentData);
                });
                
                seedData.addresses.forEach(address => batch.set(doc(firestore, 'addresses', address), {}));
                seedData.rules.forEach(rule => batch.set(doc(firestore, 'rules', rule.id), rule));
                seedData.events.forEach(event => batch.set(doc(firestore, 'events', event.id), event));
                seedData.newsletters.forEach(newsletter => batch.set(doc(firestore, 'newsletters', newsletter.id), newsletter));

                try {
                    await batch.commit();
                    toast({
                        title: "System Initialized!",
                        description: "Your admin account and sample data have been created.",
                    });
                    // Re-trigger effect to re-evaluate state.
                    setStatus('loading');
                } catch (e) {
                    console.error("Database seeding failed:", e);
                    toast({
                        title: "Database Seeding Failed",
                        description: "Could not initialize the database. Please try again.",
                        variant: "destructive"
                    });
                }
            } else {
                // System is not pristine. The user needs to request approval.
                setStatus('needs_approval_request');
                const addressesCollection = collection(firestore, 'addresses');
                const addressDocs = await getDocs(addressesCollection);
                setAvailableAddresses(addressDocs.docs.map(doc => doc.id).sort());
                setAddressesLoading(false);
            }
        };

        checkSystemState();

    }, [isUserLoading, user, firestore, toast, router]);

    // Redirect for 'approved' status
    useEffect(() => {
        if (status === 'approved') {
            const timer = setTimeout(() => {
                router.replace('/dashboard');
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [status, router]);

    const handleSubmitAddress = async () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!firestore || !user) return;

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
            setStatus('pending');
            toast({ title: "Request Sent!", description: "Your request has been sent for approval." });

        } catch (error) {
             console.error("Error creating resident request:", error);
             toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
        }
    }

    if (status === 'loading') {
        return <PendingApprovalSkeleton />;
    }

    if (status === 'approved') {
        return (
          <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
                <Shield className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">Account Ready!</CardTitle>
                <CardDescription>Your account is already approved. Redirecting you to the dashboard...</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </CardContent>
          </Card>
        );
    }
    
    if (status === 'seeding') {
        return (
          <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="text-center">
                <Shield className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">Initializing System...</CardTitle>
                <CardDescription>Seeding the database with your admin account and sample data. Please wait...</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">You will be redirected automatically.</p>
            </CardContent>
          </Card>
        );
    }
    
    if (status === 'pending' || status === 'needs_approval_request') {
        const isRequestSent = status === 'pending';
        return (
            <Card className="w-full max-w-lg shadow-2xl">
              <CardHeader className="text-center">
                <Home className="mx-auto h-12 w-12 text-primary" />
                <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                  {isRequestSent ? "Request Sent!" : "One Last Step!"}
                </CardTitle>
                <CardDescription>
                  {isRequestSent 
                    ? "Your request to join has been sent. You will be notified once an admin has approved your account." 
                    : `Welcome, ${user?.name}! To complete your registration, please select your address to request access.`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!isRequestSent && (
                  <>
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
                    <Button onClick={handleSubmitAddress} disabled={addressesLoading} className="w-full">
                      {addressesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                    </Button>
                  </>
                )}
                {isRequestSent && (
                  <div className="text-center">
                    <p className="text-muted-foreground mb-4">You can now close this page. We'll email you upon approval.</p>
                  </div>
                )}
              </CardContent>
            </Card>
        );
    }
    
    // Default fallback
    return <PendingApprovalSkeleton />;
}
