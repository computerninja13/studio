

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Shield, Settings as SettingsIcon, Trash2, Download, Mail, Phone, User as UserIcon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser, type User } from '@/context/user-context';
import { type OfflineResident } from '@/context/residents-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, setDoc, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// Combined type for rendering
type CombinedResident = (User & { isOnline: true }) | (OfflineResident & { isOnline: false });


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
    const [residentToDelete, setResidentToDelete] = useState<CombinedResident | null>(null);
    
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();

    // Fetch online users
    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('approved', '==', true));
    }, [firestore]);
    const { data: approvedUsers, isLoading: usersLoading } = useCollection<User>(usersQuery);

    // Fetch offline residents
    const offlineResidentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'offline_residents');
    }, [firestore]);
    const { data: offlineResidents, isLoading: offlineResidentsLoading } = useCollection<OfflineResident>(offlineResidentsQuery);

    const isLoading = usersLoading || offlineResidentsLoading;

    const households = useMemo(() => {
        const online: CombinedResident[] = (approvedUsers || []).map(u => ({ ...u, isOnline: true }));
        const offline: CombinedResident[] = (offlineResidents || []).map(r => ({ ...r, isOnline: false }));
        const allMembers = [...online, ...offline];
        
        const groupedByAddress = allMembers.reduce((acc, member) => {
            const address = member.address || 'Unknown Address';
            if (!acc[address]) {
                acc[address] = [];
            }
            acc[address].push(member);
            return acc;
        }, {} as Record<string, CombinedResident[]>);

        const sortedAddresses = Object.keys(groupedByAddress).sort();
        
        const sortedHouseholds: Record<string, CombinedResident[]> = {};
        for(const address of sortedAddresses) {
            sortedHouseholds[address] = groupedByAddress[address];
        }

        if (!searchTerm) return sortedHouseholds;

        const lowercasedTerm = searchTerm.toLowerCase();
        const filteredHouseholds: Record<string, CombinedResident[]> = {};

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
                `"${res.isOnline ? res.role : 'Offline'}"`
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

    const handleDeleteClick = (resident: CombinedResident) => {
        setResidentToDelete(resident);
    };

    const confirmDelete = async () => {
        if (!residentToDelete) return;
        if (!user || user.role !== 'admin') {
            toast({ title: "Permission Denied", description: "You must be an admin to delete residents.", variant: "destructive" });
            setResidentToDelete(null);
            return;
        }
        if (!firestore) return;
    
        if (residentToDelete.isOnline) {
            const docRef = doc(firestore, 'users', residentToDelete.id);
            deleteDoc(docRef)
                .then(() => {
                    toast({
                        title: "Resident Deleted",
                        description: `${residentToDelete.name} has been removed from the directory.`,
                        variant: "destructive"
                    });
                })
                .catch(async () => {
                    const permissionError = new FirestorePermissionError({ path: docRef.path, operation: 'delete' });
                    errorEmitter.emit('permission-error', permissionError);
                });
        } else {
            const docRef = doc(firestore, 'offline_residents', residentToDelete.id);
            deleteDoc(docRef)
                .then(() => {
                     toast({
                        title: "Resident Deleted",
                        description: `${residentToDelete.name} has been removed from the directory.`,
                        variant: "destructive"
                    });
                })
                .catch(async () => {
                     const permissionError = new FirestorePermissionError({ path: docRef.path, operation: 'delete' });
                    errorEmitter.emit('permission-error', permissionError);
                });
        }
        setResidentToDelete(null);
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
                                            {resident.isOnline ? (
                                                <Avatar className="h-12 w-12 border-2 border-card">
                                                    <AvatarImage src={resident.avatar || undefined} data-ai-hint="person portrait" />
                                                    <AvatarFallback>{resident.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                            ) : (
                                                <Avatar className="h-12 w-12 border-2 border-card">
                                                    <AvatarFallback><UserIcon className="text-muted-foreground" /></AvatarFallback>
                                                </Avatar>
                                            )}
                                            <div className="space-y-0.5">
                                                <div className="font-medium flex items-center gap-1.5">
                                                  {resident.name}
                                                  {resident.isOnline && resident.role === 'admin' && <Badge variant="secondary" className="gap-1"><Shield className="h-3 w-3"/>Admin</Badge>}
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
                                                {resident.isOnline && (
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
                                                <Button size="sm" variant="destructive" onClick={() => handleDeleteClick(resident)}>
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
          {residentToDelete && (
              <AlertDialog open={!!residentToDelete} onOpenChange={(open) => !open && setResidentToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the resident <span className="font-bold">{residentToDelete.name}</span>. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setResidentToDelete(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete}>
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

    

    