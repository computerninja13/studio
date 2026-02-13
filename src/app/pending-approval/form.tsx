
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
  setDoc,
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

    useEffect(() => {
        if (!isLoading && user?.approved) {
            router.replace('/dashboard');
        }
    }, [isLoading, user, router]);

    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
    
    // Correctly show all available addresses, don't filter by who has already registered.
    const availableAddresses = addressDocs?.map(doc => doc.id).sort() || [];
    
    const handleSubmitAddress = async () => {
        if (!selectedAddress) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;
    
        setIsSubmitting(true);
        
        const userDocRef = doc(firestore, 'users', user.id);

        const newUserData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || "",
            avatar: user.avatar || `https://picsum.photos/seed/${user.id}/100/100`,
            role: 'user',
            notifications: { emailNotifications: true, notificationFrequency: "immediately" },
            subscriptions: { newsletters: true, events: true, alerts: true },
            createdAt: serverTimestamp(),
            // New fields from this form
            address: selectedAddress,
            approved: false,
            requestDate: serverTimestamp(),
        };

        try {
            await setDoc(userDocRef, newUserData, { merge: true });
            toast({
                title: "Request Sent!",
                description: "Your request to join has been sent. You will be notified by email upon approval.",
            });
            // The useUser hook will automatically update its state, causing this component to re-render
            // and show the "Request Sent!" message.
        } catch (error) {
            if ((error as any).code === 'permission-denied') {
                const fsError = new FirestorePermissionError({
                    operation: 'create',
                    path: `users/${user.id}`,
                    requestResourceData: newUserData
                });
                errorEmitter.emit('permission-error', fsError);
            } else {
                console.error("Error creating user record:", error);
                toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
            }
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const isDataLoading = isLoading || addressesLoading;
    if (isDataLoading) {
        return <PendingApprovalSkeleton />
    }

    if (!user) {
        // This case should be handled by the main layout redirecting to login.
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
    if (!user.approved && !user.isPending) {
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
