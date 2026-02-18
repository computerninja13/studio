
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
                <CardContent className="h-[70vh] p-0 md:p-6 md:pt-0">
                   <Skeleton className="w-full h-full" />
                </CardContent>
            </Card>
        </>
    )
}

export default function NewsletterDetailPage() {
  const params = useParams();
  const { firestore } = useFirebase();
  const newsletterId = Array.isArray(params.id) ? params.id[0] : params.id;
  
  const newsletterRef = useMemoFirebase(() => {
    if (!firestore || !newsletterId) return null;
    return doc(firestore, 'newsletters', newsletterId);
  }, [firestore, newsletterId]);
  
  const { data: newsletter, isLoading } = useDoc<Newsletter>(newsletterRef);

  if (isLoading) {
    return <NewsletterDetailSkeleton />;
  }

  if (!newsletter) {
    notFound();
  }

  const name = newsletter.name || "Untitled Newsletter";
  const publishedDate = newsletter.publishedDate;
  const pdfUrl = newsletter.pdfUrl;

  let formattedDate = "Publication date not available";
  if (publishedDate) {
    try {
      // The date is stored as "YYYY-MM-DD". Creating a new Date directly from this
      // can cause timezone issues where it shows the day before.
      // By creating it as "YYYY-MM-DDTHH:MM:SS" in the local timezone, we avoid this.
      const date = new Date(`${publishedDate}T00:00:00`);
      if (!isNaN(date.getTime())) {
        formattedDate = `Published on ${format(date, "PPPP")}`;
      } else {
        formattedDate = "Invalid publication date";
      }
    } catch (e) {
      formattedDate = "Could not parse publication date";
    }
  }

  const isDataUrl = pdfUrl && pdfUrl.startsWith('data:application/pdf');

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
          {name}
        </h1>
      </div>
      <Card className="overflow-hidden">
        <CardHeader>
            <CardTitle className="font-headline tracking-tight text-3xl">
              {name}
            </CardTitle>
            <CardDescription>
              {formattedDate}
            </CardDescription>
        </CardHeader>
        <CardContent className="h-[70vh] p-0 md:p-6 md:pt-0">
            {pdfUrl ? (
                isDataUrl ? (
                    <div className="flex flex-col items-center justify-center h-full gap-4 text-center bg-muted/50 p-6 rounded-b-lg">
                        <p className="text-muted-foreground max-w-sm">
                            This PDF cannot be viewed directly in the browser due to its format. Please download it instead.
                        </p>
                        <Button asChild size="lg">
                            <a href={pdfUrl} download={`${name}.pdf`}>
                                <Download className="mr-2 h-5 w-5" />
                                Download PDF
                            </a>
                        </Button>
                        <p className="text-xs text-muted-foreground max-w-sm">To enable direct viewing, you can delete and re-upload this newsletter from the admin panel.</p>
                    </div>
                ) : (
                    <object
                        data={pdfUrl}
                        type="application/pdf"
                        width="100%"
                        height="100%"
                        className="rounded-b-lg"
                    >
                        <div className="flex flex-col items-center justify-center h-full gap-4 text-center bg-muted/50 p-6 rounded-b-lg">
                            <p className="text-muted-foreground">
                                Your browser does not support viewing PDFs directly on this page.
                            </p>
                            <Button asChild size="lg">
                                <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                                    <Download className="mr-2 h-5 w-5" />
                                    Download PDF
                                </a>
                            </Button>
                        </div>
                    </object>
                )
            ) : (
                <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">No PDF available for this newsletter.</p>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}
