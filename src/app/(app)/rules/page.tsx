
"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { RuleAndTip } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";

// Function to create a plain text excerpt from HTML
const createExcerpt = (html: unknown, length = 150) => {
  // Guard against null, undefined, or non-string inputs
  if (!html || typeof html !== 'string') {
    return '';
  }
  const text = html.replace(/<[^>]+>/g, ''); // Strip HTML tags
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
};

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
        <Skeleton className="h-6 w-24" />
      </CardFooter>
    </Card>
  )
}

export default function RulesAndTipsPage() {
  const { firestore } = useFirebase();
  const rulesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rules') : null, [firestore]);
  const { data: rulesAndTips, isLoading } = useCollection<RuleAndTip>(rulesQuery);


  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Rules & Tips</h1>
      </div>
      <div className="grid gap-6">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <RuleCardSkeleton key={i} />)}
        {!isLoading && rulesAndTips && rulesAndTips.length > 0 ? rulesAndTips.map((rule) => (
          <Link href={`/rules/${rule.id}`} key={rule.id} className="block">
            <Card className="transition-shadow duration-300 hover:shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline tracking-tight text-xl">
                        {rule.title}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <CardDescription>
                        {createExcerpt(rule.description)}
                    </CardDescription>
                </CardContent>
                 <CardFooter>
                    <Button variant="ghost" className="text-primary hover:text-primary px-0">
                        Read More <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                </CardFooter>
            </Card>
          </Link>
        )) : (
          !isLoading && (
            <div className="col-span-full text-center py-16">
              <p className="text-muted-foreground">No rules or tips have been added yet.</p>
            </div>
          )
        )}
      </div>
    </>
  );
}
