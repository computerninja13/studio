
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
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Newsletter } from "@/context/residents-context";
import { useToast } from "@/hooks/use-toast";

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
  const { toast } = useToast();
  const newsletterId = Array.isArray(params.id) ? params.id[0] : params.id;
  
  const newsletterRef = useMemoFirebase(() => {
    if (!firestore || !newsletterId) return null;
    return doc(firestore, 'newsletters', newsletterId);
  }, [firestore, newsletterId]);
  
  const { data: newsletter, isLoading } = useDoc<Newsletter>(newsletterRef);
  
  const handleViewPdf = (pdfDataUri: string) => {
    if (!pdfDataUri) return;
    try {
        if (!pdfDataUri.startsWith('data:')) {
            window.open(pdfDataUri, '_blank');
            return;
        }

        const byteCharacters = atob(pdfDataUri.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const file = new Blob([byteArray], { type: 'application/pdf' });
        const fileURL = URL.createObjectURL(file);
        const pdfWindow = window.open(fileURL, '_blank');
        if (!pdfWindow) {
             toast({
                title: "Pop-up blocked",
                description: "Your browser may have blocked the new tab. Please allow pop-ups for this site.",
                variant: "destructive"
            });
        }
    } catch (error) {
        console.error("Error opening PDF:", error);
        toast({
            title: "Could not open PDF",
            description: "The file may be corrupted or in an unsupported format.",
            variant: "destructive"
        });
    }
  };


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
                    <Button size="lg" onClick={() => handleViewPdf(pdfUrl)}>
                        <FileText className="mr-2 h-4 w-4" />
                        View Newsletter
                    </Button>
                )}
            </div>
        </CardHeader>
        <CardContent className="p-6 text-center">
            {pdfUrl ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 py-16">
                    <FileText className="w-24 h-24 text-muted-foreground" />
                    <p className="text-muted-foreground">Click the "View Newsletter" button above to open the file in a new tab.</p>
                    <p className="text-sm">If a new tab does not open, please check if your browser is blocking pop-ups.</p>
                </div>
            ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground py-16">
                    <p>No PDF available for this newsletter.</p>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}

    