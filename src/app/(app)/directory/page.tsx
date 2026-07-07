
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search, Shield, Settings as SettingsIcon, Trash2, Download, Mail, Phone, PlusCircle, Users, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription as DialogDesc, DialogHeader, DialogTitle as DialogT, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser, type User } from '@/context/user-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, setDoc, query, where, writeBatch } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { AddMemberDialog } from './AddMemberDialog';
import { Label } from '@/components/ui/label';
import type { ManualMember, BoardMember as BoardMemberType } from '@/context/residents-context';

function ManageResidentDialog({ residentToManage, open, onOpenChange }: { residentToManage: User | ManualMember; open: boolean; onOpenChange: (open: boolean) => void; }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [role, setRole] = useState<'admin' | 'user'>('user');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (residentToManage) {
            setName(residentToManage.name || "");
            setPhone(residentToManage.phone || "");
            setRole(residentToManage.role as 'admin' | 'user');
        }
    }, [residentToManage]);

    const handleSave = async () => {
        if (!firestore || !residentToManage) return;
        setIsSaving(true);
        try {
            const isManual = residentToManage.providerId === 'manual';
            const collectionName = isManual ? 'manualMembers' : 'users';
            const docRef = doc(firestore, collectionName, residentToManage.id);
            
            const payload: any = {
                name: name.trim(),
                phone: phone.trim(),
            };
            
            if (!isManual) {
                payload.role = role;
            }

            await setDoc(docRef, payload, { merge: true });
            
            toast({
                title: "Resident Updated",
                description: `Information for ${name} has been saved.`
            });
            onOpenChange(false);
        } catch (error) {
            console.error("Error updating resident:", error);
            toast({
                title: "Update Failed",
                description: "Could not update the resident's information.",
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };
    
    if (!residentToManage) return null;
    const isManual = residentToManage.providerId === 'manual';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogT>Manage Resident</DialogT>
                    <DialogDesc>
                        Update details for {residentToManage.name}.
                    </DialogDesc>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="manage-name">Full Name</Label>
                        <Input 
                            id="manage-name" 
                            value={name} 
                            onChange={(e) => setName(e.target.value)} 
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="manage-phone">Phone Number</Label>
                        <Input 
                            id="manage-phone" 
                            value={phone} 
                            onChange={(e) => setPhone(e.target.value)} 
                            placeholder="No phone number provided"
                        />
                    </div>
                    {!isManual && (
                        <div className="space-y-2">
                            <Label htmlFor="manage-role">Role</Label>
                            <Select 
                                value={role} 
                                onValueChange={(value: 'admin' | 'user') => setRole(value)}
                            >
                                <SelectTrigger id="manage-role" className="w-full">
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving || !name.trim()}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function DirectoryPageSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">Resident Directory</h1>
                <div className="flex items-center gap-2">
                    <Skeleton className="h-10 w-[320px] hidden md:block" />
                    <Skeleton className="h-10 w-32" />
                    <Skeleton className="h-10 w-24" />
                </div>
            </div>
            <Skeleton className="h-10 w-full" />
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead><Skeleton className="h-5 w-24" /></TableHead>
                            <TableHead><Skeleton className="h-5 w-32" /></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {Array.from({ length: 10 }).map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}


function DirectoryPageContents() {
    const [searchTerm, setSearchTerm] = useState("");
    const [alphabetFilter, setAlphabetFilter] = useState('All');
    const [selectedHousehold, setSelectedHousehold] = useState<(User | ManualMember)[] | null>(null);
    const [residentToManage, setResidentToManage] = useState<(User | ManualMember) | null>(null);
    const [userToDelete, setUserToDelete] = useState<(User | ManualMember) | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isAddMemberDialogOpen, setIsAddMemberDialogOpen] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    
    const { firestore, firebaseApp } = useFirebase();
    const functions = firebaseApp ? getFunctions(firebaseApp, 'us-central1') : null;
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
    
    const allResidents = useMemo(() => {
        const onlineMembers: User[] = approvedUsers || [];
        const offlineMembers: ManualMember[] = manualMembers || [];
        return [...onlineMembers, ...offlineMembers];
    }, [approvedUsers, manualMembers]);

    const sortedResidents = useMemo(() => {
        if (!allResidents.length) return [];
        return allResidents
            .map(r => ({
                ...r,
                lastName: r.name.split(' ').pop() || ''
            }))
            .sort((a, b) => {
                const lastNameA = a.lastName.toLowerCase();
                const lastNameB = b.lastName.toLowerCase();
                if (lastNameA < lastNameB) return -1;
                if (lastNameA > lastNameB) return 1;
                if (a.name.toLowerCase() < b.name.toLowerCase()) return -1;
                if (a.name.toLowerCase() > b.name.toLowerCase()) return 1;
                return 0;
            });
    }, [allResidents]);

    const alphabet = useMemo(() => {
        if (!sortedResidents) return [];
        const firstLetters = new Set(sortedResidents.map(r => r.lastName.charAt(0).toUpperCase()).filter(Boolean));
        return ['All', ...Array.from(firstLetters).sort()];
    }, [sortedResidents]);

    const filteredResidents = useMemo(() => {
        if (!sortedResidents) return [];

        let residents = sortedResidents;

        if (alphabetFilter !== 'All') {
            residents = residents.filter(r => r.lastName.charAt(0).toUpperCase() === alphabetFilter);
        }
        
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            residents = residents.filter(r => 
                r.name.toLowerCase().includes(lowercasedTerm) ||
                (r.address && r.address.toLowerCase().includes(lowercasedTerm)) ||
                ('email' in r && r.email && r.email.toLowerCase().includes(lowercasedTerm)) ||
                ('phone' in r && r.phone && r.phone.toLowerCase().includes(lowercasedTerm))
            );
        }

        return residents;
    }, [sortedResidents, alphabetFilter, searchTerm]);
    
    const handleResidentClick = (resident: User | ManualMember) => {
        const householdMembers = allResidents.filter(r => r.address === resident.address);
        setSelectedHousehold(householdMembers);
    };

    const handleDownloadCsv = () => {
        const headers = ["Name", "Email", "Phone", "Address", "Role"];
        const allVisibleMembers = filteredResidents || [];
        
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
        if (!userToDelete || !firestore || !functions) return;
        setIsDeleting(true);

        const isManualMember = userToDelete.providerId === 'manual';

        try {
            // 1. Perform Firestore Deletion on the Client
            // This ensures the resident disappears from the UI immediately
            const batch = writeBatch(firestore);
            
            if (isManualMember) {
                batch.delete(doc(firestore, 'manualMembers', userToDelete.id));
            } else {
                batch.delete(doc(firestore, 'users', userToDelete.id));
                batch.delete(doc(firestore, 'boardMembers', userToDelete.id));
            }
            
            await batch.commit();
            console.log("[Directory] Directory documents removed successfully on client.");

            // 2. Attempt Authentication Cleanup via Backend (if not manual)
            if (!isManualMember) {
                console.log("[Directory] Attempting backend Auth cleanup for UID:", userToDelete.id);
                try {
                    const deleteUserFunction = httpsCallable(functions, 'deleteUser', { timeout: 30000 });
                    const result = await deleteUserFunction({ uid: userToDelete.id });
                    
                    const responseData = result.data as { success: boolean, message: string, authDeleted: boolean };
                    
                    if (responseData.success) {
                        toast({
                            title: responseData.authDeleted ? "Resident Removed" : "Directory Cleaned",
                            description: responseData.message,
                        });
                    } else {
                        // The user is already gone from directory, so this is just a status update
                        console.warn("[Directory] Backend reported failure during Auth cleanup:", responseData.message);
                        toast({
                            title: "Resident Removed",
                            description: "The directory record was removed, but the login account could not be deleted (restricted server permissions).",
                        });
                    }
                } catch (backendError: any) {
                    // Backend call itself failed (CORS, 500, etc.)
                    console.error("[Directory] Backend connection error during Auth cleanup:", backendError);
                    toast({
                        title: "Resident Removed",
                        description: "The directory record was removed. The login account remains active due to a backend connection issue.",
                    });
                }
            } else {
                toast({
                    title: "Resident Deleted",
                    description: `${userToDelete.name} has been removed from the directory.`,
                    variant: "destructive"
                });
            }

            if (selectedHousehold) {
                setSelectedHousehold(prev => prev ? prev.filter(r => r.id !== userToDelete.id) : null);
            }
            setUserToDelete(null);

        } catch (error: any) {
            console.error("[Directory] Client-side deletion failed:", error);
            toast({
                title: "Deletion Failed",
                description: error.message || "An unexpected error occurred during removal.",
                variant: "destructive"
            });
        } finally {
            setIsDeleting(false);
        }
    };
    
    const isLoading = usersLoading || isUserLoading || manualMembersLoading || addressesLoading || boardMembersLoading;

    if (isLoading) {
        return <DirectoryPageSkeleton />;
    }

    return (
        <div className="space-y-6">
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
                              Add
                          </Button>
                          <Button variant="outline" onClick={handleDownloadCsv}>
                              <Download className="mr-2 h-4 w-4"/>
                              CSV
                          </Button>
                        </>
                    )}
                </div>
            </div>
            
            <div className="flex flex-wrap gap-x-3 gap-y-2 items-center justify-center bg-muted/50 p-2 rounded-lg">
                {alphabet.map(letter => (
                    <Button key={letter} variant={alphabetFilter === letter ? 'default' : 'ghost'} size="sm" className="h-8 px-3" onClick={() => setAlphabetFilter(letter)}>
                        {letter}
                    </Button>
                ))}
            </div>
          
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="font-semibold">Name</TableHead>
                            <TableHead className="font-semibold">Address</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredResidents && filteredResidents.length > 0 ? (
                            filteredResidents.map(resident => (
                                <TableRow key={resident.id} onClick={() => handleResidentClick(resident)} className="cursor-pointer">
                                    <TableCell className="font-medium">{resident.name}</TableCell>
                                    <TableCell>{resident.address}</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={2} className="h-24 text-center text-muted-foreground">
                                    {searchTerm ? "No residents found matching your search." : "No residents in directory."}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={!!selectedHousehold} onOpenChange={() => setSelectedHousehold(null)}>
                <DialogContent className="sm:max-w-md">
                     <DialogHeader>
                        <DialogT>{selectedHousehold?.[0]?.address}</DialogT>
                        <DialogDesc>
                            Residents of this household.
                        </DialogDesc>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-4">
                        {selectedHousehold?.map((resident, index) => (
                            <React.Fragment key={resident.id}>
                                {index > 0 && <Separator />}
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-12 w-12 border-2 border-card cursor-pointer hover:opacity-80 transition-opacity" onClick={() => 'avatar' in resident && resident.avatar && setSelectedImage(resident.avatar as string)}>
                                            <AvatarImage src={'avatar' in resident ? resident.avatar || undefined : undefined} data-ai-hint="person portrait" />
                                            <AvatarFallback>{resident.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div className="space-y-0.5">
                                            <div className="font-medium flex items-center gap-1.5">
                                                {resident.name}
                                                {resident.role === 'admin' && <Badge variant="secondary" className="gap-1"><Shield className="h-3 w-3"/>Admin</Badge>}
                                                {boardMemberIds.has(resident.id) && <Badge variant="secondary" className="gap-1"><Users className="h-3 w-3"/>Board</Badge>}
                                            </div>
                                            {'email' in resident && resident.email && <a href={`mailto:${resident.email}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline"><Mail className="w-3 h-3"/> {resident.email}</a>}
                                            {'phone' in resident && resident.phone && <a href={`tel:${resident.phone}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline"><Phone className="w-3 h-3"/> {resident.phone}</a>}
                                        </div>
                                    </div>
                                    {user && user.role === 'admin' && (
                                        <div className="flex items-center justify-end gap-2">
                                            <Button size="sm" variant="ghost" onClick={() => { setResidentToManage(resident); setSelectedHousehold(null); }}>
                                                <SettingsIcon className="mr-2 h-4 w-4"/>
                                                Manage
                                            </Button>
                                            <Button size="sm" variant="destructive" onClick={() => handleDeleteClick(resident)}>
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Remove
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </React.Fragment>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>

            {residentToManage && (
              <ManageResidentDialog 
                residentToManage={residentToManage}
                open={!!residentToManage}
                onOpenChange={(open) => !open && setResidentToManage(null)}
              />
            )}
             <AddMemberDialog
                open={isAddMemberDialogOpen}
                onOpenChange={setIsAddMemberDialogOpen}
                addresses={addresses}
             />
            <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && !isDeleting && setUserToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the resident <span className="font-bold">{userToDelete?.name}</span>. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting} onClick={() => setUserToDelete(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            {isDeleting ? 'Removing...' : 'Continue'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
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
        </div>
    );
}

export default function DirectoryPage() {
    const { isLoading: isUserLoading } = useUser();

    if (isUserLoading) {
        return <DirectoryPageSkeleton />;
    }

    return <DirectoryPageContents />;
}
