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
import { useCollection, useFirebase, useMemoFirebase, FirestorePermissionError, errorEmitter, useDoc } from '@/firebase';
import { useUser } from '@/context/user-context';
import {
  doc,
  writeBatch,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import type { Resident } from '@/context/residents-context';

export function PendingApprovalForm() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoading } = useUser();
    const router = useRouter();
    const { toast } = useToast();

    // Directly check the current user's resident status on this page to handle any state.
    const residentDocRef = useMemoFirebase(() => {
        if (!user?.id || !firestore) return null;
        return doc(firestore, 'residents', user.id);
    }, [user?.id, firestore]);
    const { data: residentData, isLoading: isResidentLoading } = useDoc<Resident>(residentDocRef);

    useEffect(() => {
        // If the resident document shows they are approved, the user should not be here.
        // Redirect them to the dashboard immediately to break any potential redirect loops.
        if (residentData && residentData.approved) {
            router.replace('/dashboard');
        }
    }, [residentData, router]);

    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
    
    const residentsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'residents') : null, [firestore]);
    const { data: residentDocs, isLoading: residentsLoading } = useCollection<Resident>(residentsQuery);

    const availableAddresses = (addressDocs && residentDocs)
      ? addressDocs.map(doc => doc.id).filter(address => !residentDocs.some(res => res.address === address)).sort()
      : [];

    const isLoading = isUserLoading || isResidentLoading || addressesLoading || residentsLoading;
    
    const handleSubmitAddress = () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;
    
        setIsSubmitting(true);
        
        const batch = writeBatch(firestore);
    
        const newResidentData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || null,
            address: selectedAddress,
            approved: false,
            userId: user.id,
            requestDate: serverTimestamp(),
        };
        const newResidentDocRef = doc(firestore, 'residents', user.id);
        batch.set(newResidentDocRef, newResidentData);
    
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
        batch.set(userDocRef, userData, { merge: true });
    
        batch.commit()
            .then(() => {
                toast({
                    title: "Request Sent!",
                    description: "Your request to join has been sent. You will be notified by email upon approval.",
                });
                window.location.reload();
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
    
    // While loading any data or if the user is approved (and redirecting), show a skeleton loader.
    if (isLoading || (residentData && residentData.approved)) {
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

    // STATE: New User. If no resident data exists, they need to pick an address.
    if (!residentData) {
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
    
    // STATE: Pending User. If resident data exists but is not approved, show a "pending" message.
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
