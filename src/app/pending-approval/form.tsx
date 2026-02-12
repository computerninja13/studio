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
import { useFirebase, useUser, useCollection, useDoc, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { doc, setDoc, writeBatch, collection, query, where, getDocs, serverTimestamp, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/context/user-context';
import type { Resident } from '@/context/residents-context';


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

function AlreadyApprovedView() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/dashboard');
    }, [router]);

    return (
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader className="text-center">
            <Shield className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                Account Ready!
            </CardTitle>
            <CardDescription>
               Your account is already approved. Redirecting you to the dashboard...
            </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
}

function SuperAdminSetupView({ user }: { user: User }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        // This guard ensures that both `user` and `firestore` are fully loaded
        // before any database operations are attempted, preventing the race condition.
        if (!user || !firestore || user.id === 'anonymous') {
            return;
        }

        const prepareAdminAccount = async () => {
            const userDocRef = doc(firestore, 'users', user.id);
            const residentRef = doc(firestore, 'residents', user.id);
            const address = "7252 Wilkinson Drive NE";
            const addressRef = doc(firestore, 'addresses', address);

            const batch = writeBatch(firestore);

            // Use set with merge to robustly handle the user document
            batch.set(userDocRef, { role: 'admin' }, { merge: true });
            
            const residentData = {
                id: user.id,
                address: address,
                approved: true,
                userId: user.id,
                email: user.email,
                name: user.name,
                requestDate: serverTimestamp(),
            };
            batch.set(residentRef, residentData);

            batch.set(addressRef, {});

            try {
                await batch.commit();
                toast({
                    title: "Admin Account Created!",
                    description: "Your account has been set up. Redirecting...",
                });
                // The main layout will handle the redirect, no need to push here.
            } catch (serverError) {
                console.error("Admin setup batch write failed:", serverError);
                const permissionError = new FirestorePermissionError({
                    path: 'BATCH_WRITE_ADMIN_SETUP',
                    operation: 'write',
                    requestResourceData: { 
                        note: "A batch write failed during the initial admin setup. This includes updating the admin user and creating the resident/address records.",
                        userId: user.id,
                    },
                });
                errorEmitter.emit('permission-error', permissionError);
                 toast({
                    title: "Setup Failed",
                    description: "Could not create the admin account due to a database error.",
                    variant: "destructive"
                });
            }
        };

        prepareAdminAccount();

    }, [user, firestore, toast, router]);

    return (
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader className="text-center">
            <Shield className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                Finalizing Admin Setup
            </CardTitle>
            <CardDescription>
               No administrators found. Configuring your account as the first Super Admin. Please wait...
            </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">You will be redirected automatically.</p>
        </CardContent>
      </Card>
    );
}

function StandardApprovalRequestView({ user }: { user: User }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");
    const [requestSent, setRequestSent] = useState(false);
    
    const addressesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'addresses');
    }, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  
    const availableAddresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

    const handleSubmit = async () => {
        if (!user || !user.id || user.id === 'anonymous') {
            toast({ title: "Authentication Error", description: "You must be logged in to submit a request.", variant: "destructive" });
            return;
        }
        if (!value) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            return;
        }
        
        if (!firestore) {
             toast({ title: "Database Error", description: "Could not connect to the database.", variant: "destructive" });
             return;
        }

        try {
            const q = query(collection(firestore, 'residents'), where("address", "==", value));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                toast({ title: "Address Already Registered", description: "This address is already in use.", variant: "destructive" });
                return;
            }

            const residentDocRef = doc(firestore, 'residents', user.id);
            const dataToSet = {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone || null,
                address: value,
                approved: false,
                userId: user.id,
                requestDate: serverTimestamp(),
            };

            await setDoc(residentDocRef, dataToSet);
            setRequestSent(true);
            toast({ title: "Request Sent!", description: "Your request has been sent for approval." });

        } catch (error: any) {
            // Distinguish between read error and write error for better context
            if (error.code && error.code.includes('permission-denied')) {
                 const permissionError = new FirestorePermissionError({
                    path: 'residents',
                    operation: 'list', // Assuming the failure was on the getDocs query
                    requestResourceData: { note: "Failed to query for existing addresses during approval request." },
                });
                errorEmitter.emit('permission-error', permissionError);
            } else {
                 console.error("Error creating resident request:", error);
                 toast({ title: "Submission Failed", description: "Could not submit your request. Please try again.", variant: "destructive" });
            }
        }
    }
    
    const isSubmitting = !user || !user.id || user.id === 'anonymous';

    return (
        <Card className="w-full max-w-lg shadow-2xl">
          <CardHeader className="text-center">
            <Home className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
              {requestSent ? "Request Sent!" : "One Last Step!"}
            </CardTitle>
            <CardDescription>
              {requestSent 
                ? "Your request to join has been sent. You will be notified once an admin has approved your account." 
                : `Welcome, ${user.name}! To complete your registration, please select your address to request access.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!requestSent && (
              <>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-full justify-between" disabled={isSubmitting || addressesLoading}>
                      {value ? value : "Select address..."}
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
                            <CommandItem key={address} value={address} onSelect={(currentValue) => { setValue(currentValue); setOpen(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", value === address ? "opacity-100" : "opacity-0")}/>
                              {address}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <Button onClick={handleSubmit} disabled={isSubmitting || addressesLoading} className="w-full">
                  {isSubmitting || addressesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request to Join"}
                </Button>
              </>
            )}
            {requestSent && (
              <div className="text-center">
                <p className="text-muted-foreground mb-4">You can now close this page. We'll email you upon approval.</p>
              </div>
            )}
          </CardContent>
        </Card>
      );
}

function ApprovalFormStateController() {
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoading } = useUser();
    
    // Query to check if any approved residents exist (to determine if we need a super admin)
    const approvedResidentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'residents'), where('approved', '==', true), limit(1));
    }, [firestore]);
    const { data: approvedResidents, isLoading: approvedResidentsLoading } = useCollection(approvedResidentsQuery);
    
    // Query for the current user's resident document to see if they are already approved or pending
    const userResidentQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'residents', user.id);
    }, [firestore, user]);
    const { data: userResidentDoc, isLoading: userResidentLoading } = useDoc<Resident>(userResidentQuery);


    const [isSystemReady, setIsSystemReady] = useState(false);
    
    const isLoading = isUserLoading || approvedResidentsLoading || userResidentLoading;

    useEffect(() => {
        if (!isLoading) {
            setIsSystemReady(true);
        }
    }, [isLoading]);

    if (!isSystemReady) {
        return <PendingApprovalSkeleton />;
    }

    if (!user || user.id === 'anonymous') {
      return (
          <Card className="w-full max-w-lg shadow-2xl">
              <CardHeader className="text-center">
                  <Shield className="mx-auto h-12 w-12 text-destructive" />
                  <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                      Authentication Error
                  </CardTitle>
                  <CardDescription>
                     Your user information could not be loaded. This might be a temporary issue.
                  </CardDescription>
              </CardHeader>
              <CardContent>
                  <Button onClick={() => window.location.reload()} className="w-full">
                    Try Again
                  </Button>
              </CardContent>
          </Card>
      )
    }

    // Check if the current user is already an approved resident
    if (userResidentDoc && userResidentDoc.approved) {
        return <AlreadyApprovedView />;
    }
    
    // Check if any approved residents exist in the entire system
    const systemHasApprovedResidents = approvedResidents && approvedResidents.length > 0;

    if (!systemHasApprovedResidents) {
        // If no admins exist, the first user becomes one
        return <SuperAdminSetupView user={user} />;
    } else {
        // Otherwise, show the standard address selection form
        return <StandardApprovalRequestView user={user} />;
    }
}


export function PendingApprovalForm() {
    // This component now acts as a controller, deciding which view to show.
    return <ApprovalFormStateController />;
}
