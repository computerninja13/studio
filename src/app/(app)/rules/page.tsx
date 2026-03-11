

"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from 'lucide-react';
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, orderBy, query } from "firebase/firestore";
import type { RuleAndTip } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";

function RuleCardSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                </div>
            </CardContent>
            <CardFooter>
                 <Skeleton className="h-10 w-32" />
            </CardFooter>
        </Card>
    );
}

export default function RulesAndTipsPage() {
  const { firestore } = useFirebase();
  const rulesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rules') : null, [firestore]);
  const { data: rawRulesAndTips, isLoading } = useCollection<RuleAndTip>(rulesQuery);
  
  const rulesAndTips = useMemo(() => {
    if (!rawRulesAndTips) return null;
    return [...rawRulesAndTips].sort((a, b) => {
      const orderA = a.order ?? Infinity;
      const orderB = b.order ?? Infinity;
      return orderA - orderB;
    });
  }, [rawRulesAndTips]);

  const createPreview = (htmlString: string | null | undefined) => {
    if (!htmlString || typeof htmlString !== 'string') {
      return "No description available.";
    }
    const plainText = htmlString.replace(/<[^>]*>?/gm, '').replace(/\n/g, ' ');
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
            <Card className="flex flex-col h-full transition-shadow duration-300 hover:shadow-lg">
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
