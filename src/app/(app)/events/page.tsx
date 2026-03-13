

"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar, Clock, MapPin } from 'lucide-react';
import { format } from "date-fns";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, where } from "firebase/firestore";
import type { Event } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";

function EventCardSkeleton() {
  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="p-0">
        <Skeleton className="aspect-[4/3] w-full rounded-t-lg" />
      </CardHeader>
      <CardContent className="p-6 flex-1">
        <Skeleton className="h-6 w-3/4 mb-2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6 mt-2" />
      </CardContent>
      <CardFooter className="p-6 pt-0 bg-muted/50 flex flex-col items-start gap-3 rounded-b-lg">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-5 w-2/3" />
      </CardFooter>
    </Card>
  )
}

export default function EventsPage() {
  const { firestore } = useFirebase();

  // Get today's date in 'yyyy-MM-dd' format to filter out past events.
  const today = format(new Date(), 'yyyy-MM-dd');

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // Query for events that are today or in the future, ordered by the soonest first.
    return query(
        collection(firestore, "events"), 
        where("date", ">=", today), 
        orderBy("date", "asc")
    );
  }, [firestore, today]);

  const { data: events, isLoading: eventsLoading } = useCollection<Event>(eventsQuery);
  
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Upcoming Events</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {eventsLoading && Array.from({ length: 3 }).map((_, i) => <EventCardSkeleton key={i} />)}
        {!eventsLoading && events && events.length > 0 && (
          events.map((event) => (
            <Link href={`/events/${event.id}`} key={event.id} className="block group">
              <Card className="flex flex-col h-full overflow-hidden transform transition-all duration-300 group-hover:shadow-2xl group-hover:-translate-y-1">
                {event.image && (
                  <div className="relative w-full overflow-hidden rounded-t-lg">
                    <Image
                        alt={event.title}
                        className="w-full h-auto object-cover transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint={event.imageHint}
                        src={event.image}
                        width={800}
                        height={600}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  </div>
                )}
                <CardContent className="p-6 flex-1">
                  <CardTitle className="font-headline tracking-tight text-xl mb-2">{event.title}</CardTitle>
                  <CardDescription>{event.description}</CardDescription>
                </CardContent>
                <CardFooter className="p-6 pt-0 bg-muted/50 flex flex-col items-start gap-2 rounded-b-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4"/>
                        <span>{format(new Date(event.date.replace(/-/g, '/')), "PP")}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4"/>
                        <span>{event.time}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4"/>
                        <span>{event.location}</span>
                    </div>
                </CardFooter>
              </Card>
            </Link>
          ))
        )}
         {!eventsLoading && (!events || events.length === 0) && (
          <div className="col-span-full text-center py-16">
            <p className="text-muted-foreground">There are no upcoming events scheduled at this time.</p>
          </div>
        )}
      </div>
    </>
  );
}

