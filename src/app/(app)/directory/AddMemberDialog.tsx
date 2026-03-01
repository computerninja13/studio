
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
import { collection, addDoc, Timestamp } from 'firebase/firestore';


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
  
  const [isPayloadDialogOpen, setIsPayloadDialogOpen] = useState(false);
  const [payloadToShow, setPayloadToShow] = useState('');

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
        title: "Missing Required Fields",
        description: "Please provide a name and address to generate the payload.",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      name: formData.name,
      address: formData.address,
      email: formData.email,
      phone: formData.phone,
      avatar: `https://picsum.photos/seed/${encodeURIComponent(formData.name)}/100/100`,
      createdAt: Timestamp.fromDate(new Date()),
    };

    // The 'replacer' function handles the Timestamp object for display.
    const replacer = (key: any, value: any) => {
        if (value instanceof Timestamp) {
            return {
                _seconds: value.seconds,
                _nanoseconds: value.nanoseconds,
                note: "This is a Firestore Timestamp object",
            };
        }
        return value;
    };

    setPayloadToShow(JSON.stringify(payload, replacer, 2));
    setIsPayloadDialogOpen(true);
    navigator.clipboard.writeText(JSON.stringify(payload, replacer, 2));
    toast({
      title: "Payload Generated",
      description: "The data payload has been copied to your clipboard.",
    });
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
            <Button type="button" onClick={handleShowPayload}>Show Payload to Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={isPayloadDialogOpen} onOpenChange={setIsPayloadDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle>Generated Payload for Verification</DialogTitle>
                <DialogDescription>
                    This is the data that will be sent to Firestore. The `createdAt` field is a native Firestore Timestamp object.
                </DialogDescription>
            </DialogHeader>
            <pre className="mt-2 w-full rounded-md bg-slate-950 p-4 overflow-x-auto">
                <code className="text-white">{payloadToShow}</code>
            </pre>
            <DialogFooter>
                <Button onClick={() => setIsPayloadDialogOpen(false)}>Close</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
