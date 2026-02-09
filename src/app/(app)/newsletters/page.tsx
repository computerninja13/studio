
"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useResidents } from "@/context/residents-context";
import { Button } from "@/components/ui/button";
import { ArrowRight, FileText } from 'lucide-react';


export default function NewslettersPage() {
  const { newsletters } = useResidents();
  
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Newsletters</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {newsletters.map((newsletter) => (
          <Link href={`/newsletters/${newsletter.id}`} key={newsletter.id}>
            <Card className="flex flex-col h-full transition-shadow duration-300 hover:shadow-lg">
              <CardHeader>
                <CardTitle className="font-headline tracking-tight text-xl">{newsletter.name}</CardTitle>
                <CardDescription>Published on {format(new Date(`${newsletter.publishedDate}T00:00:00`), "PP")}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex items-center justify-center">
                  <FileText className="w-16 h-16 text-muted-foreground" />
              </CardContent>
              <CardFooter>
                <Button variant="ghost" className="text-primary hover:text-primary w-full justify-center">
                    View PDF <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
