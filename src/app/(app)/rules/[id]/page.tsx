
"use client";
import { useResidents } from "@/context/residents-context";
import Image from "next/image";
import { notFound, useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RuleDetailPage() {
  const { rulesAndTips } = useResidents();
  const params = useParams();
  const rule = rulesAndTips.find((r) => r.id === params.id);

  if (!rule) {
    notFound();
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
        <div className="grid md:grid-cols-1">
          {rule.image && (
            <div className="relative aspect-video min-h-[200px]">
              <Image
                alt={rule.title}
                className="object-cover"
                src={rule.image}
                data-ai-hint={rule.imageHint}
                fill
              />
            </div>
          )}
          <div>
            <CardHeader>
              <CardTitle className="font-headline tracking-tight text-3xl">
                {rule.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="prose dark:prose-invert max-w-none text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: rule.description }}
              />
              {rule.pdfUrl && (
                <Button asChild>
                  <Link href={rule.pdfUrl} target="_blank" download>
                    <FileText className="mr-2 h-4 w-4" />
                    Download PDF
                  </Link>
                </Button>
              )}
            </CardContent>
          </div>
        </div>
      </Card>
    </>
  );
}

