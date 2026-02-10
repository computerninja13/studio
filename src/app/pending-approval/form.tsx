
"use client";

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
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
import { useFirebase, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs, writeBatch } from 'firebase/firestore';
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
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user: authUser, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [requestSent, setRequestSent] = useState(false);
  
  const addressesQuery = useMemoFirebase(() => {
      if (!firestore) return null;
      return collection(firestore, 'addresses');
  }, [firestore]);
  const { data: addressDocs } = useCollection(addressesQuery);

  const availableAddresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

  const handleSubmit = async () => {
    if (!value) {
      toast({
        title: "No Address Selected",
        description: "Please select your address from the list.",
        variant: "destructive",
      });
      return;
    }

    if (!authUser || authUser.id === 'anonymous' || !firestore) {
        toast({
            title: "Authentication Error",
            description: "You must be logged in to complete this step. Please try signing up again.",
            variant: "destructive",
        });
        return;
    }

    try {
        const q = query(collection(firestore, 'residents'), where("address", "==", value));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            toast({
                title: "Address Already Registered",
                description: "This address is already associated with a resident. Please contact an admin if you believe this is an error.",
                variant: "destructive",
            });
            return;
        }

        const residentDocRef = doc(firestore, 'residents', authUser.id);
        await setDoc(residentDocRef, {
            id: authUser.id,
            name: authUser.name,
            email: authUser.email,
            phone: authUser.phone || null,
            address: value,
            approved: false,
            userId: authUser.id,
            requestDate: serverTimestamp(),
        });

        setRequestSent(true);
        toast({
            title: "Request Sent!",
            description: "Your request has been sent to the association admin for approval.",
        });

    } catch (error) {
        console.error("Failed to submit application:", error);
        toast({
            title: "Submission Failed",
            description: "Could not submit your application. Please try again.",
            variant: "destructive",
        });
    }
  };

  if (isUserLoading || !authUser) {
    return <PendingApprovalSkeleton />;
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
            : `Welcome, ${authUser.name}! To complete your registration, please select your address to request access.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!requestSent && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="font-medium">Select Your Address</p>
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between"
                  >
                    {value
                      ? availableAddresses.find((address) => address === value)
                      : "Select address..."}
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
                          <CommandItem
                            key={address}
                            value={address}
                            onSelect={(currentValue) => {
                              setValue(currentValue === value ? "" : currentValue);
                              setOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                value === address ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {address}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <Button onClick={handleSubmit} className="w-full">
              Request to Join
            </Button>
          </div>
        )}

        {requestSent && (
          <div className="text-center">
            <p className="text-muted-foreground mb-4">You can now close this page. We'll email you upon approval.</p>
            <Button onClick={() => router.push('/')}>Back to Login</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
