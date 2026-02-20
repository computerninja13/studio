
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
  CardDescription,
} from "@/components/ui/card";
import { ArrowLeft, FileText, Download, ExternalLink } from "lucide-react";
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
  
  const handleViewPdf = (pdfDataUri: string) => {
    if (!pdfDataUri || !pdfDataUri.startsWith('data:application/pdf;base64,')) {
        toast({
            title: "Invalid PDF Data",
            description: "The stored file is not a valid PDF.",
            variant: "destructive",
        });
        return;
    }

    try {
        const byteCharacters = atob(pdfDataUri.substring('data:application/pdf;base64,'.length));
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {type: 'application/pdf'});

        if (blob.size === 0) {
           throw new Error("Created Blob is empty.");
        }

        const fileURL = URL.createObjectURL(blob);
        const pdfWindow = window.open(fileURL, '_blank');
        
        setTimeout(() => URL.revokeObjectURL(fileURL), 100);
        
        if (!pdfWindow || pdfWindow.closed || typeof pdfWindow.closed === 'undefined') {
            toast({
                title: "Pop-up Blocked",
                description: "Your browser may be blocking new tabs. Please allow pop-ups for this site.",
                variant: "destructive",
            });
        }
        
    } catch (error) {
        console.error("Error opening PDF:", error);
        toast({
            title: "Could not display PDF",
            description: "An error occurred while trying to display the file. The data may be corrupted.",
            variant: "destructive",
        });
    }
  };

  const handleDownloadPdf = (pdfDataUri: string, fileName: string) => {
    if (!pdfDataUri || !pdfDataUri.startsWith('data:application/pdf;base64,')) {
        toast({ title: "No PDF to Download", variant: "destructive" });
        return;
    }
     try {
        const byteCharacters = atob(pdfDataUri.substring('data:application/pdf;base64,'.length));
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {type: 'application/pdf'});
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName.replace(/ /g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    } catch (error) {
         console.error("Download error:", error);
         toast({ title: "Download Failed", description: "Could not download the PDF file.", variant: "destructive" });
    }
  }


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
      // Handles both yyyy-MM-dd and full ISO strings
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
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View Newsletter
                        </Button>
                         <Button size="lg" variant="secondary" onClick={() => handleDownloadPdf(pdfUrl, name)}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                        </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mt-4">If a new tab does not open, please check if your browser is blocking pop-ups.</p>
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

    