
"use client";

import Link from "next/link";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useResidents } from "@/context/residents-context";
import { Button } from "@/components/ui/button";
import { ArrowRight } from 'lucide-react';

// Function to create a plain text excerpt from HTML
const createExcerpt = (html: string, length = 150) => {
  const text = html.replace(/<[^>]+>/g, ''); // Strip HTML tags
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
};


export default function NewslettersPage() {
  const { newsletters } = useResidents();
  
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Newsletters</h1>
      </div>
      <div className="flex flex-col gap-6">
        {newsletters.map((newsletter) => (
          <Card key={newsletter.id} className="transition-shadow duration-300 hover:shadow-md">
            <CardHeader>
              <CardTitle className="font-headline tracking-tight text-xl">{newsletter.title}</CardTitle>
              <CardDescription>{format(new Date(newsletter.publishedDate), "PP")}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{createExcerpt(newsletter.content)}</p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="ghost" className="text-primary hover:text-primary">
                <Link href={`/newsletters/${newsletter.id}`}>
                  Read More <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </>
  );
}
