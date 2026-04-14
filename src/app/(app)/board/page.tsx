
"use client";

import { useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { Briefcase, Map as MapIcon, Mail, Phone } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { BoardMember as BoardMemberType, ManualMember } from '@/context/residents-context';
import type { User } from '@/context/user-context';
import { Skeleton } from '@/components/ui/skeleton';

function BoardMemberSkeleton() {
  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center gap-4 pb-4">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-40 mt-2" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-6">
        <div className="flex items-start gap-3">
          <Skeleton className="h-5 w-5 mt-0.5" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Skeleton className="h-5 w-5 mt-0.5" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <div className="flex flex-wrap gap-1 mt-1">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Skeleton className="h-5 w-5 mt-0.5" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function BoardPage() {
  const { firestore } = useFirebase();

  const boardMembersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'boardMembers') : null, [firestore]);
  const { data: boardMemberData, isLoading: boardMembersLoading } = useCollection<BoardMemberType>(boardMembersQuery);

  const usersQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'users'), where('approved', '==', true)) : null, [firestore]);
  const { data: userData, isLoading: usersLoading } = useCollection<User>(usersQuery);
  
  const manualMembersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'manualMembers') : null, [firestore]);
  const { data: manualMemberData, isLoading: manualMembersLoading } = useCollection<ManualMember>(manualMembersQuery);

  const boardMembers = useMemo(() => {
    if (!boardMemberData || !userData || !manualMemberData) return [];

    const usersMap = new Map(userData.map(u => [u.id, u]));
    const manualMembersMap = new Map(manualMemberData.map(m => [m.id, m]));

    return boardMemberData.map(boardMember => {
      const resident = usersMap.get(boardMember.userId) || manualMembersMap.get(boardMember.userId);
      if (!resident) return null;

      return {
        ...boardMember,
        address: resident.address,
        user: resident,
      };
    }).filter((member): member is NonNullable<typeof member> => member !== null);
  }, [boardMemberData, userData, manualMemberData]);

  const isLoading = boardMembersLoading || usersLoading || manualMembersLoading;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Board of Directors</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <BoardMemberSkeleton key={i} />)}
        {!isLoading && boardMembers.map(member => (
          <Card key={member.userId} className="flex flex-col">
            <CardHeader className="flex flex-row items-center gap-4 pb-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={('avatar' in member.user && member.user.avatar) ? member.user.avatar : undefined} data-ai-hint="person portrait" />
                <AvatarFallback>{member.user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-xl">{member.user.name}</CardTitle>
                <CardDescription>{member.address}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
               <div className="flex items-start gap-3 text-sm">
                 <MapIcon className="h-4 w-4 mt-0.5 text-muted-foreground" />
                 <div>
                    <p className="font-medium">District</p>
                    <p className="text-muted-foreground">{member.district}</p>
                 </div>
               </div>
               <div className="flex items-start gap-3 text-sm">
                 <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Responsibilities</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {member.responsibilities.map(responsibility => (
                        <Badge key={responsibility} variant="secondary">{responsibility}</Badge>
                      ))}
                    </div>
                  </div>
               </div>
                {member.user.email && (
                    <div className="flex items-start gap-3 text-sm">
                        <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div>
                            <p className="font-medium">Email</p>
                            <a href={`mailto:${member.user.email}`} className="text-primary hover:underline">{member.user.email}</a>
                        </div>
                    </div>
                )}
                {member.user.phone && (
                  <div className="flex items-start gap-3 text-sm">
                      <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
                      <div>
                          <p className="font-medium">Phone</p>
                          <a href={`tel:${member.user.phone}`} className="text-primary hover:underline">{member.user.phone}</a>
                      </div>
                  </div>
                )}
            </CardContent>
          </Card>
        ))}
         {!isLoading && boardMembers.length === 0 && (
            <div className="col-span-full text-center py-16">
                <p className="text-muted-foreground">No board members have been assigned yet.</p>
            </div>
         )}
      </div>
    </>
  );
}
