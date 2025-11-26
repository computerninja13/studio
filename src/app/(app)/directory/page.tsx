
"use client";

import { useState, useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Mail, Search, User } from 'lucide-react';
import { useResidents } from '@/context/residents-context';

export default function DirectoryPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const { residents } = useResidents();

    const filteredResidents = useMemo(() => {
        if (!searchTerm) return residents;
        return residents.filter(resident => 
            resident.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            resident.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
            resident.members.some(member => member.toLowerCase().includes(searchTerm.toLowerCase()))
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
            placeholder="Search by name or address..."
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
                <Card key={resident.id} className="transform transition-all duration-300 hover:scale-105 hover:shadow-xl">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={resident.avatar} data-ai-hint="person portrait" />
                            <AvatarFallback>{resident.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle>{resident.name}</CardTitle>
                            <p className="text-sm text-muted-foreground">{resident.address}</p>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                           <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm text-foreground">{resident.members.join(", ")}</span>
                           </div>
                           <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <a href={`mailto:${resident.contact}`} className="text-sm text-primary hover:underline">{resident.contact}</a>
                           </div>
                        </div>
                    </CardContent>
                </Card>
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
