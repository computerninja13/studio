
"use client";

import { useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { useResidents } from '@/context/residents-context';
import { Briefcase, Map, Mail } from 'lucide-react';

export default function BoardPage() {
  const { residents, boardMembers: boardMemberData } = useResidents();

  const boardMembers = useMemo(() => {
    return boardMemberData.map(boardMember => {
      const resident = residents.find(r => r.id === boardMember.residentId);
      const primaryMemberDetails = resident?.members.find(m => m.name === boardMember.primaryMember);
      return {
        ...boardMember,
        resident,
        primaryMemberDetails,
        avatar: primaryMemberDetails?.avatar,
      };
    }).filter(member => member.resident && member.primaryMemberDetails);
  }, [residents, boardMemberData]);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Board of Directors</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {boardMembers.map(member => (
          <Card key={member.residentId} className="flex flex-col">
            <CardHeader className="flex flex-row items-center gap-4 pb-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={member.avatar} data-ai-hint="person portrait" />
                <AvatarFallback>{member.primaryMember.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-xl">{member.primaryMember}</CardTitle>
                <CardDescription>{member.resident!.address}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
               <div className="flex items-start gap-3 text-sm">
                 <Map className="h-4 w-4 mt-0.5 text-muted-foreground" />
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
                 <div className="flex items-start gap-3 text-sm">
                    <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div>
                        <p className="font-medium">Contact</p>
                        <a href={`mailto:${member.primaryMemberDetails!.email}`} className="text-primary hover:underline">{member.primaryMemberDetails!.email}</a>
                    </div>
                </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
