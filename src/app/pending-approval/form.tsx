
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { useUser } from '@/context/user-context';
import {
  doc,
  setDoc,
  collection,
  serverTimestamp,
  query,
  where,
  getDocs,
  writeBatch,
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
    
    const [isUpgrading, setIsUpgrading] = useState(false);
    const [hasCheckedForUpgrade, setHasCheckedForUpgrade] = useState(false);

    useEffect(() => {
        // Wait until we have all the necessary info.
        if (isLoading || !user || !firestore || hasCheckedForUpgrade) {
            return;
        }

        // If user is already approved (e.g. they hit the back button), send them to the dashboard.
        if (user.approved) {
            router.replace('/dashboard');
            return;
        }
        
        // If user doesn't have an email, we can't check for an upgrade.
        if (!user.email) {
            setHasCheckedForUpgrade(true);
            return;
        }

        const checkForExistingManualMember = async () => {
            setIsUpgrading(true);
            const manualMembersRef = collection(firestore, 'manualMembers');
            const q = query(manualMembersRef, where('email', '==', user.email));

            try {
                const querySnapshot = await getDocs(q);
                if (!querySnapshot.empty) {
                    // Account Upgrade Path
                    const manualMemberDoc = querySnapshot.docs[0];
                    const manualMemberData = manualMemberDoc.data();
                    const userDocRef = doc(firestore, 'users', user.id);

                    const newUserData = {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        phone: manualMemberData.phone || user.phone || '',
                        avatar: user.avatar || `https://picsum.photos/seed/${user.id}/100/100`,
                        role: 'user',
                        providerId: user.providerId,
                        notifications: { emailNotifications: true, notificationFrequency: "immediately" },
                        subscriptions: { newsletters: true, events: true, alerts: true },
                        createdAt: serverTimestamp(),
                        address: manualMemberData.address,
                        approved: true, // Auto-approve the user
                        requestDate: serverTimestamp(),
                    };

                    const batch = writeBatch(firestore);
                    batch.set(userDocRef, newUserData); // Create the full user record
                    batch.delete(manualMemberDoc.ref); // Delete the old manual record
                    await batch.commit();

                    toast({
                        title: "Welcome Back!",
                        description: "We've linked your new login to your existing resident record and approved your account.",
                    });

                    // Redirect immediately to the dashboard.
                    router.replace('/dashboard');

                } else {
                  // New User Path: No existing manual account found.
                  setHasCheckedForUpgrade(true);
                }
            } catch (error) {
                console.error("Error during account upgrade check:", error);
                toast({
                    title: "Upgrade Check Failed",
                    description: "There was an error checking for an existing record. Please contact an admin if this persists.",
                    variant: "destructive"
                });
                setHasCheckedForUpgrade(true); // Proceed to the form even if check fails
            } finally {
                setIsUpgrading(false);
            }
        };

        checkForExistingManualMember();
    }, [user, isLoading, firestore, hasCheckedForUpgrade, router, toast]);


    const [phone, setPhone] = useState('');
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (user?.phone) {
            setPhone(user.phone);
        }
    }, [user?.phone]);

    const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
    
    const availableAddresses = addressDocs?.map(doc => doc.id).sort() || [];
    
    const handleSubmitAddress = async () => {
        if (!selectedAddress || !phone) {
            toast({ title: "Missing Information", description: "Please provide your phone number and select your address.", variant: "destructive" });
            return;
        }
        if (!user || !firestore) return;
    
        setIsSubmitting(true);
        
        const userDocRef = doc(firestore, 'users', user.id);

        const newUserData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: phone,
            avatar: user.avatar || `https://picsum.photos/seed/${user.id}/100/100`,
            role: 'user',
            providerId: user.providerId,
            notifications: { emailNotifications: true, notificationFrequency: "immediately" },
            subscriptions: { newsletters: true, events: true, alerts: true },
            createdAt: serverTimestamp(),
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
        } catch (error) {
            console.error("Error creating user record:", error);
            toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const isDataLoading = isLoading || addressesLoading || isUpgrading;

    if (isDataLoading || !user) {
        return <PendingApprovalSkeleton />
    }
    
    if (user.address && !user.approved) {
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
    
    if (hasCheckedForUpgrade && !user.approved) {
        return (
          <Card className="w-full max-w-lg shadow-2xl">
              <CardHeader className="text-center">
                  <Home className="mx-auto h-12 w-12 text-primary" />
                  <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                      One Last Step!
                  </CardTitle>
                  <CardDescription>
                      {`Welcome, ${user?.name || 'New User'}! To complete your registration, please provide your phone number and select your address to request access.`}
                  </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter your phone number" />
                        <p className="text-sm text-muted-foreground">This will be visible to other residents in the directory.</p>
                    </div>

                  <div className="space-y-2">
                    <Label>Address</Label>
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
                  </div>
                  <Button onClick={handleSubmitAddress} disabled={!selectedAddress || !phone || isSubmitting} className="w-full">
                      {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                  </Button>
              </CardContent>
          </Card>
        );
    }
    
    return <PendingApprovalSkeleton />;
}
