
"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, FileText } from "lucide-react";
import { useResidents } from "@/context/residents-context";

// Function to create a plain text excerpt from HTML
const createExcerpt = (html: string, length = 150) => {
  const text = html.replace(/<[^>]+>/g, ''); // Strip HTML tags
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
};

export default function RulesAndTipsPage() {
  const { rulesAndTips } = useResidents();

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Rules & Tips</h1>
      </div>
      <div className="grid gap-6">
        {rulesAndTips.length > 0 ? rulesAndTips.map((rule) => (
          <Link href={`/rules/${rule.id}`} key={rule.id} className="block">
            <Card className="transition-shadow duration-300 hover:shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline tracking-tight text-xl">
                        {rule.title}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <CardDescription>
                        {createExcerpt(rule.description)}
                    </CardDescription>
                </CardContent>
                 <CardFooter>
                    <Button variant="ghost" className="text-primary hover:text-primary px-0">
                        Read More <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                </CardFooter>
            </Card>
          </Link>
        )) : (
          <div className="col-span-full text-center py-16">
            <p className="text-muted-foreground">No rules or tips have been added yet.</p>
          </div>
        )}
      </div>
    </>
  );
}
