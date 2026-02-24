

"use client";

import Image from "next/image";
import { notFound, useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar, Clock, MapPin, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { useFirebase } from "@/firebase";
import { doc, getDoc } from "firebase/firestore";
import type { Event } from "@/context/residents-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";

function EventDetailSkeleton() {
    return (
        <>
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10" />
                <Skeleton className="h-8 w-64" />
            </div>
            <Card className="overflow-hidden">
                <Skeleton className="aspect-[16/9] w-full" />
                <CardContent className="p-6">
                  <div className="grid gap-6 md:grid-cols-3">
                      <div className="md:col-span-2 space-y-4">
                          <Skeleton className="h-10 w-3/4" />
                          <Skeleton className="h-5 w-full" />
                          <Skeleton className="h-5 w-5/6" />
                      </div>
                      <div className="space-y-4 rounded-lg bg-muted/50 p-4">
                          <Skeleton className="h-6 w-24" />
                          <div className="space-y-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                          </div>
                      </div>
                  </div>
                </CardContent>
            </Card>
        </>
    )
}

export default function EventDetailPage() {
  const params = useParams();
  const { firestore } = useFirebase();
  const eventId = Array.isArray(params.id) ? params.id[0] : params.id;
  
  const [event, setEvent] = useState<(Event & {id: string}) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);


  useEffect(() => {
    if (!firestore || !eventId) {
      setIsLoading(false);
      return;
    };
    
    const fetchEvent = async () => {
      setIsLoading(true);
      setError(null);
      
      const eventRef = doc(firestore, "events", eventId);
      
      try {
        const docSnap = await getDoc(eventRef);
        if (docSnap.exists()) {
          setEvent({ id: docSnap.id, ...docSnap.data() } as Event & {id: string});
        } else {
          setEvent(null);
        }
      } catch (err: any) {
        console.error("Error fetching event document:", err);
        setError(err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchEvent();
    
  }, [firestore, eventId]);

  if (isLoading) {
    return <EventDetailSkeleton />;
  }
  
  if (error) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>Could not load the event. Please try again later.</p>
                <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
            </CardContent>
        </Card>
    )
  }

  if (!event) {
    notFound();
  }

  return (
    <>
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/events">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Events</span>
          </Link>
        </Button>
        <h1 className="text-lg font-semibold md:text-2xl font-headline">
          {event.title}
        </h1>
      </div>
      <Card className="overflow-hidden">
        {event.image && (
          <CardHeader className="p-0">
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              <Image
                alt={event.title}
                className="object-cover"
                src={event.image}
                data-ai-hint={event.imageHint}
                fill
                sizes="100vw"
                priority
              />
            </div>
          </CardHeader>
        )}
        <CardContent className="p-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-4">
                <CardTitle className="font-headline text-3xl">{event.title}</CardTitle>
                <p className="text-muted-foreground text-lg">{event.description}</p>
            </div>
            <div className="space-y-4 rounded-lg bg-muted/50 p-4">
                <h3 className="font-semibold text-lg">Event Details</h3>
                <div className="flex items-center gap-3 text-sm">
                    <Calendar className="w-5 h-5 text-muted-foreground"/>
                    <div>
                        <p className="font-medium">Date</p>
                        <p className="text-muted-foreground">{format(new Date(event.date.replace(/-/g, '/')), "PPP")}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                    <Clock className="w-5 h-5 text-muted-foreground"/>
                    <div>
                        <p className="font-medium">Time</p>
                        <p className="text-muted-foreground">{event.time}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                    <MapPin className="w-5 h-5 text-muted-foreground"/>
                    <div>
                        <p className="font-medium">Location</p>
                        <p className="text-muted-foreground">{event.location}</p>
                    </div>
                </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

