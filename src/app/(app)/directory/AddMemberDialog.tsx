
'use client';

import { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ChevronsUpDown, Check, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface AddMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const initialFormState = {
  name: '',
  address: '',
  email: '',
  phone: '',
};

export function AddMemberDialog({ open, onOpenChange }: AddMemberDialogProps) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const [formData, setFormData] = useState(initialFormState);
  const [openAddressSelect, setOpenAddressSelect] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [debugPayload, setDebugPayload] = useState<string | null>(null);

  const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
  const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

  const handleClose = () => {
    setFormData(initialFormState);
    setDebugPayload(null);
    onOpenChange(false);
  };

  const getPayload = () => {
    return {
      name: formData.name,
      address: formData.address,
      email: formData.email,
      phone: formData.phone,
      avatar: `https://picsum.photos/seed/${encodeURIComponent(formData.name)}/100/100`,
      createdAt: serverTimestamp(),
    };
  };
  
  const handlePreviewPayload = () => {
    if (!formData.name || !formData.address) {
      toast({
        title: "Missing Information",
        description: "Please provide at least a name and address.",
        variant: "destructive",
      });
      return;
    }
    
    // Create a version of the payload for display
    const displayPayload = {
      name: formData.name,
      address: formData.address,
      email: formData.email,
      phone: formData.phone,
      avatar: `https://picsum.photos/seed/${encodeURIComponent(formData.name)}/100/100`,
      createdAt: "--- Firestore Server Timestamp ---" // Use a string placeholder for display
    };
    setDebugPayload(JSON.stringify(displayPayload, null, 2));
  };

  const handleConfirmAndAdd = async () => {
    if (!firestore) {
      toast({ title: "Database Error", description: "Could not connect to the database.", variant: "destructive" });
      return;
    }
    
    setIsSubmitting(true);
    const finalPayload = getPayload(); // Get the real payload with the serverTimestamp object

    try {
      await addDoc(collection(firestore, 'directoryMembers'), finalPayload);
      toast({
        title: "Member Added",
        description: `${formData.name} has been added to the directory.`,
      });
      handleClose();
    } catch (error) {
      console.error("Error adding member:", error);
      toast({
        title: "Submission Failed",
        description: "Could not add the member. Please check permissions and try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Offline Member</DialogTitle>
          <DialogDescription>
            Manually add a resident to the directory. They will not have login access. Email and phone are optional.
          </DialogDescription>
        </DialogHeader>

        {!debugPayload ? (
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Popover open={openAddressSelect} onOpenChange={setOpenAddressSelect}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" className="w-full justify-between" disabled={addressesLoading}>
                    {formData.address ? formData.address : "Select address..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width)] p-0">
                  <Command>
                    <CommandInput placeholder="Search address..." />
                    <CommandList>
                      <CommandEmpty>No available addresses found.</CommandEmpty>
                      <CommandGroup>
                        {addresses.map((address) => (
                          <CommandItem key={address} value={address} onSelect={(currentValue) => {
                            setFormData({ ...formData, address: currentValue });
                            setOpenAddressSelect(false);
                          }}>
                            <Check className={cn("mr-2 h-4 w-4", formData.address === address ? "opacity-100" : "opacity-0")} />
                            {address}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address (Optional)</Label>
              <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="name@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number (Optional)</Label>
              <Input id="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="(123) 456-7890" />
            </div>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <p className="text-sm text-muted-foreground">You are about to send the following data to the database. The `createdAt` field is a placeholder for a timestamp that will be generated on the server.</p>
            <pre className="p-4 bg-muted rounded-md text-sm overflow-x-auto">{debugPayload}</pre>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
          {!debugPayload ? (
            <Button type="button" onClick={handlePreviewPayload}>
              Preview & Add
            </Button>
          ) : (
            <Button type="button" onClick={handleConfirmAndAdd} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
              {isSubmitting ? 'Confirm & Add' : 'Confirm & Add'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
