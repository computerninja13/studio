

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
import { collection, query, orderBy } from "firebase/firestore";
import type { Event } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";

function EventCardSkeleton() {
  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="p-0">
        <Skeleton className="aspect-[3/2] w-full rounded-t-lg" />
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
  const eventsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, "events"), orderBy("date", "desc"));
  }, [firestore]);

  const { data: events, isLoading: eventsLoading } = useCollection<Event>(eventsQuery);
  
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Upcoming Events</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {eventsLoading && Array.from({ length: 3 }).map((_, i) => <EventCardSkeleton key={i} />)}
        {!eventsLoading && events && events.map((event) => {
          return (
            <Link href={`/events/${event.id}`} key={event.id} className="block group">
              <Card className="flex flex-col h-full overflow-hidden transform transition-all duration-300 group-hover:shadow-2xl group-hover:-translate-y-1">
                <CardHeader className="p-0">
                  {event.image && (
                      <div className="relative w-full aspect-[3/2] overflow-hidden">
                      <Image
                          alt={event.title}
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          data-ai-hint={event.imageHint}
                          src={event.image}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                      </div>
                  )}
                </CardHeader>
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
          )
        })}
         {!eventsLoading && events?.length === 0 && (
          <div className="col-span-full text-center py-16">
            <p className="text-muted-foreground">No upcoming events have been scheduled yet.</p>
          </div>
        )}
      </div>
    </>
  );
}
