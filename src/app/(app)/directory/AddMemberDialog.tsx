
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
import { Loader2, ChevronsUpDown, Check, Copy } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';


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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openAddressSelect, setOpenAddressSelect] = useState(false);
  
  const [payloadToShow, setPayloadToShow] = useState<string | null>(null);
  const [isPayloadDialogOpen, setIsPayloadDialogOpen] = useState(false);
  
  const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
  const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

  const handleClose = () => {
    setFormData(initialFormState);
    onOpenChange(false);
  };
  
  const handleShowPayload = async () => {
    if (!formData.name || !formData.address) {
      toast({
        title: "Missing Required Fields",
        description: "Please provide a name and address.",
        variant: "destructive",
      });
      return;
    }

    const newMemberPayload = {
      name: formData.name,
      address: formData.address,
      email: formData.email || "",
      phone: formData.phone || "",
      avatar: `https://picsum.photos/seed/${encodeURIComponent(formData.name)}/100/100`,
      createdAt: new Date(),
    };
    
    const payloadString = JSON.stringify(newMemberPayload, null, 2);

    try {
        await navigator.clipboard.writeText(payloadString);
        toast({
            title: "Payload Copied to Clipboard",
            description: "You can now paste this payload to compare it."
        });
    } catch (err) {
        toast({
            title: "Could Not Copy",
            description: "The payload is visible in the dialog.",
            variant: "destructive"
        });
    }
    
    setPayloadToShow(payloadString);
    setIsPayloadDialogOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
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
            <Button type="submit" onClick={handleShowPayload}>
              Show Payload for Verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isPayloadDialogOpen} onOpenChange={setIsPayloadDialogOpen}>
          <AlertDialogContent className="max-w-2xl">
              <AlertDialogHeader>
                  <AlertDialogTitle>Generated Data Payload</AlertDialogTitle>
                  <AlertDialogDescription>
                      This is the data being prepared. The Firebase SDK converts the JavaScript `Date` object for `createdAt` into a native Firestore `timestamp` upon saving.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="mt-4 bg-muted p-4 rounded-md max-h-64 overflow-auto">
                  <pre className="text-sm whitespace-pre-wrap"><code>{payloadToShow}</code></pre>
              </div>
              <AlertDialogFooter>
                  <Button variant="outline" onClick={() => setIsPayloadDialogOpen(false)}>Close</Button>
                  <Button onClick={async () => {
                      if (payloadToShow) {
                          await navigator.clipboard.writeText(payloadToShow);
                          toast({ title: "Payload Copied", description: "The JSON payload has been copied to your clipboard." });
                      }
                  }}>
                      <Copy className="mr-2" />
                      Copy Again
                  </Button>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
