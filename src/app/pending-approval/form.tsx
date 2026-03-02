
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
    
    const [isProcessing, setIsProcessing] = useState(true);
    const [upgradeChecked, setUpgradeChecked] = useState(false);

    const [phone, setPhone] = useState('');
    const [selectedAddress, setSelectedAddress] = useState("");
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (user?.phone) {
            setPhone(user.phone);
        }
    }, [user?.phone]);

    useEffect(() => {
        if (isLoading || !user || !firestore || upgradeChecked) {
            if (!isLoading) {
                setIsProcessing(false);
            }
            return;
        }

        // This effect will run once after the user is loaded.
        const checkForUpgrade = async () => {
            if (!user.email) {
                setUpgradeChecked(true);
                setIsProcessing(false);
                return;
            }
            
            const manualMembersRef = collection(firestore, 'manualMembers');
            
            try {
                // Fetch all manual members and find a match on the client side.
                // This avoids a query that requires a composite index.
                const querySnapshot = await getDocs(manualMembersRef);
                const manualMemberDoc = querySnapshot.docs.find(doc => doc.data().email === user.email);

                if (manualMemberDoc) {
                    const manualData = manualMemberDoc.data();
                    
                    const userDocRef = doc(firestore, 'users', user.id);
                    
                    const userData = {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        phone: manualData.phone || user.phone || '',
                        avatar: user.avatar || `https://picsum.photos/seed/${user.id}/100/100`,
                        role: 'user',
                        providerId: user.providerId,
                        address: manualData.address,
                        approved: true, // Auto-approve
                        requestDate: serverTimestamp(),
                        createdAt: serverTimestamp(),
                        notifications: { emailNotifications: true, notificationFrequency: "immediately" },
                        subscriptions: { newsletters: true, events: true, alerts: true },
                    };

                    const batch = writeBatch(firestore);
                    batch.set(userDocRef, userData);
                    batch.delete(manualMemberDoc.ref);
                    
                    await batch.commit();
                    
                    toast({
                        title: "Welcome Back!",
                        description: "We've linked your new login to your existing resident record.",
                    });
                    // The user state will update automatically via onSnapshot,
                    // and the AppGatekeeper will handle the redirect.
                }
            } catch (error) {
                console.error("Error during account upgrade:", error);
                toast({
                    title: "Upgrade Failed",
                    description: "There was an error checking for an existing record.",
                    variant: "destructive",
                });
            } finally {
                setUpgradeChecked(true);
                setIsProcessing(false);
            }
        };

        checkForUpgrade();

    }, [isLoading, user, firestore, upgradeChecked, toast]);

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
            address: selectedAddress,
            approved: false, // New users need approval
            requestDate: serverTimestamp(),
            createdAt: serverTimestamp(),
            notifications: { emailNotifications: true, notificationFrequency: "immediately" },
            subscriptions: { newsletters: true, events: true, alerts: true },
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
    
    const isPageLoading = isLoading || isProcessing || addressesLoading;

    if (isPageLoading || !user) {
        return <PendingApprovalSkeleton />
    }
    
    // If user's record has an address, they are pending approval or approved.
    // AppGatekeeper handles the redirect if approved, so here we show pending.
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
    
    // Only show form if upgrade check is done AND user isn't approved/pending
    if (upgradeChecked && !user.approved && !user.address) {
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
    
    // Default state while processing or if user is approved and waiting for redirect
    return <PendingApprovalSkeleton />;
}
