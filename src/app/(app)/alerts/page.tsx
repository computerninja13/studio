

"use client";

import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { type Alert } from "@/context/residents-context";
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
import { PlusCircle, Image as ImageIcon, Mail, Phone, User, Trash2 } from "lucide-react";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { useUser } from "@/context/user-context";
import type { User as UserType } from "@/context/user-context";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { collection, addDoc, query, where, orderBy, doc, deleteDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";

function AlertSkeleton() {
    return (
        <Card className="flex flex-col">
            <Skeleton className="aspect-[4/3] w-full" />
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="flex-1 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
            </CardContent>
            <CardFooter className="flex-col items-start gap-3 bg-muted/50 p-4">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-5 w-3/4" />
            </CardFooter>
        </Card>
    );
}

function AlertsPageContents() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  
  const initialNewAlertState = {
    title: "",
    category: "Announcement",
    description: "",
    image: null as string | null,
    imageHint: "",
  };

  const [newAlert, setNewAlert] = useState(initialNewAlertState);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const alertsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, "alerts"), where("approved", "==", true), orderBy("timestamp", "desc"));
  }, [firestore]);

  const { data: alerts, isLoading: alertsLoading } = useCollection<Alert>(alertsQuery);
  
  const usersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const { data: allUsers } = useCollection<UserType>(usersQuery);

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewAlert({...newAlert, image: reader.result as string});
      };
      reader.readAsDataURL(file);
    }
  };


  const handleCreateAlert = async () => {
    if (!newAlert.title || !newAlert.description) {
      toast({
        title: "Missing Information",
        description: "Please fill out all fields to create an alert.",
        variant: "destructive",
      });
      return;
    }
     if (!firestore || !user) {
      toast({
        title: "Authentication Error",
        description: "You must be logged in to create an alert.",
        variant: "destructive",
      });
      return;
    }

    try {
        await addDoc(collection(firestore, 'alerts'), {
            authorId: user.id,
            author: user.name,
            authorEmail: user.email,
            authorPhone: user.phone,
            title: newAlert.title,
            category: newAlert.category,
            description: newAlert.description,
            image: newAlert.image,
            imageHint: newAlert.imageHint,
            approved: false,
            timestamp: serverTimestamp(),
        });
        
        if (allUsers) {
            const admins = allUsers.filter(u => u.role === 'admin');
            const adminEmails = admins.map(a => a.email).filter(Boolean) as string[];

            if (adminEmails.length > 0) {
                 await fetch('/api/send-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        to: adminEmails,
                        subject: 'New Neighborhood Alert Pending Approval',
                        html: `
                            <h1>New Alert Submitted</h1>
                            <p>A new alert titled "<strong>${newAlert.title}</strong>" has been submitted by <strong>${user.name}</strong> and is waiting for approval.</p>
                            <p>Please visit the admin panel to review and publish it.</p>
                            <a href="{{APP_BASE_URL}}/admin">Go to Admin Panel</a>
                        `,
                        fromName: 'Silver Lake Admin'
                    })
                });
            }
        }

        toast({
            title: "Alert Submitted",
            description: "Your alert has been sent to an admin for approval.",
        });
        setOpen(false);
        setNewAlert(initialNewAlertState);
    } catch (error) {
        console.error("Error creating alert:", error);
        toast({ title: "Submission Failed", description: "Could not submit your alert. Please try again.", variant: "destructive" });
    }
  };
  
  const handleDeleteAlert = async (id: string) => {
    if(!firestore) return;
    const alertRef = doc(firestore, 'alerts', id);
    try {
        await deleteDoc(alertRef);
        toast({
            title: "Alert Removed",
            description: "The alert has been successfully deleted.",
            variant: "destructive"
        })
    } catch (error) {
        console.error("Error deleting alert:", error);
        toast({ title: "Deletion Failed", description: "Could not delete the alert.", variant: "destructive" });
    }
  }

  const getAlertDate = (timestamp: any): string => {
    if (!timestamp) {
      return "Pending...";
    }
    if (timestamp instanceof Timestamp) {
      return timestamp.toDate().toLocaleDateString();
    }
    if (timestamp && typeof timestamp.toDate === 'function') {
      return timestamp.toDate().toLocaleDateString();
    }
    try {
      const date = new Date(timestamp);
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString();
      }
    } catch (e) {
      // Fall through to invalid date
    }
    return "Invalid Date";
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
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Alert</DialogTitle>
              <DialogDescription>
                Fill out the details below. Your alert will be reviewed by an admin
                before it is published.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">
                  Title
                </Label>
                <Input
                  id="title"
                  value={newAlert.title}
                  onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">
                  Category
                </Label>
                <Select
                  value={newAlert.category}
                  onValueChange={(value) => setNewAlert({ ...newAlert, category: value })}
                >
                  <SelectTrigger>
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
               <div className="space-y-2">
                <Label htmlFor="description">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={newAlert.description}
                  onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                 <Label>Image (Optional)</Label>
                 {newAlert.image ? (
                    <div className="relative aspect-video w-full">
                        <Image src={newAlert.image} alt="Alert preview" fill className="rounded-md object-cover"/>
                        <Button variant="destructive" size="sm" className="absolute top-2 right-2" onClick={() => setNewAlert({...newAlert, image: null})}>Remove</Button>
                    </div>
                 ) : (
                    <Button variant="outline" className="w-full" onClick={() => fileInputRef.current?.click()}>
                        <ImageIcon className="mr-2 h-4 w-4"/>
                        Upload Image
                    </Button>
                 )}
                <Input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handlePhotoChange}
                    className="hidden"
                    accept="image/*"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setOpen(false); setNewAlert(initialNewAlertState)}}>Cancel</Button>
              <Button type="submit" onClick={handleCreateAlert}>Submit for Approval</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {alertsLoading && Array.from({length: 3}).map((_, i) => <AlertSkeleton key={i} />)}
        {!alertsLoading && alerts && user && alerts.length > 0 ? alerts.map((alert) => (
          <Card
            key={alert.id}
            className="overflow-hidden transform transition-all duration-300 hover:shadow-xl hover:scale-105 flex flex-col"
          >
            {alert.image && (
              <div className="relative w-full overflow-hidden rounded-t-lg">
                <Image
                  alt={alert.title}
                  src={alert.image}
                  data-ai-hint={alert.imageHint}
                  width={800}
                  height={600}
                  className="w-full h-auto object-cover"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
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
                Posted on {getAlertDate(alert.timestamp)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <p className="text-sm text-muted-foreground">
                {alert.description}
              </p>
            </CardContent>
            <CardFooter className="flex-col items-start gap-3 bg-muted/50 p-4">
                <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Contact:</span>
                    <span className="text-muted-foreground">{alert.author}</span>
                </div>
                {alert.authorEmail && (
                    <a href={`mailto:${alert.authorEmail}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                        <Mail className="h-4 w-4" />
                        {alert.authorEmail}
                    </a>
                )}
                {alert.authorPhone && (
                     <a href={`tel:${alert.authorPhone}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                        <Phone className="h-4 w-4" />
                        {alert.authorPhone}
                    </a>
                )}
                {(user.role === 'admin' || user.id === alert.authorId) && (
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                             <Button variant="destructive" size="sm" className="mt-2 w-full">
                                <Trash2 className="mr-2 h-4 w-4"/>
                                Delete Alert
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete this alert.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteAlert(alert.id)}>Continue</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </CardFooter>
          </Card>
        )) : (
         !alertsLoading && (
            <div className="col-span-full text-center py-16">
                <p className="text-muted-foreground">No active alerts right now.</p>
            </div>
          )
        )}
      </div>
    </>
  );
}


export default function AlertsPage() {
  const { isLoading: isUserLoading } = useUser();
  
  // The main layout now acts as a gatekeeper. We just need to show a loading state
  // while the user context and approval status are being resolved.
  if (isUserLoading) {
      return (
        <>
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">
                Neighborhood Alerts
                </h1>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <AlertSkeleton key={i} />)}
            </div>
        </>
      )
  }

  // If this page renders, the user is guaranteed to be approved.
  return <AlertsPageContents />;
}

    
