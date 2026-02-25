
"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Gavel } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, orderBy, query } from "firebase/firestore";
import type { RuleAndTip } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";

function RuleCardSkeleton() {
    return (
        <Card className="flex flex-col h-full">
            <div className="aspect-video w-full bg-muted flex items-center justify-center rounded-t-lg">
                <Gavel className="w-16 h-16 text-muted-foreground/30" />
            </div>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-5/6" />
            </CardContent>
            <CardFooter>
                 <Skeleton className="h-10 w-full" />
            </CardFooter>
        </Card>
    );
}

export default function RulesAndTipsPage() {
  const { firestore } = useFirebase();
  const rulesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'rules'), orderBy('title')) : null, [firestore]);
  const { data: rulesAndTips, isLoading } = useCollection<RuleAndTip>(rulesQuery);
  
  // A safe function to create a text-only preview.
  const createPreview = (htmlString: string | null | undefined) => {
    if (!htmlString || typeof htmlString !== 'string') {
      return "";
    }
    // Strip HTML tags and limit to 150 characters.
    const plainText = htmlString.replace(/<[^>]*>?/gm, '');
    return plainText.length > 150 ? `${plainText.substring(0, 150)}...` : plainText;
  }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Rules & Tips</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <RuleCardSkeleton key={i} />)}
        {!isLoading && rulesAndTips && rulesAndTips.map((rule) => (
          <Link key={rule.id} href={`/rules/${rule.id}`} className="block group">
            <Card className="flex flex-col h-full transition-shadow duration-300 hover:shadow-lg overflow-hidden">
              {rule.image ? (
                <div className="relative aspect-video w-full">
                    <Image 
                        src={rule.image} 
                        alt={rule.title} 
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint={rule.imageHint}
                    />
                </div>
              ) : (
                <div className="aspect-video w-full bg-muted flex items-center justify-center rounded-t-lg">
                    <Gavel className="w-16 h-16 text-muted-foreground/30" />
                </div>
              )}
              <CardHeader>
                <CardTitle className="font-headline tracking-tight text-xl">{rule.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm text-muted-foreground line-clamp-3">
                    {createPreview(rule.description)}
                </p>
              </CardContent>
              <CardFooter className="p-4 bg-muted/50">
                <Button as="div" className="w-full" variant="outline">
                  Read More <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          </Link>
        ))}
         {!isLoading && rulesAndTips?.length === 0 && (
            <div className="col-span-full text-center py-16">
                <p className="text-muted-foreground">No rules or tips have been added yet.</p>
            </div>
        )}
      </div>
    </>
  );
}
