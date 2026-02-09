
"use client";

import { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, ChevronsUpDown, Home } from "lucide-react";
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
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';

export function PendingApprovalForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { firestore } = useFirebase();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [requestSent, setRequestSent] = useState(false);
  
  const name = searchParams.get("name") || "New User";
  const email = searchParams.get("email") || "no-email@provided.com";
  const phone = searchParams.get("phone");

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

    if (!authUser) {
        toast({
            title: "Authentication Error",
            description: "You must be logged in to complete this step. Please try signing up again.",
            variant: "destructive",
        });
        return;
    }

    try {
        // Check if a resident already exists for this address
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

        const residentDocRef = doc(firestore, 'residents', authUser.uid);
        await setDoc(residentDocRef, {
            id: authUser.uid,
            name,
            email,
            phone: phone || null,
            address: value,
            approved: false, // Applications require admin approval
            userId: authUser.uid,
            requestDate: serverTimestamp(),
        });

        // We don't need to write to the 'users' collection here because that was done at signup.
        // We only create the 'resident' document to link the user to an address.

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

  return (
    <Card className="w-full max-w-lg shadow-2xl">
      <CardHeader className="text-center">
        <Home className="mx-auto h-12 w-12 text-primary" />
        <CardTitle className="mt-4 text-2xl font-bold font-headline tracking-tight">
          {requestSent ? "Request Sent!" : "One Last Step!"}
        </CardTitle>
        <CardDescription>
          {requestSent 
            ? "Your request to join the Silver Lake Portal has been sent. You will be notified once an admin has approved your account." 
            : "To complete your registration, please select your address to request access to the Silver Lake Portal."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {requestSent ? (
          <div className="text-center">
            <p className="text-muted-foreground mb-4">You can now close this page. We'll email you at your registered address upon approval.</p>
            <Button onClick={() => router.push('/')}>Back to Login</Button>
          </div>
        ) : (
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
      </CardContent>
    </Card>
  );
}
