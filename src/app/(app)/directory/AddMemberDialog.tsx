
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';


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
  const [showPayloadDialog, setShowPayloadDialog] = useState(false);
  const [payloadToShow, setPayloadToShow] = useState("");

  const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
  const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

  const handleClose = () => {
    setFormData(initialFormState);
    onOpenChange(false);
  };
  
  const handleShowPayload = () => {
    if (!formData.name || !formData.address) {
      toast({
        title: "Missing Information",
        description: "Please provide a name and address to generate the payload.",
        variant: "destructive",
      });
      return;
    }

    // This payload is for display only.
    // The `createdAt` field is a live Date object. JSON.stringify will convert it to an ISO string for the preview.
    // The actual data sent to the Firestore SDK would be the Date object itself.
    const payload = {
      name: formData.name,
      address: formData.address,
      email: formData.email,
      phone: formData.phone,
      avatar: `https://picsum.photos/seed/${encodeURIComponent(formData.name)}/100/100`,
      createdAt: new Date(),
    };

    setPayloadToShow(JSON.stringify(payload, null, 2));
    setShowPayloadDialog(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Offline Member</DialogTitle>
            <DialogDescription>
              Manually add a resident to the directory. They will not have login access. Email and phone are optional.
            </DialogDescription>
          </DialogHeader>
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
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
            <Button type="button" onClick={handleShowPayload}>
                Show Payload to Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showPayloadDialog} onOpenChange={setShowPayloadDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Payload for Verification</AlertDialogTitle>
            <AlertDialogDescription>
              The `createdAt` field shows as a string here because this is a JSON preview. The actual data sent to Firestore will be a JavaScript `Date` object, which Firestore will correctly convert into the `timestamp` format you see in the database. This avoids client/server time differences and matches the working format.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <pre className="mt-2 w-full rounded-md bg-muted p-4">
            <code className="text-muted-foreground">{payloadToShow}</code>
          </pre>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowPayloadDialog(false)}>Got it</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
