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
import { events } from "@/lib/data";
import { Calendar, Clock, MapPin } from 'lucide-react';

export default function EventsPage() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Upcoming Events</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <Link href={`/events/${event.id}`} key={event.id}>
            <Card className="flex flex-col h-full transform transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
              <CardHeader className="p-0">
                <Image
                  alt={event.title}
                  className="object-cover rounded-t-lg aspect-[3/2]"
                  data-ai-hint={event.imageHint}
                  height="400"
                  src={event.image}
                  width="600"
                />
              </CardHeader>
              <CardContent className="p-6 flex-1">
                <CardTitle className="font-headline tracking-tight text-xl mb-2">{event.title}</CardTitle>
                <CardDescription>{event.description}</CardDescription>
              </CardContent>
              <CardFooter className="p-6 pt-0 bg-muted/50 flex flex-col items-start gap-2 rounded-b-lg">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4"/>
                      <span>{event.date}</span>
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
        ))}
      </div>
    </>
  );
}