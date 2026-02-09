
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
import { useResidents } from "@/context/residents-context";
import { format } from "date-fns";

export default function EventDetailPage() {
  const { events } = useResidents();
  const params = useParams();
  const event = events.find((e) => e.id === params.id);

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
            <div className="aspect-[16/9] relative">
              <Image
                alt={event.title}
                className="object-cover"
                src={event.image}
                data-ai-hint={event.imageHint}
                fill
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
                        <p className="text-muted-foreground">{format(new Date(event.date), "PPP")}</p>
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
