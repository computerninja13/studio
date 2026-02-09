
"use client";

import { useState, useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Mail, Search, User, Shield, Settings as SettingsIcon, Phone, UserCheck, Download, Trash2 } from 'lucide-react';
import { useResidents, useResidentsDispatch, type Resident } from '@/context/residents-context';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/context/user-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


function ManageResidentDialog({ resident }: { resident: Resident }) {
    const dispatch = useResidentsDispatch();
    const { toast } = useToast();

    const handleRoleChange = (memberName: string, role: 'admin' | 'user') => {
        if (dispatch) {
            dispatch({
                type: 'UPDATE_MEMBER_ROLE',
                payload: { residentId: resident.id, memberName, role }
            });
            toast({
                title: "Role Updated",
                description: `${memberName}'s role has been changed to ${role}.`
            });
        }
    };
    
    const handleDeleteMember = (memberEmail: string, memberName: string) => {
        if (dispatch) {
            dispatch({
                type: 'DELETE_MEMBER_FROM_HOUSEHOLD',
                payload: { residentId: resident.id, memberEmail }
            });
            toast({
                title: "Member Removed",
                description: `${memberName} has been removed from the household.`,
                variant: "destructive"
            });
        }
    };

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Manage Household: {resident.address}</DialogTitle>
                <DialogDescription>
                    Update roles or remove members from this household.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                {resident.members.map(member => (
                    <div key={member.email} className="flex items-center justify-between p-2 border rounded-md">
                        <div className="flex items-center gap-3">
                             <Avatar className="h-10 w-10">
                                 <AvatarImage src={member.avatar} data-ai-hint="person portrait" />
                                 <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                             </Avatar>
                             <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{member.name}</span>
                                  {member.role === 'admin' && <Badge variant="secondary"><Shield className="h-3 w-3 mr-1"/>Admin</Badge>}
                                </div>
                                <span className="text-xs text-muted-foreground">{member.email}</span>
                             </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <Select 
                                value={member.role} 
                                onValueChange={(value: 'admin' | 'user') => handleRoleChange(member.name, value)}
                            >
                                <SelectTrigger className="w-[120px]">
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                            </Select>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-destructive h-9 w-9 hover:bg-destructive/10 hover:text-destructive">
                                        <Trash2 className="h-4 w-4" />
                                        <span className="sr-only">Delete member</span>
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will permanently remove {member.name} from the household.
                                            {resident.members.length === 1 ? " This is the last member and will delete the entire household record." : ""}
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteMember(member.email, member.name)}>
                                            Continue
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </div>
                ))}
            </div>
        </DialogContent>
    )
}

export default function DirectoryPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const { residents, boardMembers } = useResidents();
    const dispatch = useResidentsDispatch();
    const { toast } = useToast();
    const user = useUser();

    const boardMemberNames = useMemo(() => new Set(boardMembers.map(bm => bm.primaryMember)), [boardMembers]);

    const filteredResidents = useMemo(() => {
        if (!searchTerm) return residents;
        return residents.filter(resident => 
            resident.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
            resident.members.some(member => 
                member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (member.phone && member.phone.toLowerCase().includes(searchTerm.toLowerCase()))
            )
        );
    }, [searchTerm, residents]);
    
    const handleDownloadCsv = () => {
        const headers = ["Name", "Email", "Phone", "Address"];
        const rows = residents.flatMap(resident => 
            resident.members.map(member => [
                `"${member.name}"`,
                `"${member.email}"`,
                `"${member.phone || ''}"`,
                `"${resident.address}"`
            ].join(','))
        );

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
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

    const handleDeleteResident = (residentId: string) => {
        if (dispatch) {
            dispatch({ type: 'DELETE_RESIDENT', payload: { id: residentId } });
            toast({
                title: "Household Deleted",
                description: "The household has been removed from the directory.",
                variant: "destructive"
            });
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
             {user.role === 'admin' && (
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
            {filteredResidents.map(resident => (
                <Dialog key={resident.id}>
                    <Card className="transform transition-all duration-300 hover:scale-105 hover:shadow-xl flex flex-col">
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <CardTitle>{resident.address}</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="flex-1 space-y-4">
                            <div className="flex -space-x-2 overflow-hidden">
                                {resident.members.map(member => (
                                    <Avatar key={member.email} className="h-12 w-12 border-2 border-card">
                                        <AvatarImage src={member.avatar} data-ai-hint="person portrait" />
                                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                ))}
                            </div>
                            <div className="space-y-3">
                               {resident.members.map(member => (
                                 <div key={member.email} className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-sm text-foreground flex items-center gap-1.5">
                                            {member.name} 
                                            {boardMemberNames.has(member.name) && (
                                                <Badge variant="secondary" className="gap-1">
                                                    <UserCheck className="h-3 w-3" />
                                                    Board Member
                                                </Badge>
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 ml-[22px]">
                                       <a href={`mailto:${member.email}`} className="text-xs text-primary hover:underline">{member.email}</a>
                                    </div>
                                    {member.phone && (
                                      <div className="flex items-center gap-2 ml-[22px]">
                                        <a href={`tel:${member.phone}`} className="text-xs text-primary hover:underline">{member.phone}</a>
                                      </div>
                                    )}
                                 </div>
                               ))}
                            </div>
                        </CardContent>
                        {user.role === 'admin' && (
                             <CardFooter className="flex-col items-stretch gap-2">
                                <DialogTrigger asChild>
                                    <Button variant="ghost" className="w-full">
                                        <SettingsIcon className="mr-2 h-4 w-4"/>
                                        Manage Household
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
                                                This action cannot be undone. This will permanently delete the household at {resident.address} and all associated members.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteResident(resident.id)}>
                                                Continue
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </CardFooter>
                        )}
                    </Card>
                    <ManageResidentDialog resident={resident} />
                </Dialog>
            ))}
            {filteredResidents.length === 0 && (
                <div className="md:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-16">
                    <p className="text-muted-foreground">No residents found matching your search.</p>
                </div>
            )}
        </div>
      </div>
    </>
  );
}
