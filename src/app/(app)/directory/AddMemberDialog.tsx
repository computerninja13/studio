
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
import { Loader2 } from 'lucide-react';
import type { ManualMember } from '@/context/residents-context';

export function AddMemberDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { firestore } = useFirebase();
    const { toast } = useToast();

    const handleAddMember = async () => {
        if (!name || !address) {
            toast({
                title: "Missing Information",
                description: "Please provide a name and address.",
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
                address,
                role: 'user',
                providerId: 'manual',
            };
            await addDoc(collection(firestore, 'manualMembers'), newMember);
            toast({
                title: "Member Added",
                description: `${name} has been added to the directory.`
            });
            closeDialog();
        } catch (error) {
            console.error("Error adding member:", error);
            toast({
                title: "Error",
                description: "Could not add the member. Please check permissions and try again.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const closeDialog = () => {
        setName('');
        setAddress('');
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
                        <Label htmlFor="address">Address</Label>
                        <Input
                            id="address"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="123 Main Street"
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
