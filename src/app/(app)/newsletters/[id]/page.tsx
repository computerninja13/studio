
"use client";
import { useResidents } from "@/context/residents-context";
import { notFound, useParams } from "next/navigation";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NewsletterDetailPage() {
  const { newsletters } = useResidents();
  const params = useParams();
  const newsletter = newsletters.find((n) => n.id === params.id);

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
          {newsletter.name}
        </h1>
      </div>
      <Card className="overflow-hidden">
        <CardHeader>
            <CardTitle className="font-headline tracking-tight text-3xl">
              {newsletter.name}
            </CardTitle>
            <CardDescription>Published on {format(new Date(`${newsletter.publishedDate}T00:00:00`), "PPPP")}</CardDescription>
        </CardHeader>
        <CardContent className="h-[calc(100vh-250px)]">
            {newsletter.pdfUrl ? (
                <embed src={newsletter.pdfUrl} type="application/pdf" width="100%" height="100%" />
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
