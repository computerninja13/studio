
"use client";

import { useState } from 'react';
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
import { useFirebase } from '@/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react';
import type { ManualMember } from '@/context/residents-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';

export function AddMemberDialog({ open, onOpenChange, addresses }: { open: boolean; onOpenChange: (open: boolean) => void, addresses: string[] }) {
    const [name, setName] = useState('');
    const [selectedAddress, setSelectedAddress] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { firestore } = useFirebase();
    const { toast } = useToast();

    const handleAddMember = async () => {
        if (!name || !selectedAddress) {
            toast({
                title: "Missing Information",
                description: "Please provide a name and select an address.",
                variant: "destructive"
            });
            return;
        }

        if (!firestore) {
            toast({
                title: "Error",
                description: "Cannot connect to the database.",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);
        try {
            const newMember: Omit<ManualMember, 'id'> = {
                name,
                address: selectedAddress,
                role: 'user',
                providerId: 'manual',
            };

            if (email) {
                newMember.email = email;
            }
            if (phone) {
                newMember.phone = phone;
            }

            await addDoc(collection(firestore, 'manualMembers'), newMember);
            toast({
                title: "Member Added",
                description: `${name} has been added to the directory.`
            });
            closeDialog();
        } catch (error: any) {
            console.error("Error adding member:", error);
            toast({
                title: "Error Adding Member",
                description: "Could not add the member. Please see the console for details.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const closeDialog = () => {
        setName('');
        setSelectedAddress('');
        setEmail('');
        setPhone('');
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add Manual Member</DialogTitle>
                    <DialogDescription>
                        Add a resident who does not have a login account. Their name and address will appear in the directory.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="John Doe"
                        />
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
                                  {addresses.map((address) => (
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
                     <div className="space-y-2">
                        <Label htmlFor="email">Email (Optional)</Label>
                        <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@example.com"
                        />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="phone">Phone (Optional)</Label>
                        <Input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="(555) 555-5555"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={closeDialog}>Cancel</Button>
                    <Button onClick={handleAddMember} disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSubmitting ? 'Adding...' : 'Add Member'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
