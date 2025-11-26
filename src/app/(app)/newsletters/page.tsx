import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { newsletters } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { ArrowRight } from 'lucide-react';

export default function NewslettersPage() {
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
              <CardDescription>{newsletter.date}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{newsletter.excerpt}</p>
            </CardContent>
            <CardFooter>
              <Button variant="ghost" className="text-primary hover:text-primary">
                Read More <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </>
  );
}
