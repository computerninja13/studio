

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronsUpDown, Home, Loader2 } from "lucide-react";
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
import { useCollection, useFirebase, FirestorePermissionError, errorEmitter, useMemoFirebase } from '@/firebase';
import { useUser } from '@/context/user-context';
import {
  doc,
  writeBatch,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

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
    const { user, isLoading } = useUser();
    const { toast } = useToast();
    const router = useRouter();

    // This effect is a safeguard. The layout should handle the primary redirect.
    useEffect(() => {
        if (!isLoading && user?.isApproved) {
            router.replace('/dashboard');
        }
    }, [isLoading, user, router]);

    // State for the address selection form
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch all addresses and all existing residents to determine which addresses are available.
    const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
    
    const residentsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'residents') : null, [firestore]);
    const { data: allResidentDocs, isLoading: residentsLoading } = useCollection(residentsQuery);
    
    // An address is available if it's in the addresses collection but not in use by any resident.
    const availableAddresses = (addressDocs && allResidentDocs)
      ? addressDocs.map(doc => doc.id).filter(address => !allResidentDocs.some(res => res.address === address)).sort()
      : [];
    
    const handleSubmitAddress = () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;
    
        setIsSubmitting(true);
        
        const batch = writeBatch(firestore);

        // This is the bootstrap logic for the first admin user.
        const isAdmin = user.email === 'kari.hady13@gmail.com';
    
        // 1. Create the new resident document
        const newResidentData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || null,
            address: selectedAddress,
            approved: isAdmin, // New residents are not approved by default, unless it's the admin.
            userId: user.id,
            requestDate: serverTimestamp(),
        };
        const newResidentDocRef = doc(firestore, 'residents', user.id);
        batch.set(newResidentDocRef, newResidentData);
    
        // 2. Create/update the corresponding user document
        const userData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || "",
            avatar: user.avatar || `https://picsum.photos/seed/${user.id}/100/100`,
            role: isAdmin ? 'admin' : 'user', // Set role to admin if email matches.
            notifications: { emailNotifications: true, notificationFrequency: "immediately" },
            subscriptions: { newsletters: true, events: true, alerts: true },
            createdAt: serverTimestamp(),
        };
        const userDocRef = doc(firestore, 'users', user.id);
        batch.set(userDocRef, userData, { merge: true });
    
        batch.commit()
            .then(() => {
                toast({
                    title: "Request Sent!",
                    description: "Your request to join has been sent. You will be notified by email upon approval.",
                });
                // The useUser hook will automatically update its state, causing this component to re-render
                // and show the "Request Sent!" message. If the user is the admin, isApproved will be true
                // and the useEffect will redirect to the dashboard.
            })
            .catch((error) => {
                if (error.code === 'permission-denied') {
                    const fsError = new FirestorePermissionError({
                        operation: 'write',
                        path: `batch write to users/${user.id} and residents/${user.id}`,
                        requestResourceData: { user: userData, resident: newResidentData }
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
    
    const isDataLoading = isLoading || addressesLoading || residentsLoading;
    if (isDataLoading) {
        return <PendingApprovalSkeleton />
    }

    if (!user) {
        // This case should be handled by the main layout redirecting to login, but as a fallback:
        return <PendingApprovalSkeleton />
    }
    
    // User has submitted a request and is waiting for approval
    if (user.isPending) {
      return (
          <Card className="w-full max-w-lg shadow-2xl text-center">
              <CardHeader>
                  <Home className="mx-auto h-12 w-12 text-primary" />
                  <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                      Request Sent!
                  </CardTitle>
              </CardHeader>
              <CardContent>
                  <CardDescription>
                      Your request to join has been sent. You will be notified by email once an admin has approved your account.
                  </CardDescription>
              </CardContent>
          </Card>
      );
    }
    
    // New user who needs to select their address
    if (!user.isApproved && !user.isPending) {
        return (
          <Card className="w-full max-w-lg shadow-2xl">
              <CardHeader className="text-center">
                  <Home className="mx-auto h-12 w-12 text-primary" />
                  <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                      One Last Step!
                  </CardTitle>
                  <CardDescription>
                      {`Welcome, ${user?.name || 'New User'}! To complete your registration, please select your address to request access.`}
                  </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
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
                  <Button onClick={handleSubmitAddress} disabled={!selectedAddress || isSubmitting} className="w-full">
                      {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                  </Button>
              </CardContent>
          </Card>
        );
    }
    
    // Fallback for the approved user case before the redirect effect kicks in
    return <PendingApprovalSkeleton />;
}
