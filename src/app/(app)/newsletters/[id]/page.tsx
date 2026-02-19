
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
            <div className="flex justify-between items-start gap-4">
                <div>
                    <CardTitle className="font-headline tracking-tight text-3xl">{name}</CardTitle>
                    <CardDescription>{formattedDate}</CardDescription>
                </div>
                {pdfUrl && (
                    <Button asChild>
                        <a href={pdfUrl} download={`${name}.pdf`}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                        </a>
                    </Button>
                )}
            </div>
        </CardHeader>
        <CardContent className="h-[70vh] p-0 md:p-6 md:pt-0">
            {pdfUrl ? (
                <object
                    data={pdfUrl}
                    type="application/pdf"
                    width="100%"
                    height="100%"
                    className="border-0"
                >
                    <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-muted/50 rounded-md">
                        <p className="mb-4 text-muted-foreground">It looks like your browser cannot display the PDF here.</p>
                        <Button asChild>
                            <a href={pdfUrl} download={`${name}.pdf`}>
                                <Download className="mr-2 h-4 w-4" />
                                Download PDF
                            </a>
                        </Button>
                    </div>
                </object>
            ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>No PDF available for this newsletter.</p>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}

    

    
