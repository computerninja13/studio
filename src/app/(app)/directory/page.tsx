
"use client";

import { useState, useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Mail, Search, User, Shield, Settings as SettingsIcon, Phone, Briefcase } from 'lucide-react';
import { useResidents, useResidentsDispatch, type Resident } from '@/context/residents-context';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { DialogTrigger } from '@radix-ui/react-dialog';
import { useUser as useFirebaseAuthUser } from '@/firebase';
import { useMemo as useMemoHook } from 'react';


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

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Manage Household: {resident.address}</DialogTitle>
                <DialogDescription>
                    Update roles for members of this household.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                {resident.members.map(member => (
                    <div key={member.name} className="flex items-center justify-between p-2 border rounded-md">
                        <div className="flex items-center gap-2">
                             <Avatar className="h-8 w-8">
                                 <AvatarImage src={member.avatar} data-ai-hint="person portrait" />
                                 <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                             </Avatar>
                             <span>{member.name}</span>
                             {member.role === 'admin' && <Badge variant="secondary"><Shield className="h-3 w-3 mr-1"/>Admin</Badge>}
                        </div>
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
                    </div>
                ))}
            </div>
        </DialogContent>
    )
}

export default function DirectoryPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const { residents, boardMembers } = useResidents();
    const { user } = useFirebaseAuthUser();

    const userRole = useMemoHook(() => {
      if (!user) return 'user';
      const resident = residents.find(r => r.members.some(m => m.email === user.email));
      if (resident) {
        const member = resident.members.find(m => m.email === user.email);
        return member?.role || 'user';
      }
      return 'user';
    }, [user, residents]);


    const isBoardMember = (residentId: string, memberName: string) => {
        return boardMembers.some(bm => bm.residentId === residentId && bm.primaryMember === memberName);
    }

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

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Resident Directory</h1>
        <div className="relative ml-auto flex-1 md:grow-0">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by name, address, email..."
            className="w-full rounded-lg bg-card pl-8 md:w-[200px] lg:w-[320px]"
            onChange={(e) => setSearchTerm(e.target.value)}
            value={searchTerm}
          />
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
                            <CardTitle>{resident.address}</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-1 space-y-4">
                            <div className="flex -space-x-2 overflow-hidden">
                                {resident.members.map(member => (
                                    <Avatar key={member.name} className="h-12 w-12 border-2 border-card">
                                        <AvatarImage src={member.avatar} data-ai-hint="person portrait" />
                                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                ))}
                            </div>
                            <div className="space-y-3">
                               {resident.members.map(member => (
                                 <div key={member.name} className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-sm text-foreground flex items-center gap-1.5 flex-wrap">
                                            {member.name} 
                                            {member.role === 'admin' && <Badge variant="secondary" className="gap-1 pl-1.5"><Shield className="h-3 w-3"/>Admin</Badge>}
                                            {isBoardMember(resident.id, member.name) && <Badge variant="outline" className="gap-1 pl-1.5 border-primary/50"><Briefcase className="h-3 w-3 text-primary"/>Board Member</Badge>}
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
                        {userRole === 'admin' && (
                             <CardFooter>
                                <DialogTrigger asChild>
                                    <Button variant="ghost" className="w-full">
                                        <SettingsIcon className="mr-2 h-4 w-4"/>
                                        Manage Household
                                    </Button>
                                </DialogTrigger>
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
