
"use client";

import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, FileText } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, orderBy, query } from "firebase/firestore";
import type { Newsletter } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";

function NewsletterCardSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="flex-1 flex items-center justify-center">
                <FileText className="w-16 h-16 text-muted-foreground/30" />
            </CardContent>
            <CardFooter>
                 <Skeleton className="h-6 w-full max-w-24" />
            </CardFooter>
        </Card>
    );
}

export default function NewslettersPage() {
  const { firestore } = useFirebase();
  const router = useRouter();
  const newslettersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, "newsletters"), orderBy("publishedDate", "desc"));
  }, [firestore]);
  const { data: newsletters, isLoading } = useCollection<Newsletter>(newslettersQuery);
  
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Newsletters</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <NewsletterCardSkeleton key={i} />)}
        {!isLoading && newsletters && newsletters.map((newsletter) => (
            <Card 
              key={newsletter.id} 
              className="flex flex-col h-full transition-shadow duration-300 hover:shadow-lg cursor-pointer"
              onClick={() => router.push(`/newsletters/${newsletter.id}`)}
            >
              <CardHeader>
                <CardTitle className="font-headline tracking-tight text-xl">{newsletter.name}</CardTitle>
                <CardDescription>Published on {format(new Date(`${newsletter.publishedDate}T00:00:00`), "PP")}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex items-center justify-center">
                  <FileText className="w-16 h-16 text-muted-foreground" />
              </CardContent>
              <CardFooter>
                <Button variant="ghost" className="text-primary hover:text-primary w-full justify-center">
                    View Newsletter <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
        ))}
         {!isLoading && newsletters?.length === 0 && (
            <div className="col-span-full text-center py-16">
                <p className="text-muted-foreground">No newsletters have been published yet.</p>
            </div>
        )}
      </div>
    </>
  );
}
