
"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown, Loader2, PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { addDirectoryMember } from './member-actions';
import type { User } from '@/context/user-context';

interface AddMemberDialogProps {
  user: User;
  addresses: string[];
}

export function AddMemberDialog({ user, addresses }: AddMemberDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const initialNewMemberState = { name: "", address: "", email: "", phone: "" };
  const [newMember, setNewMember] = useState(initialNewMemberState);
  const [openNewMemberAddressSelect, setOpenNewMemberAddressSelect] = useState(false);

  const handleSaveNewMember = async () => {
    if (!newMember.name || !newMember.address) {
      toast({ title: "Missing Information", description: "Name and Address are required.", variant: "destructive" });
      return;
    }
    if (!user) {
      toast({ title: "Authentication Error", description: "You must be logged in.", variant: "destructive" });
      return;
    }

    setIsAddingMember(true);
    const result = await addDirectoryMember({
      memberData: newMember,
      adminUserId: user.id,
    });
    setIsAddingMember(false);

    if (result.success) {
      toast({ title: "Member Added", description: `${newMember.name} has been added to the directory.` });
      setOpen(false);
      setNewMember(initialNewMemberState);
    } else {
      toast({ title: "Failed to Add Member", description: result.error || "An unknown error occurred.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) {
        setNewMember(initialNewMemberState);
      }
    }}>
      <DialogTrigger asChild>
        <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Offline Member
        </Button>
      </DialogTrigger>
      <DialogContent>
          <DialogHeader>
              <DialogTitle>Add Offline Member</DialogTitle>
              <DialogDescription>
                  Manually add a resident to the directory who did not sign up online. They will not have login credentials.
              </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
              <div className="space-y-2">
                  <Label htmlFor="new-member-name">Full Name (Required)</Label>
                  <Input id="new-member-name" value={newMember.name} onChange={(e) => setNewMember({ ...newMember, name: e.target.value })} />
              </div>
               <div className="space-y-2">
                  <Label htmlFor="new-member-address">Address (Required)</Label>
                  <Popover open={openNewMemberAddressSelect} onOpenChange={setOpenNewMemberAddressSelect}>
                      <PopoverTrigger asChild>
                          <Button variant="outline" role="combobox" className="w-full justify-between">
                              {newMember.address ? newMember.address : "Select an address..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width)] p-0">
                          <Command>
                              <CommandInput placeholder="Search addresses..." />
                              <CommandList>
                              <CommandEmpty>No addresses found.</CommandEmpty>
                              <CommandGroup>
                                  {addresses.map((address) => (
                                      <CommandItem
                                          key={address}
                                          value={address}
                                          onSelect={(currentValue) => {
                                              setNewMember({ ...newMember, address: currentValue });
                                              setOpenNewMemberAddressSelect(false);
                                          }}
                                      >
                                          <Check className={cn("mr-2 h-4 w-4", newMember.address === address ? "opacity-100" : "opacity-0")} />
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
                  <Label htmlFor="new-member-email">Email (Optional)</Label>
                  <Input id="new-member-email" type="email" value={newMember.email} onChange={(e) => setNewMember({ ...newMember, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="new-member-phone">Phone (Optional)</Label>
                  <Input id="new-member-phone" type="tel" value={newMember.phone} onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })} />
              </div>
          </div>
          <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveNewMember} disabled={isAddingMember}>
                {isAddingMember ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                {isAddingMember ? 'Adding...' : 'Add Member'}
              </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
