
"use client";

import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useResidents, useResidentsDispatch } from "@/context/residents-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function AlertsPage() {
  const { alerts } = useResidents();
  const dispatch = useResidentsDispatch();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [newAlert, setNewAlert] = useState({
    title: "",
    category: "Announcement",
    description: "",
  });

  const handleCreateAlert = () => {
    if (!newAlert.title || !newAlert.description) {
      toast({
        title: "Missing Information",
        description: "Please fill out all fields to create an alert.",
        variant: "destructive",
      });
      return;
    }
    if (dispatch) {
      dispatch({ type: "ADD_PENDING_ALERT", payload: {
        id: `pa-${new Date().getTime()}`,
        author: "Current User", // In a real app, this would be the logged in user
        ...newAlert,
      } });
      toast({
        title: "Alert Submitted",
        description: "Your alert has been sent to an admin for approval.",
      });
      setOpen(false);
      setNewAlert({ title: "", category: "Announcement", description: "" });
    }
  };


  const getBadgeVariant = (category: string) => {
    switch (category) {
      case "Lost/Found Pet":
      case "Suspicious Activity":
        return "destructive";
      case "Lost/Found Item":
        return "secondary";
      case "Announcement":
        return "default";
      default:
        return "outline";
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">
          Neighborhood Alerts
        </h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Alert
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Alert</DialogTitle>
              <DialogDescription>
                Fill out the details below. Your alert will be reviewed by an admin
                before it is published.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="title" className="text-right">
                  Title
                </Label>
                <Input
                  id="title"
                  value={newAlert.title}
                  onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="category" className="text-right">
                  Category
                </Label>
                <Select
                  value={newAlert.category}
                  onValueChange={(value) => setNewAlert({ ...newAlert, category: value })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Announcement">Announcement</SelectItem>
                    <SelectItem value="Lost/Found Pet">Lost/Found Pet</SelectItem>
                    <SelectItem value="Lost/Found Item">Lost/Found Item</SelectItem>
                    <SelectItem value="Suspicious Activity">Suspicious Activity</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="description" className="text-right pt-2">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={newAlert.description}
                  onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                  className="col-span-3"
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" onClick={handleCreateAlert}>Submit for Approval</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {alerts.length > 0 ? alerts.map((alert) => (
          <Card
            key={alert.id}
            className="overflow-hidden transform transition-all duration-300 hover:shadow-xl hover:scale-105"
          >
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
                <CardTitle className="font-headline tracking-tight text-xl">
                  {alert.title}
                </CardTitle>
                <Badge variant={getBadgeVariant(alert.category)}>
                  {alert.category}
                </Badge>
              </div>
              <CardDescription>
                Posted by {alert.author} - {alert.timestamp}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {alert.description}
              </p>
            </CardContent>
          </Card>
        )) : (
          <div className="col-span-full text-center py-16">
            <p className="text-muted-foreground">No active alerts right now.</p>
          </div>
        )}
      </div>
    </>
  );
}
