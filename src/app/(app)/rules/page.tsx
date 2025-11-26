
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { useResidents } from "@/context/residents-context";


export default function RulesAndTipsPage() {
  const { rulesAndTips } = useResidents();

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Rules & Tips</h1>
      </div>
      <div className="grid gap-6">
        {rulesAndTips.length > 0 ? rulesAndTips.map((rule) => (
          <Card key={rule.id} className="overflow-hidden">
             <div className="grid md:grid-cols-3">
                {rule.image && (
                    <div className="md:col-span-1 relative aspect-[4/3] md:aspect-auto">
                        <Image
                            alt={rule.title}
                            className="object-cover"
                            src={rule.image}
                            data-ai-hint={rule.imageHint}
                            fill
                        />
                    </div>
                )}
                <div className={rule.image ? "md:col-span-2" : "md:col-span-3"}>
                    <CardHeader>
                        <CardTitle className="font-headline tracking-tight text-2xl">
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
        )) : (
          <div className="col-span-full text-center py-16">
            <p className="text-muted-foreground">No rules or tips have been added yet.</p>
          </div>
        )}
      </div>
    </>
  );
}
