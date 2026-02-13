
"use client";

import { useState, useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Shield, Settings as SettingsIcon, Trash2, Download } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/context/user-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, setDoc, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/context/user-context';

function ManageUserDialog({ userToManage }: { userToManage: User }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [currentRole, setCurrentRole] = useState(userToManage.role);

    const handleRoleChange = async (newRole: 'admin' | 'user') => {
        if (!firestore) return;
        setCurrentRole(newRole);

        const userDocRef = doc(firestore, 'users', userToManage.id);
        
        try {
            await setDoc(userDocRef, { role: newRole }, { merge: true });

            toast({
                title: "Role Updated",
                description: `${userToManage.name}'s role has been changed to ${newRole}.`
            });
        } catch (error) {
            setCurrentRole(userToManage.role);
            toast({ title: "Error", description: "Could not update user role.", variant: "destructive" });
            console.error("Error updating role:", error);
        }
    };
    
    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Manage Resident: {userToManage.address}</DialogTitle>
                <DialogDescription>
                    Update the role for this resident.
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
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
            </CardFooter>
        </Card>
    )
}

function DirectoryPageContents() {
    const [searchTerm, setSearchTerm] = useState("");
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('approved', '==', true));
    }, [firestore]);

    const { data: approvedUsers, isLoading } = useCollection<User>(usersQuery);

    const filteredUsers = useMemo(() => {
        if (!approvedUsers) return [];
        const sortedUsers = [...approvedUsers].sort((a, b) => (a.address || "").localeCompare(b.address || ""));
        if (!searchTerm) return sortedUsers;

        const lowercasedTerm = searchTerm.toLowerCase();
        return sortedUsers.filter(user => 
            user.address?.toLowerCase().includes(lowercasedTerm) ||
            user.name.toLowerCase().includes(lowercasedTerm) || 
            user.email.toLowerCase().includes(lowercasedTerm) ||
            (user.phone && user.phone.toLowerCase().includes(lowercasedTerm))
        );
    }, [searchTerm, approvedUsers]);
    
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

    const handleDeleteUser = async (userToDelete: User) => {
        if (!firestore) return;
        
        const userDocRef = doc(firestore, 'users', userToDelete.id);
        
        try {
            await deleteDoc(userDocRef);
            toast({
                title: "Household Deleted",
                description: `The household at ${userToDelete.address} has been removed.`,
                variant: "destructive"
            });
        } catch (error) {
            console.error("Error deleting user:", error);
            toast({ title: "Error", description: "Could not delete household.", variant: "destructive" });
        }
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
                        Download CSV
                    </Button>
                )}
            </div>
          </div>
          <div
            className="flex-1 rounded-lg"
          >
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {isLoading && Array.from({ length: 8 }).map((_, i) => <ResidentCardSkeleton key={i} />)}
                {!isLoading && filteredUsers.map(resident => (
                    <Dialog key={resident.id}>
                        <Card className="transform transition-all duration-300 hover:scale-105 hover:shadow-xl flex flex-col">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <CardTitle>{resident.address}</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 space-y-4">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-12 w-12 border-2 border-card">
                                        <AvatarImage src={resident.avatar || undefined} data-ai-hint="person portrait" />
                                        <AvatarFallback>{resident.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="space-y-0.5">
                                        <p className="font-medium flex items-center gap-1.5">
                                          {resident.name}
                                          {resident.role === 'admin' && <Badge variant="secondary" className="gap-1"><Shield className="h-3 w-3"/>Admin</Badge>}
                                        </p>
                                        <a href={`mailto:${resident.email}`} className="text-sm text-primary hover:underline">{resident.email}</a>
                                        {resident.phone && <a href={`tel:${resident.phone}`} className="block text-sm text-primary hover:underline">{resident.phone}</a>}
                                    </div>
                                </div>
                            </CardContent>
                            {user && user.role === 'admin' && (
                                 <CardFooter className="flex-col items-stretch gap-2">
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" className="w-full">
                                            <SettingsIcon className="mr-2 h-4 w-4"/>
                                            Manage Resident
                                        </Button>
                                    </DialogTrigger>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" className="w-full">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Delete Household
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone. This will permanently delete the household at {resident.address} and all associated member data.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteUser(resident)}>
                                                    Continue
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </CardFooter>
                            )}
                        </Card>
                        {user && user.role === 'admin' && <ManageUserDialog userToManage={resident} />}
                    </Dialog>
                ))}
                {!isLoading && filteredUsers.length === 0 && (
                    <div className="md:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-16">
                        <p className="text-muted-foreground">{searchTerm ? "No residents found matching your search." : "There are no approved residents in the directory yet."}</p>
                    </div>
                )}
            </div>
          </div>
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
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                     {Array.from({ length: 8 }).map((_, i) => <ResidentCardSkeleton key={i} />)}
                 </div>
            </>
        )
    }

    return <DirectoryPageContents />;
}
