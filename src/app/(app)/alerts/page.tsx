import Image from 'next/image';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { alerts } from "@/lib/data";
import { Badge } from "@/components/ui/badge";

export default function AlertsPage() {
  const getBadgeVariant = (category: string) => {
    switch (category) {
      case "Lost Pet":
        return "destructive";
      case "Found Item":
        return "secondary";
      case "Announcement":
        return "default";
      default:
        return "outline";
    }
  };

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">Neighborhood Alerts</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {alerts.map((alert) => (
          <Card key={alert.id} className="overflow-hidden transform transition-all duration-300 hover:shadow-xl hover:scale-105">
            {alert.image && (
              <div className="aspect-[4/3] relative">
                <Image
                  alt={alert.title}
                  className="object-cover"
                  src={alert.image}
                  data-ai-hint={alert.imageHint}
                  fill
                />
              </div>
            )}
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="font-headline tracking-tight text-xl">{alert.title}</CardTitle>
                <Badge variant={getBadgeVariant(alert.category)}>
                  {alert.category}
                </Badge>
              </div>
              <CardDescription>
                Posted by {alert.author} - {alert.timestamp}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{alert.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
