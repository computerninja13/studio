
"use client";
import { useDoc, useFirebase, useMemoFirebase } from "@/firebase";
import { doc } from 'firebase/firestore';
import { notFound, useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { ArrowLeft, FileText, Download } from "lucide-react";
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
                <CardContent className="h-[50vh] p-6 text-center flex flex-col items-center justify-center gap-4">
                   <Skeleton className="h-16 w-16" />
                   <Skeleton className="h-5 w-2/3" />
                   <Skeleton className="h-12 w-48" />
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

  const handleViewPdf = (pdfDataUrl: string) => {
    if (!pdfDataUrl || !pdfDataUrl.startsWith('data:application/pdf;base64,')) {
        toast({
            title: "Cannot View PDF",
            description: "The PDF data is missing or corrupted.",
            variant: "destructive",
        });
        return;
    }
    try {
        const newWindow = window.open();
        if (!newWindow) {
            toast({
                title: "Pop-up Blocked",
                description: "Please allow pop-ups for this site to view the PDF.",
                variant: "destructive",
            });
            return;
        }
        fetch(pdfDataUrl)
            .then(res => res.blob())
            .then(blob => {
                const url = URL.createObjectURL(blob);
                newWindow.location.href = url;
            })
            .catch(err => {
                 console.error("Error creating PDF blob:", err);
                 newWindow.close();
                 toast({
                    title: "Failed to load PDF",
                    description: "There was an error preparing the PDF for viewing.",
                    variant: "destructive"
                 });
            });
    } catch(e) {
        console.error("Error opening PDF:", e);
        toast({
            title: "Failed to Open PDF",
            description: "An unexpected error occurred.",
            variant: "destructive",
        });
    }
  };

  const handleDownloadPdf = (pdfDataUrl: string, fileName: string) => {
    if (!pdfDataUrl || !pdfDataUrl.startsWith('data:application/pdf;base64,')) {
      toast({ title: "Cannot Download PDF", description: "The PDF data is missing or corrupted.", variant: "destructive" });
      return;
    }
    fetch(pdfDataUrl)
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      })
      .catch(err => {
        console.error("Error creating PDF for download:", err);
        toast({ title: "Download Failed", description: "There was an error preparing the PDF for download.", variant: "destructive" });
      });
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
      const date = new Date(publishedDate.includes('T') ? publishedDate : `${publishedDate}T00:00:00`);
      if (!isNaN(date.getTime())) {
        formattedDate = `Published on ${format(date, "PPPP")}`;
      }
    } catch (e) {
      // Keep default message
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
            </div>
        </CardHeader>
        <CardContent className="p-6 text-center">
            {pdfUrl ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 py-16">
                    <FileText className="w-24 h-24 text-muted-foreground" />
                    <p className="text-muted-foreground max-w-md">This newsletter is available as a PDF. Click the button below to open it in a new tab or download it to your device.</p>
                     <div className="flex gap-4 mt-4">
                        <Button size="lg" onClick={() => handleViewPdf(pdfUrl)}>
                            View Newsletter
                        </Button>
                        <Button size="lg" variant="outline" onClick={() => handleDownloadPdf(pdfUrl, name)}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                        </Button>
                    </div>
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
