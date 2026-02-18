
"use client";
import { useDoc, useFirebase, useMemoFirebase } from "@/firebase";
import { doc } from 'firebase/firestore';
import { notFound, useParams } from "next/navigation";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Newsletter } from "@/context/residents-context";

function NewsletterDetailSkeleton() {
    return (
        <>
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10" />
                <Skeleton className="h-8 w-64" />
            </div>
            <Card className="overflow-hidden">
                <CardHeader>
                    <Skeleton className="h-10 w-3/4" />
                    <Skeleton className="h-5 w-1/2" />
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
                        <Skeleton className="h-4 w-72" />
                        <Skeleton className="h-12 w-48" />
                    </div>
                </CardContent>
            </Card>
        </>
    )
}

export default function NewsletterDetailPage() {
  const params = useParams();
  const { firestore } = useFirebase();
  const newsletterId = Array.isArray(params.id) ? params.id[0] : params.id;
  const newsletterRef = useMemoFirebase(() => firestore && newsletterId ? doc(firestore, 'newsletters', newsletterId) : null, [firestore, newsletterId]);
  const { data: newsletter, isLoading } = useDoc<Newsletter>(newsletterRef);


  if (isLoading) {
    return <NewsletterDetailSkeleton />;
  }

  if (!newsletter) {
    notFound();
  }

  return (
    <>
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/newsletters">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Newsletters</span>
          </Link>
        </Button>
        <h1 className="text-lg font-semibold md:text-2xl font-headline truncate">
          {newsletter.name || "Newsletter"}
        </h1>
      </div>
      <Card className="overflow-hidden">
        <CardHeader>
            <CardTitle className="font-headline tracking-tight text-3xl">
              {newsletter.name || "Untitled Newsletter"}
            </CardTitle>
            <CardDescription>
              {newsletter.publishedDate 
                ? `Published on ${format(new Date(`${newsletter.publishedDate}T00:00:00`), "PPPP")}`
                : "Publication date not available"}
            </CardDescription>
        </CardHeader>
        <CardContent>
            {newsletter.pdfUrl ? (
                <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
                    <p className="text-muted-foreground">This newsletter is available as a PDF document.</p>
                     <Button asChild size="lg">
                        <a href={newsletter.pdfUrl} download={`${newsletter.name || 'newsletter'}.pdf`}>
                            <Download className="mr-2 h-5 w-5" />
                            Download PDF
                        </a>
                    </Button>
                </div>
            ) : (
                <div className="flex items-center justify-center h-96">
                    <p className="text-muted-foreground">No PDF available for this newsletter.</p>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}

    