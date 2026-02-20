
"use client";
import { useState, useEffect } from "react";
import { useFirebase, useMemoFirebase } from "@/firebase";
import { doc, onSnapshot } from 'firebase/firestore';
import { notFound, useParams } from "next/navigation";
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

  const [metadata, setMetadata] = useState<Omit<Newsletter, 'pdfUrl'> | null>(null);
  const [pdfData, setPdfData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    if (!firestore || !newsletterId) return;

    const docRef = doc(firestore, 'newsletters', newsletterId);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
            const fullData = docSnap.data() as Newsletter;
            const { pdfUrl, ...meta } = fullData;
            setMetadata({ ...meta, id: docSnap.id });
            setPdfData(pdfUrl);
        } else {
            setMetadata(null);
            setPdfData(null);
        }
        setIsLoading(false);
    }, (error) => {
        console.error("Error fetching newsletter:", error);
        toast({ title: "Error", description: "Could not load the newsletter."});
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, [firestore, newsletterId, toast]);

  const dataUriToBlob = (dataUri: string) => {
    try {
      const [header, data] = dataUri.split(',');
      if (!header || !data) throw new Error("Invalid data URI format");
      const mime = header.match(/:(.*?);/)?.[1];
      if (!mime) throw new Error("Could not determine MIME type from data URI");
      const byteString = atob(data);
      let n = byteString.length;
      const u8arr = new Uint8Array(n);
      while(n--){
          u8arr[n] = byteString.charCodeAt(n);
      }
      return new Blob([u8arr], {type: mime});
    } catch (e: any) {
      console.error("Error converting data URI to Blob:", e);
      toast({
          title: "Corrupted PDF Data",
          description: e.message || "Could not process the PDF data stored in the database.",
          variant: "destructive",
      });
      return null;
    }
  }

  const handleViewPdf = () => {
    if (!pdfData) return;
    const blob = dataUriToBlob(pdfData);
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
    if (!newWindow) {
      toast({
          title: "Pop-up Blocked",
          description: "Please allow pop-ups for this site to view the PDF.",
          variant: "destructive",
      });
    }
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  const handleDownloadPdf = () => {
    if (!pdfData || !metadata) return;
    const blob = dataUriToBlob(pdfData);
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${metadata.name || 'newsletter'}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <NewsletterDetailSkeleton />;
  }

  if (!metadata) {
    notFound();
  }

  const name = metadata.name || "Untitled Newsletter";
  const publishedDate = metadata.publishedDate;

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
            {pdfData ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 py-16">
                    <FileText className="w-24 h-24 text-muted-foreground" />
                    <p className="text-muted-foreground max-w-md">This newsletter is available as a PDF. Click the button below to open it in a new tab or download it to your device.</p>
                     <div className="flex gap-4 mt-4">
                        <Button size="lg" onClick={handleViewPdf}>
                            View Newsletter
                        </Button>
                        <Button size="lg" variant="outline" onClick={handleDownloadPdf}>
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
