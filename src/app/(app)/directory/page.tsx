

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Shield, Settings as SettingsIcon, Trash2, Download, Mail, Phone } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser, type User } from '@/context/user-context';
import { type Resident } from '@/context/residents-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, setDoc, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

type DirectoryMember = {
    id: string;
    name: string;
    address: string;
    email: string | null;
    phone: string | null;
    avatar: string | null;
    role: 'admin' | 'user' | 'offline';
    sourceCollection: 'users' | 'residents';
}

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

function DirectoryPageContents() {
    const [searchTerm, setSearchTerm] = useState("");
    const [userToManage, setUserToManage] = useState<User | null>(null);
    const [userToDelete, setUserToDelete] = useState<DirectoryMember | null>(null);
    
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('approved', '==', true));
    }, [firestore]);
    const { data: approvedUsers, isLoading: usersLoading } = useCollection<User>(usersQuery);

    const residentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'residents');
    }, [firestore]);
    const { data: offlineResidents, isLoading: residentsLoading } = useCollection<Resident>(residentsQuery);

    const isLoading = usersLoading || residentsLoading;

    const households = useMemo(() => {
        const onlineDirectoryMembers: DirectoryMember[] = (approvedUsers || []).map(u => ({
            id: u.id,
            name: u.name,
            address: u.address || 'Unknown Address',
            email: u.email || null,
            phone: u.phone || null,
            avatar: u.avatar || null,
            role: u.role,
            sourceCollection: 'users',
        }));

        const offlineDirectoryMembers: DirectoryMember[] = (offlineResidents || []).map(r => ({
            id: r.id,
            name: r.name,
            address: r.address,
            email: r.email || null,
            phone: r.phone || null,
            avatar: `https://picsum.photos/seed/${r.name.replace(/\s/g, '')}/100/100`, // Generate placeholder avatar
            role: 'offline',
            sourceCollection: 'residents',
        }));

        const allMembers: DirectoryMember[] = [...onlineDirectoryMembers, ...offlineDirectoryMembers];
        
        const groupedByAddress = allMembers.reduce((acc, member) => {
            const address = member.address || 'Unknown Address';
            if (!acc[address]) {
                acc[address] = [];
            }
            acc[address].push(member);
            return acc;
        }, {} as Record<string, DirectoryMember[]>);

        const sortedAddresses = Object.keys(groupedByAddress).sort();
        
        const sortedHouseholds: Record<string, DirectoryMember[]> = {};
        for(const address of sortedAddresses) {
            sortedHouseholds[address] = groupedByAddress[address];
        }

        if (!searchTerm) return sortedHouseholds;

        const lowercasedTerm = searchTerm.toLowerCase();
        const filteredHouseholds: Record<string, DirectoryMember[]> = {};

        for (const address in sortedHouseholds) {
            const membersInHousehold = sortedHouseholds[address];
            const householdMatches = 
                address.toLowerCase().includes(lowercasedTerm) ||
                membersInHousehold.some(m => 
                    m.name.toLowerCase().includes(lowercasedTerm) ||
                    (m.email && m.email.toLowerCase().includes(lowercasedTerm)) ||
                    (m.phone && m.phone.toLowerCase().includes(lowercasedTerm))
                );

            if (householdMatches) {
                filteredHouseholds[address] = membersInHousehold;
            }
        }
        
        return filteredHouseholds;

    }, [searchTerm, approvedUsers, offlineResidents]);
    
    const handleDownloadCsv = () => {
        const headers = ["Name", "Email", "Phone", "Address", "Role"];
        const householdValues = Object.values(households);
        const allVisibleMembers = householdValues.flat();
        
        const rows = allVisibleMembers.map(res => [
                `"${res.name}"`,
                `"${res.email || ''}"`,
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

    const handleDeleteUser = (userToDelete: DirectoryMember) => {
        if (!firestore) return;
        
        const docRef = doc(firestore, userToDelete.sourceCollection, userToDelete.id);
        
        deleteDoc(docRef)
            .then(() => {
                toast({
                    title: "Resident Deleted",
                    description: `${userToDelete.name} has been removed from the directory.`,
                    variant: "destructive"
                });
            })
            .catch(async (serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: docRef.path,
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
                    <Button variant="outline" onClick={handleDownloadCsv}>
                        <Download className="mr-2 h-4 w-4"/>
                        CSV
                    </Button>
                )}
            </div>
          </div>
          <div
            className="flex-1 rounded-lg"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading && Array.from({ length: 8 }).map((_, i) => (
                    <ResidentCardSkeleton key={i} />
                ))}
                {!isLoading && Object.entries(households).map(([address, residents]) => (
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
                                                  {resident.role === 'offline' && <Badge variant="outline">Offline</Badge>}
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
                                                {resident.role !== 'offline' && (
                                                    <Button size="sm" variant="ghost" onClick={() => {
                                                        const userToManage = approvedUsers?.find(u => u.id === resident.id);
                                                        if (userToManage) {
                                                            setUserToManage(userToManage);
                                                        }
                                                    }}>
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
                {!isLoading && Object.keys(households).length === 0 && (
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

    
