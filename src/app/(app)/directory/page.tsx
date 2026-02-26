

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Shield, Settings as SettingsIcon, Trash2, Download, Mail, Phone, PlusCircle, ChevronsUpDown, Check, Pencil, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser, type User } from '@/context/user-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, setDoc, query, where, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

function ManageUserDialog({ userToManage, open, onOpenChange }: { userToManage: User; open: boolean; onOpenChange: (open: boolean) => void; }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [currentRole, setCurrentRole] = useState(userToManage.role);

    useEffect(() => {
        if (userToManage) {
            setCurrentRole(userToManage.role);
        }
    }, [userToManage]);

    const handleRoleChange = async (newRole: 'admin' | 'user') => {
        if (!firestore) return;

        const userDocRef = doc(firestore, 'users', userToManage.id);
        const payload = { role: newRole };
        
        // Optimistically update the UI
        const previousRole = userToManage.role;
        setCurrentRole(newRole);

        setDoc(userDocRef, payload, { merge: true })
            .then(() => {
                 toast({
                    title: "Role Updated",
                    description: `${userToManage.name}'s role has been changed to ${newRole}.`
                });
            })
            .catch(async (serverError) => {
                // Revert on failure
                setCurrentRole(previousRole); 
                const permissionError = new FirestorePermissionError({
                    path: userDocRef.path,
                    operation: 'update',
                    requestResourceData: payload
                });
                errorEmitter.emit('permission-error', permissionError);
            });
    };
    
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Manage Resident: {userToManage.name}</DialogTitle>
                    <DialogDescription>
                        Update the role for this resident within the {userToManage.address} household.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="flex items-center justify-between p-2 border rounded-md">
                        <div className="flex items-center gap-3">
                             <Avatar className="h-10 w-10">
                                 <AvatarImage src={userToManage.avatar || undefined} data-ai-hint="person portrait" />
                                 <AvatarFallback>{userToManage.name.charAt(0)}</AvatarFallback>
                             </Avatar>
                             <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{userToManage.name}</span>
                                  {currentRole === 'admin' && <Badge variant="secondary"><Shield className="h-3 w-3 mr-1"/>Admin</Badge>}
                                </div>
                                <span className="text-xs text-muted-foreground">{userToManage.email}</span>
                             </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <Select 
                                value={currentRole} 
                                onValueChange={(value: 'admin' | 'user') => handleRoleChange(value)}
                            >
                                <SelectTrigger className="w-[120px]">
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

function ResidentCardSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                    </div>
                </div>
                 <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

const initialManagedUserState = {
    id: '',
    name: '',
    email: '',
    phone: '',
    address: '',
};

function DirectoryPageContents() {
    const [searchTerm, setSearchTerm] = useState("");
    const [userToManage, setUserToManage] = useState<User | null>(null);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);
    
    const [isManagedUserDialogOpen, setIsManagedUserDialogOpen] = useState(false);
    const [editingManagedUser, setEditingManagedUser] = useState<User | null>(null);
    const [managedUserData, setManagedUserData] = useState(initialManagedUserState);
    const [openAddressSelect, setOpenAddressSelect] = useState(false);
    const [isSavingManagedUser, setIsSavingManagedUser] = useState(false);


    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('approved', '==', true));
    }, [firestore]);
    const { data: approvedUsers, isLoading } = useCollection<User>(usersQuery);

    const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
    const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

    const households = useMemo(() => {
        if (!approvedUsers) return {};
        
        const groupedByAddress = approvedUsers.reduce((acc, user) => {
            const address = user.address || 'Unknown Address';
            if (!acc[address]) {
                acc[address] = [];
            }
            acc[address].push(user);
            return acc;
        }, {} as Record<string, User[]>);

        const sortedAddresses = Object.keys(groupedByAddress).sort();
        
        const sortedHouseholds: Record<string, User[]> = {};
        for(const address of sortedAddresses) {
            sortedHouseholds[address] = groupedByAddress[address];
        }

        if (!searchTerm) return sortedHouseholds;

        const lowercasedTerm = searchTerm.toLowerCase();
        const filteredHouseholds: Record<string, User[]> = {};

        for (const address in sortedHouseholds) {
            const usersInHousehold = sortedHouseholds[address];
            const householdMatches = 
                address.toLowerCase().includes(lowercasedTerm) ||
                usersInHousehold.some(u => 
                    u.name.toLowerCase().includes(lowercasedTerm) ||
                    (u.email && u.email.toLowerCase().includes(lowercasedTerm)) ||
                    (u.phone && u.phone.toLowerCase().includes(lowercasedTerm))
                );

            if (householdMatches) {
                filteredHouseholds[address] = usersInHousehold;
            }
        }
        
        return filteredHouseholds;

    }, [searchTerm, approvedUsers]);
    
    const openManagedUserDialog = (user?: User) => {
        if (user) {
            setEditingManagedUser(user);
            setManagedUserData({
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone || '',
                address: user.address || '',
            });
        } else {
            setEditingManagedUser(null);
            setManagedUserData(initialManagedUserState);
        }
        setIsManagedUserDialogOpen(true);
    };

    const closeManagedUserDialog = () => {
        setIsManagedUserDialogOpen(false);
        setEditingManagedUser(null);
        setManagedUserData(initialManagedUserState);
    };
    
    const handleSaveManagedUser = () => {
        if (!firestore) return;
        if (!managedUserData.name || !managedUserData.address) {
            toast({ title: "Missing Information", description: "Name and address are required.", variant: "destructive" });
            return;
        }
    
        setIsSavingManagedUser(true);
        const isEditing = !!editingManagedUser;
        
        if (isEditing && editingManagedUser) {
            const payload = {
                name: managedUserData.name,
                email: managedUserData.email,
                phone: managedUserData.phone,
                address: managedUserData.address,
            };
            const userDocRef = doc(firestore, 'users', editingManagedUser.id);
            setDoc(userDocRef, payload, { merge: true })
                .then(() => {
                    toast({
                        title: "Resident Updated",
                        description: `The resident has been successfully updated.`
                    });
                    closeManagedUserDialog();
                })
                .catch((serverError) => {
                    const permissionError = new FirestorePermissionError({ path: userDocRef.path, operation: 'update', requestResourceData: payload });
                    errorEmitter.emit('permission-error', permissionError);
                    toast({ title: "Failed to Update Resident", description: "A permissions error occurred. Check the console for details.", variant: "destructive"});
                })
                .finally(() => {
                    setIsSavingManagedUser(false);
                });
        } else {
            const docRef = doc(collection(firestore, 'users'));
            const payload: any = {
                id: docRef.id,
                name: managedUserData.name,
                phone: managedUserData.phone,
                address: managedUserData.address,
                avatar: `https://picsum.photos/seed/${managedUserData.name.replace(/\s/g, '')}/100/100`,
                role: 'user',
                approved: true,
                isManaged: true,
                providerId: 'managed',
                createdAt: serverTimestamp(),
                requestDate: serverTimestamp(),
                notifications: { emailNotifications: false, notificationFrequency: "never" },
                subscriptions: { newsletters: false, events: false, alerts: false },
            };

            if (managedUserData.email) {
                payload.email = managedUserData.email;
            } else {
                payload.email = `managed-${docRef.id.substring(0, 8)}@placeholder.user`;
            }

            setDoc(docRef, payload)
                .then(() => {
                    toast({
                        title: "Resident Added",
                        description: `The resident has been successfully added to the directory.`
                    });
                    closeManagedUserDialog();
                })
                .catch((serverError) => {
                    console.error("Failed to add resident:", serverError);
                    const permissionError = new FirestorePermissionError({ path: docRef.path, operation: 'create', requestResourceData: payload });
                    errorEmitter.emit('permission-error', permissionError);
                    toast({ title: "Failed to Add Resident", description: "A permissions error occurred. Check the console for details.", variant: "destructive" });
                })
                .finally(() => {
                    setIsSavingManagedUser(false);
                });
        }
    };

    const handleDownloadCsv = () => {
        const headers = ["Name", "Email", "Phone", "Address", "Role"];
        const rows = (approvedUsers || []).map(res => [
                `"${res.name}"`,
                `"${res.email}"`,
                `"${res.phone || ''}"`,
                `"${res.address || ''}"`,
                `"${res.role}"`
            ].join(',')
        );

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-t' });
        const link = document.createElement('a');
        if (link.href) {
            URL.revokeObjectURL(link.href);
        }
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.setAttribute('download', `resident_directory_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDeleteUser = (userToDelete: User) => {
        if (!firestore) return;
        
        const userDocRef = doc(firestore, 'users', userToDelete.id);
        
        deleteDoc(userDocRef)
            .then(() => {
                toast({
                    title: "Resident Deleted",
                    description: `${userToDelete.name} has been removed from the directory.`,
                    variant: "destructive"
                });
            })
            .catch(async (serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: userDocRef.path,
                    operation: 'delete',
                });
                errorEmitter.emit('permission-error', permissionError);
            });
    };
    
    return (
        <>
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-lg font-semibold md:text-2xl font-headline">Resident Directory</h1>
            <div className="flex items-center gap-2 ml-auto">
                <div className="relative flex-1 md:grow-0">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search..."
                    className="w-full rounded-lg bg-card pl-8 md:w-[200px] lg:w-[320px]"
                    onChange={(e) => setSearchTerm(e.target.value)}
                    value={searchTerm}
                  />
                </div>
                 {user && user.role === 'admin' && (
                    <>
                        <Button variant="outline" onClick={handleDownloadCsv}>
                            <Download className="mr-2 h-4 w-4"/>
                            CSV
                        </Button>
                         <Button onClick={() => openManagedUserDialog()}>
                            <PlusCircle className="mr-2 h-4 w-4"/>
                            Add Resident
                        </Button>
                    </>
                )}
            </div>
          </div>
          <div
            className="flex-1 rounded-lg"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(isLoading || addressesLoading) && Array.from({ length: 8 }).map((_, i) => (
                    <ResidentCardSkeleton key={i} />
                ))}
                {!(isLoading || addressesLoading) && Object.entries(households).map(([address, residents]) => (
                    <Card key={address} className="flex flex-col">
                        <CardHeader>
                            <CardTitle>{address}</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col gap-4">
                            {residents.map((resident, index) => (
                                <React.Fragment key={resident.id}>
                                    {index > 0 && <Separator />}
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-12 w-12 border-2 border-card">
                                                <AvatarImage src={resident.avatar || undefined} data-ai-hint="person portrait" />
                                                <AvatarFallback>{resident.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="space-y-0.5">
                                                <div className="font-medium flex items-center gap-1.5">
                                                  {resident.name}
                                                  {resident.role === 'admin' && <Badge variant="secondary" className="gap-1"><Shield className="h-3 w-3"/>Admin</Badge>}
                                                  {resident.isManaged && <Badge variant="outline">Offline</Badge>}
                                                </div>
                                                {resident.email && !resident.email.includes('@placeholder.user') && <a href={`mailto:${resident.email}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                                                    <Mail className="w-3 h-3"/> {resident.email}
                                                </a>}
                                                {resident.phone && <a href={`tel:${resident.phone}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                                                    <Phone className="w-3 h-3"/> {resident.phone}
                                                </a>}
                                            </div>
                                        </div>
                                         {user && user.role === 'admin' && (
                                            <div className="flex items-center justify-end gap-2">
                                                {resident.isManaged ? (
                                                     <Button size="sm" variant="outline" onClick={() => openManagedUserDialog(resident)}>
                                                        <Pencil className="mr-2 h-4 w-4"/>
                                                        Edit
                                                    </Button>
                                                ) : (
                                                    <Button size="sm" variant="ghost" onClick={() => setUserToManage(resident)}>
                                                        <SettingsIcon className="mr-2 h-4 w-4"/>
                                                        Manage Role
                                                    </Button>
                                                )}
                                                <Button size="sm" variant="destructive" onClick={() => setUserToDelete(resident)}>
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    Delete
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </React.Fragment>
                            ))}
                        </CardContent>
                    </Card>
                ))}
                {!(isLoading || addressesLoading) && Object.keys(households).length === 0 && (
                    <div className="w-full text-center py-16 col-span-full">
                        <p className="text-muted-foreground">{searchTerm ? "No residents found matching your search." : "There are no approved residents in the directory yet."}</p>
                    </div>
                )}
            </div>
          </div>
          {userToManage && (
              <ManageUserDialog 
                userToManage={userToManage}
                open={!!userToManage}
                onOpenChange={(open) => !open && setUserToManage(null)}
              />
          )}
          {userToDelete && (
              <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the resident <span className="font-bold">{userToDelete.name}</span>. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setUserToDelete(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => {
                            if(userToDelete) handleDeleteUser(userToDelete);
                            setUserToDelete(null);
                        }}>
                            Continue
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
          )}
          <Dialog open={isManagedUserDialogOpen} onOpenChange={closeManagedUserDialog}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingManagedUser ? 'Edit' : 'Add'} Resident</DialogTitle>
                    <DialogDescription>
                        Enter the resident's information. Name and address are required.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                     <div className="space-y-2">
                        <Label htmlFor="managed-name">Full Name</Label>
                        <Input id="managed-name" value={managedUserData.name} onChange={(e) => setManagedUserData({...managedUserData, name: e.target.value})} />
                     </div>
                     <div className="space-y-2">
                        <Label htmlFor="managed-email">Email (Optional)</Label>
                        <Input id="managed-email" type="email" value={managedUserData.email} onChange={(e) => setManagedUserData({...managedUserData, email: e.target.value})} />
                     </div>
                      <div className="space-y-2">
                        <Label htmlFor="managed-phone">Phone (Optional)</Label>
                        <Input id="managed-phone" type="tel" value={managedUserData.phone} onChange={(e) => setManagedUserData({...managedUserData, phone: e.target.value})} />
                     </div>
                     <div className="space-y-2">
                        <Label>Address</Label>
                         <Popover open={openAddressSelect} onOpenChange={setOpenAddressSelect}>
                            <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full justify-between">
                                {managedUserData.address ? managedUserData.address : "Select address..."}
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
                                    <CommandItem key={address} value={address} onSelect={(currentValue) => { setManagedUserData({...managedUserData, address: currentValue }); setOpenAddressSelect(false); }}>
                                        <Check className={cn("mr-2 h-4 w-4", managedUserData.address === address ? "opacity-100" : "opacity-0")}/>
                                        {address}
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                                </CommandList>
                            </Command>
                            </PopoverContent>
                        </Popover>
                     </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={closeManagedUserDialog}>Cancel</Button>
                    <Button onClick={handleSaveManagedUser} disabled={isSavingManagedUser}>
                        {isSavingManagedUser ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {isSavingManagedUser ? 'Saving...' : editingManagedUser ? 'Save Changes' : 'Add Resident'}
                    </Button>
                </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
    );
}

export default function DirectoryPage() {
    const { isLoading: isUserLoading } = useUser();

    if (isUserLoading) {
        return (
            <>
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-lg font-semibold md:text-2xl font-headline">Resident Directory</h1>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     {Array.from({ length: 8 }).map((_, i) => (
                        <ResidentCardSkeleton key={i} />
                     ))}
                 </div>
            </>
        )
    }

    return <DirectoryPageContents />;
}

    
