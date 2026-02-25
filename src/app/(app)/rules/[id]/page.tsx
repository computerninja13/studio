"use client";
import { useDoc, useFirebase, useMemoFirebase } from "@/firebase";
import { doc } from 'firebase/firestore';
import Image from "next/image";
import { notFound, useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RuleAndTip } from "@/context/residents-context";

function RuleDetailSkeleton() {
  return (
    <>
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10" />
        <Skeleton className="h-8 w-64" />
      </div>
      <Card className="overflow-hidden">
        <Skeleton className="w-full aspect-video" />
        <CardHeader>
            <Skeleton className="h-10 w-3/4" />
        </CardHeader>
        <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    </>
  )
}

export default function RuleDetailPage() {
  const params = useParams();
  const { firestore } = useFirebase();
  const ruleId = Array.isArray(params.id) ? params.id[0] : params.id;
  const ruleRef = useMemoFirebase(() => firestore && ruleId ? doc(firestore, 'rules', ruleId) : null, [firestore, ruleId]);
  const { data: rule, isLoading } = useDoc<RuleAndTip>(ruleRef);

  if (isLoading) {
    return <RuleDetailSkeleton />;
  }

  if (!rule) {
    notFound();
  }
  
  let processedDescription = '';
  // This robust check prevents crashes if the description is not a string.
  if (typeof rule.description === 'string' && rule.description) {
      processedDescription = rule.description.replace(/\n/g, '<br />');
  }

  return (
    <>
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/rules">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Rules</span>
          </Link>
        </Button>
        <h1 className="text-lg font-semibold md:text-2xl font-headline truncate">
          {rule.title}
        </h1>
      </div>
      <Card className="overflow-hidden">
        {rule.image && (
            <div className="relative w-full aspect-video">
              <Image
                alt={rule.title}
                className="object-cover"
                src={rule.image}
                data-ai-hint={rule.imageHint}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
        )}
        <CardHeader>
            <CardTitle className="font-headline tracking-tight text-3xl">
            {rule.title}
            </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {processedDescription ? (
            <div
              className="prose max-w-none prose-sm text-foreground/90 prose-p:my-2 prose-li:my-1"
              dangerouslySetInnerHTML={{ __html: processedDescription }}
            />
          ) : (
            <p className="text-muted-foreground">No description provided for this rule.</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
