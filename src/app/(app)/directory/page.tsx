
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Shield, Settings as SettingsIcon, Trash2, Download, Mail, Phone, PlusCircle, Users } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription as DialogDesc, DialogHeader, DialogTitle as DialogT } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser, type User } from '@/context/user-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, setDoc, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { AddMemberDialog } from './AddMemberDialog';
import type { ManualMember, BoardMember as BoardMemberType } from '@/context/residents-context';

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
        const userRef = doc(firestore, 'users', userToManage.id);
        await setDoc(userRef, { role: newRole }, { merge: true });
        toast({
            title: "Role Updated",
            description: `${userToManage.name}'s role has been changed to ${newRole}.`
        });
    };
    
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogT>Manage Resident: {userToManage.name}</DialogT>
                    <DialogDesc>
                        Update the role for this resident within the {userToManage.address} household.
                    </DialogDesc>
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
    const [userToDelete, setUserToDelete] = useState<(User | ManualMember) | null>(null);
    const [isAddMemberDialogOpen, setIsAddMemberDialogOpen] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    
    const { firestore } = useFirebase();
    const { user, isLoading: isUserLoading } = useUser();
    const { toast } = useToast();

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('approved', '==', true));
    }, [firestore]);
    const { data: approvedUsers, isLoading: usersLoading } = useCollection<User>(usersQuery);

    const manualMembersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'manualMembers');
    }, [firestore]);
    const { data: manualMembers, isLoading: manualMembersLoading } = useCollection<ManualMember>(manualMembersQuery);

    const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
    const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
    const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

    const boardMembersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'boardMembers') : null, [firestore]);
    const { data: boardMembers, isLoading: boardMembersLoading } = useCollection<BoardMemberType>(boardMembersQuery);

    const boardMemberIds = useMemo(() => new Set((boardMembers || []).map(m => m.userId)), [boardMembers]);

    const households = useMemo(() => {
        const onlineMembers: User[] = approvedUsers || [];
        const offlineMembers: ManualMember[] = manualMembers || [];
        const allMembers = [...onlineMembers, ...offlineMembers];

        if (!allMembers.length) return {};

        const groupedByAddress = allMembers.reduce((acc, member) => {
            const address = member.address || 'Unknown Address';
            if (!acc[address]) {
                acc[address] = [];
            }
            acc[address].push(member);
            return acc;
        }, {} as Record<string, (User | ManualMember)[]>);

        const sortedAddresses = Object.keys(groupedByAddress).sort();
        
        const sortedHouseholds: Record<string, (User | ManualMember)[]> = {};
        for(const address of sortedAddresses) {
            sortedHouseholds[address] = groupedByAddress[address];
        }

        if (!searchTerm) return sortedHouseholds;

        const lowercasedTerm = searchTerm.toLowerCase();
        const filteredHouseholds: Record<string, (User | ManualMember)[]> = {};

        for (const address in sortedHouseholds) {
            const membersInHousehold = sortedHouseholds[address];
            const householdMatches = 
                address.toLowerCase().includes(lowercasedTerm) ||
                membersInHousehold.some(m => 
                    m.name.toLowerCase().includes(lowercasedTerm) ||
                    ('email' in m && m.email && m.email.toLowerCase().includes(lowercasedTerm)) ||
                    ('phone' in m && m.phone && m.phone.toLowerCase().includes(lowercasedTerm))
                );

            if (householdMatches) {
                filteredHouseholds[address] = membersInHousehold;
            }
        }
        
        return filteredHouseholds;

    }, [searchTerm, approvedUsers, manualMembers]);
    
    const handleDownloadCsv = () => {
        const headers = ["Name", "Email", "Phone", "Address", "Role"];
        const householdValues = Object.values(households);
        const allVisibleMembers = householdValues.flat();
        
        const rows = allVisibleMembers.map(res => [
                `"${res.name}"`,
                `"${'email' in res ? res.email || '' : ''}"`,
                `"${'phone' in res ? res.phone || '' : ''}"`,
                `"${res.address || ''}"`,
                `"${res.role || 'user'}"`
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

    const handleDeleteClick = (resident: User | ManualMember) => {
        setUserToDelete(resident);
    };

    const confirmDelete = async () => {
        if (!userToDelete || !firestore) return;
        
        const collectionName = userToDelete.providerId === 'manual' ? 'manualMembers' : 'users';
        const docRef = doc(firestore, collectionName, userToDelete.id);

        try {
            await deleteDoc(docRef);
            toast({
                title: "Resident Deleted",
                description: `${userToDelete.name} has been removed from the directory.`,
                variant: "destructive"
            });
        } catch (error: any) {
            console.error("Error deleting resident:", error);
            toast({
                title: "Deletion Failed",
                description: "Could not remove the resident. " + error.message,
                variant: "destructive"
            });
        } finally {
            setUserToDelete(null);
        }
    };
    
    const isLoading = usersLoading || isUserLoading || manualMembersLoading || addressesLoading || boardMembersLoading;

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
                          <Button variant="outline" onClick={() => setIsAddMemberDialogOpen(true)}>
                              <PlusCircle className="mr-2 h-4 w-4"/>
                              Add Member
                          </Button>
                          <Button variant="outline" onClick={handleDownloadCsv}>
                              <Download className="mr-2 h-4 w-4"/>
                              CSV
                          </Button>
                        </>
                    )}
                </div>
            </div>
          
            <div
                className="flex-1 rounded-lg mt-6"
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
                                                <Avatar
                                                    className="h-12 w-12 border-2 border-card cursor-pointer hover:opacity-80 transition-opacity"
                                                    onClick={() => 'avatar' in resident && resident.avatar && setSelectedImage(resident.avatar as string)}
                                                >
                                                    <AvatarImage src={'avatar' in resident ? resident.avatar || undefined : undefined} data-ai-hint="person portrait" />
                                                    <AvatarFallback>{resident.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                
                                                <div className="space-y-0.5">
                                                    <div className="font-medium flex items-center gap-1.5">
                                                      {resident.name}
                                                      {resident.role === 'admin' && <Badge variant="secondary" className="gap-1"><Shield className="h-3 w-3"/>Admin</Badge>}
                                                      {boardMemberIds.has(resident.id) && <Badge variant="secondary" className="gap-1"><Users className="h-3 w-3"/>Board</Badge>}
                                                    </div>
                                                    {'email' in resident && resident.email && <a href={`mailto:${resident.email}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                                                        <Mail className="w-3 h-3"/> {resident.email}
                                                    </a>}
                                                    {'phone' in resident && resident.phone && <a href={`tel:${resident.phone}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                                                        <Phone className="w-3 h-3"/> {resident.phone}
                                                    </a>}
                                                </div>
                                            </div>
                                             {user && user.role === 'admin' && 'providerId' in resident && resident.providerId !== 'manual' && (
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button size="sm" variant="ghost" onClick={() => setUserToManage(resident as User)}>
                                                        <SettingsIcon className="mr-2 h-4 w-4"/>
                                                        Manage Role
                                                    </Button>
                                                </div>
                                            )}
                                             {user && user.role === 'admin' && (
                                                 <div className="flex items-center justify-end">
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
             <AddMemberDialog
                open={isAddMemberDialogOpen}
                onOpenChange={setIsAddMemberDialogOpen}
                addresses={addresses}
             />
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
                            <AlertDialogAction onClick={confirmDelete}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
             <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
                <DialogContent className="p-0 bg-transparent border-0 w-auto h-auto max-w-[90vw] max-h-[90vh]">
                    <DialogHeader className="sr-only">
                        <DialogT>Enlarged Resident Avatar</DialogT>
                        <DialogDesc>An enlarged view of a resident's avatar image.</DialogDesc>
                    </DialogHeader>
                    {selectedImage && (
                        <Image
                            key={selectedImage}
                            src={selectedImage}
                            alt="Resident avatar"
                            width={1024}
                            height={1024}
                            className="rounded-lg object-contain max-w-full max-h-full"
                        />
                    )}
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
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                     {Array.from({ length: 8 }).map((_, i) => (
                        <ResidentCardSkeleton key={i} />
                     ))}
                 </div>
            </>
        )
    }

    return <DirectoryPageContents />;
}
