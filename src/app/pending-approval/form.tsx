
"use client";

import { useState, useMemo } from 'react';
import { Check, ChevronsUpDown, Home, Shield } from "lucide-react";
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
import { useFirebase, useUser, useCollection, useMemoFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs, writeBatch, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/context/user-context';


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

function SuperAdminSetupView({ user, onComplete }: { user: User; onComplete: () => void }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const isReady = user && user.id && user.id !== 'anonymous';

    const handlePrepareAccount = () => {
      setIsLoading(true);
      if (!isReady) {
          toast({ title: "Authentication Error", description: "You must be logged in to prepare the account.", variant: "destructive" });
          setIsLoading(false);
          return;
      }

      const performSetup = async () => {
        try {
            const usersRef = collection(firestore, 'users');
            const residentsRef = collection(firestore, 'residents');
            
            const adminUsersQuery = query(usersRef, where('role', '==', 'admin'));
            const approvedResidentsQuery = query(residentsRef, where('approved', '==', true));

            const [adminUsersSnapshot, approvedResidentsSnapshot] = await Promise.all([
                getDocs(adminUsersQuery),
                getDocs(approvedResidentsQuery)
            ]);

            const batch = writeBatch(firestore);

            adminUsersSnapshot.forEach(doc => batch.delete(doc.ref));
            approvedResidentsSnapshot.forEach(doc => batch.delete(doc.ref));

            const userDocRef = doc(firestore, 'users', user.id);
            const residentRef = doc(firestore, 'residents', user.id);
            const address = `1 Super Admin Way`;
            const addressRef = doc(firestore, 'addresses', address);

            const userData = { 
                id: user.id,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                phone: user.phone || "",
                role: 'admin',
                createdAt: serverTimestamp(),
                notifications: { emailNotifications: true, notificationFrequency: "immediately" },
                subscriptions: { newsletters: true, events: true, alerts: true },
            };
            const residentData = {
                id: user.id,
                address: address,
                approved: true,
                userId: user.id,
                email: user.email,
                name: user.name,
                requestDate: new Date().toISOString(),
            };
            
            batch.set(addressRef, {}, { merge: true });
            batch.set(userDocRef, userData); 
            batch.set(residentRef, residentData); 
            
            batch.commit().then(() => {
                toast({
                    title: "Super Admin Account Created!",
                    description: "Your account is now a fully approved administrator. The page will now reload.",
                });
                onComplete();
            }).catch(async (serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: 'BATCH_WRITE',
                    operation: 'write',
                    requestResourceData: { 
                        note: "A batch write failed during the initial admin setup. This includes deleting old admins/residents and creating a new admin user, resident, and address record.",
                        userData: { ...userData, createdAt: new Date().toISOString() },
                        residentData,
                    },
                });
                errorEmitter.emit('permission-error', permissionError);
                setIsLoading(false);
            });

        } catch (readError) {
             const permissionError = new FirestorePermissionError({
                path: 'users and/or residents collection',
                operation: 'list',
                requestResourceData: { note: "Failed to read existing admin users or approved residents during initial setup." },
            });
            errorEmitter.emit('permission-error', permissionError);
            setIsLoading(false);
        }
      };

      performSetup();
    };

    return (
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader className="text-center">
            <Shield className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
                Become Super Admin
            </CardTitle>
            <CardDescription>
               No administrators were found for this application. As the first user, you can become the Super Admin.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-center text-sm text-muted-foreground mb-4">Click the button below to provision your account with full administrative privileges. This is a one-time action.</p>
            <Button onClick={handlePrepareAccount} disabled={isLoading || !isReady} className="w-full">
              {isLoading ? "Preparing Account..." : "Prepare My Admin Account"}
            </Button>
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
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isReady = user && user.id && user.id !== 'anonymous';

    const addressesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'addresses');
    }, [firestore]);
    const { data: addressDocs } = useCollection(addressesQuery);
  
    const availableAddresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

    const handleSubmit = () => {
        setIsSubmitting(true);
        if (!value) {
            toast({ title: "No Address Selected", description: "Please select your address.", variant: "destructive" });
            setIsSubmitting(false);
            return;
        }
        if (!isReady) {
            toast({ title: "Authentication Error", description: "You must be logged in to submit a request.", variant: "destructive" });
            setIsSubmitting(false);
            return;
        }

        const performSubmit = async () => {
            try {
                const q = query(collection(firestore, 'residents'), where("address", "==", value));
                const querySnapshot = await getDocs(q);
                if (!querySnapshot.empty) {
                    toast({ title: "Address Already Registered", description: "This address is already in use.", variant: "destructive" });
                    setIsSubmitting(false);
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

                setDoc(residentDocRef, dataToSet)
                    .then(() => {
                        setRequestSent(true);
                        toast({ title: "Request Sent!", description: "Your request has been sent for approval." });
                        setIsSubmitting(false);
                    })
                    .catch(async (serverError) => {
                        const permissionError = new FirestorePermissionError({
                            path: residentDocRef.path,
                            operation: 'create',
                            requestResourceData: { ...dataToSet, requestDate: new Date().toISOString() },
                        });
                        errorEmitter.emit('permission-error', permissionError);
                        setIsSubmitting(false);
                    });
            } catch (readError) {
                const permissionError = new FirestorePermissionError({
                    path: 'residents',
                    operation: 'list',
                    requestResourceData: { note: "Failed to query for existing addresses during approval request." },
                });
                errorEmitter.emit('permission-error', permissionError);
                setIsSubmitting(false);
            }
        };

        performSubmit();
    }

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
                    <Button variant="outline" role="combobox" className="w-full justify-between" disabled={isSubmitting}>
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
                <Button onClick={handleSubmit} disabled={isSubmitting || !isReady} className="w-full">
                  {isSubmitting ? "Sending Request..." : "Request to Join"}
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

function ApprovalFormStateController({ user, onComplete }: { user: User; onComplete: () => void }) {
    const { firestore } = useFirebase();
    
    const approvedResidentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'residents'), where('approved', '==', true), limit(1));
    }, [firestore]);
    
    const { data: approvedResidents, isLoading: approvedResidentsLoading } = useCollection(approvedResidentsQuery);
    
    if (approvedResidentsLoading) {
        return <PendingApprovalSkeleton />;
    }

    const systemHasApprovedResidents = approvedResidents && approvedResidents.length > 0;

    if (!systemHasApprovedResidents) {
        return <SuperAdminSetupView user={user} onComplete={onComplete} />;
    } else {
        return <StandardApprovalRequestView user={user} />;
    }
}


export function PendingApprovalForm() {
  const { user, isLoading } = useUser();
  const [isComplete, setIsComplete] = useState(false);
  
  const handleReload = () => {
    window.location.reload();
  };

  if (isLoading) {
    return <PendingApprovalSkeleton />;
  }

  if (!user || !user.id || user.id === 'anonymous') {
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
                  <Button onClick={handleReload} className="w-full">
                    Try Again
                  </Button>
              </CardContent>
          </Card>
      )
  }

  // If completion is signaled, show a message and reload.
  if (isComplete) {
    setTimeout(handleReload, 2000); // Auto-reload after 2 seconds
    return (
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader className="text-center">
          <Check className="mx-auto h-12 w-12 text-green-500" />
          <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
            Setup Complete!
          </CardTitle>
          <CardDescription>
            The page will now reload to apply your new permissions.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return <ApprovalFormStateController user={user} onComplete={() => setIsComplete(true)} />;
}
