

"use client"

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, ArrowLeft, Megaphone, FileText, PlusCircle, Image as ImageIcon, Trash2, Pencil, Home, Upload, Users, Check, ChevronsUpDown, Copy, Newspaper, CalendarDays, Loader2, ExternalLink, Download } from "lucide-react";
import type { Newsletter, Event } from "@/context/residents-context";
import { Separator } from "@/components/ui/separator";
import { useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { RuleAndTip, BoardMember, Alert as PendingAlertType } from "@/context/residents-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { sendWelcomeEmail, sendAlertNotification, sendNewsletterNotification, sendEventNotification } from "./actions";
import { format } from "date-fns";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, query, where, doc, getDocs, orderBy, writeBatch, setDoc, deleteDoc, serverTimestamp, addDoc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import type { User } from "@/context/user-context";
import dynamic from 'next/dynamic';

const SunEditor = dynamic(() => import("suneditor-react"), {
  ssr: false,
});

const initialManagedUserState = {
    id: '',
    name: '',
    email: '',
    phone: '',
    address: '',
};

export default function AdminPage() {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const router = useRouter();
  
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleAndTip | null>(null);
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [approvedUserInfo, setApprovedUserInfo] = useState<{name: string, email: string} | null>(null);

  const initialNewRuleState: Omit<RuleAndTip, 'id'> = {
    title: "",
    description: "",
    image: null as string | null,
    imageHint: "rule tip",
  };
  const [newRule, setNewRule] = useState(initialNewRuleState);

  const ruleImageInputRef = useRef<HTMLInputElement>(null);
  const addressCsvInputRef = useRef<HTMLInputElement>(null);
  const eventImageInputRef = useRef<HTMLInputElement>(null);
  const newsletterPdfInputRef = useRef<HTMLInputElement>(null);
  
  const [newAddress, setNewAddress] = useState("");

  const [isBoardMemberDialogOpen, setIsBoardMemberDialogOpen] = useState(false);
  const [editingBoardMember, setEditingBoardMember] = useState<BoardMember | null>(null);
  
  const initialNewBoardMemberState: Omit<BoardMember, 'primaryMember'> = {
    userId: '',
    district: '',
    responsibilities: [],
  };
  const [newBoardMember, setNewBoardMember] = useState(initialNewBoardMemberState);
  const [openResidentSelect, setOpenResidentSelect] = useState(false);
  const [responsibilitiesInput, setResponsibilitiesInput] = useState("");

  const [isNewsletterDialogOpen, setIsNewsletterDialogOpen] = useState(false);
  const [editingNewsletter, setEditingNewsletter] = useState<Newsletter | null>(null);
  const initialNewNewsletterState: Omit<Newsletter, 'id' | 'pdfUrl'> = {
    name: "",
    publishedDate: format(new Date(), "yyyy-MM-dd"),
  };
  
  const [newNewsletter, setNewNewsletter] = useState<Omit<Newsletter, 'id'>>(initialNewNewsletterState as Newsletter);
  const [newNewsletterPdf, setNewNewsletterPdf] = useState<File | null>(null);
  const [isSubmittingNewsletter, setIsSubmittingNewsletter] = useState(false);

  const [isNotifyNewsletterDialogOpen, setIsNotifyNewsletterDialogOpen] = useState(false);
  const [newsletterToSend, setNewsletterToSend] = useState<Newsletter | null>(null);
  
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const initialNewEventState: Omit<Event, 'id'> = {
    title: "",
    description: "",
    date: format(new Date(), "yyyy-MM-dd"),
    time: "12:00 PM",
    location: "",
    image: null,
    imageHint: "event photo",
  };
  const [newEvent, setNewEvent] = useState<Omit<Event, 'id'>>(initialNewEventState);
  
  const [isNotifyEventDialogOpen, setIsNotifyEventDialogOpen] = useState(false);
  const [eventToSend, setEventToSend] = useState<Event | null>(null);
  
  const [isManagedUserDialogOpen, setIsManagedUserDialogOpen] = useState(false);
  const [editingManagedUser, setEditingManagedUser] = useState<User | null>(null);
  const [managedUserData, setManagedUserData] = useState(initialManagedUserState);
  const [openAddressSelectForManagedUser, setOpenAddressSelectForManagedUser] = useState(false);
  const [isSavingManagedUser, setIsSavingManagedUser] = useState(false);

  // Firestore Queries
  const pendingAlertsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, "alerts"), where("approved", "==", false), orderBy("timestamp", "desc")) : null, [firestore]);
  const { data: pendingAlerts, isLoading: pendingAlertsLoading } = useCollection<PendingAlertType>(pendingAlertsQuery);
  
  const pendingApprovalsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, "users"), where("approved", "==", false)) : null, [firestore]);
  const { data: pendingApprovals, isLoading: pendingApprovalsLoading } = useCollection<User>(pendingApprovalsQuery);

  const liveUsersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const { data: liveUsers, isLoading: usersLoading } = useCollection<User>(liveUsersQuery);
  
  const liveBoardMembersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'boardMembers') : null, [firestore]);
  const { data: liveBoardMembers, isLoading: boardMembersLoading } = useCollection<BoardMember>(liveBoardMembersQuery);

  const rulesQuery = useMemoFirebase(() => firestore ? collection(firestore, "rules") : null, [firestore]);
  const { data: rulesAndTips, isLoading: rulesLoading } = useCollection<RuleAndTip>(rulesQuery);
  
  const liveNewslettersQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'newsletters'), orderBy("publishedDate", "desc")) : null, [firestore]);
  const { data: liveNewsletters, isLoading: newslettersLoading } = useCollection<Newsletter>(liveNewslettersQuery);

  const liveEventsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'events'), orderBy("date", "desc")) : null, [firestore]);
  const { data: liveEvents, isLoading: eventsLoading } = useCollection<Event>(liveEventsQuery);
  
  const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
  const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

  const approvedUsersForDropdown = useMemo(() => {
    if (!liveUsers) return [];
    return liveUsers.filter(user => user.approved);
  }, [liveUsers]);

  const boardMembersForDisplay = useMemo(() => {
    if (!liveBoardMembers || !liveUsers) return [];
    const usersMap = new Map(liveUsers.map(u => [u.id, u]));

    return liveBoardMembers.map(member => {
        const user = usersMap.get(member.userId);
        return {
            ...member,
            primaryMember: user?.name || member.primaryMember,
            address: user?.address || "Unknown Address",
        };
    });
  }, [liveBoardMembers, liveUsers]);

  const handleApprove = (approval: User) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', approval.id);
    setDoc(userRef, { approved: true }, { merge: true });

    setApprovedUserInfo({ name: approval.name, email: approval.email });
    setIsApprovalDialogOpen(true);
    toast({
      title: "User Approved",
      description: "Remember to send them a welcome email!",
    });
  };
  
  const handleSendWelcomeEmail = async () => {
    if (!approvedUserInfo) return;
    
    const result = await sendWelcomeEmail(approvedUserInfo.email, approvedUserInfo.name);

    if (result.success) {
      toast({
        title: "Welcome Email Sent",
        description: `An email has been sent to ${approvedUserInfo.name}.`,
      });
    } else {
      toast({
        title: "Failed to Send Email",
        description: result.error || "An unknown error occurred.",
        variant: "destructive",
      });
    }
    setIsApprovalDialogOpen(false);
    setApprovedUserInfo(null);
  };

  const handleDeny = (approval: User) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', approval.id);
    deleteDoc(userRef);

    toast({
      title: "User Denied",
      description: "The user's request has been denied and their data has been removed.",
      variant: "destructive",
    });
  };

  const handleApproveAlert = async (id: string) => {
    if (!firestore) return;
    const alertToApprove = pendingAlerts?.find(a => a.id === id);
    if (!alertToApprove) return;

    const q = query(collection(firestore, 'users'), where('subscriptions.alerts', '==', true));
    const querySnapshot = await getDocs(q);
    const subscribers = querySnapshot.docs.map(doc => doc.data().email).filter(email => email);

    if (subscribers.length > 0) {
      await sendAlertNotification(subscribers, alertToApprove);
      toast({
        title: "Alert Approved & Subscribers Notified",
        description: `The alert has been published and an email has been sent to ${subscribers.length} subscribers.`,
      });
    } else {
      toast({
          title: "Alert Approved",
          description: "The alert has been published to the neighborhood.",
      });
    }

    const alertRef = doc(firestore, 'alerts', id);
    setDoc(alertRef, { approved: true, timestamp: serverTimestamp() }, { merge: true });
  };

  const handleDenyAlert = (id: string) => {
    if (!firestore) return;
    const alertRef = doc(firestore, 'alerts', id);
    deleteDoc(alertRef);
    toast({
      title: "Alert Denied",
      description: "The alert has been rejected and deleted.",
      variant: "destructive",
    });
  };

  const handleRuleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (editingRule) {
            setEditingRule({...editingRule, image: reader.result as string});
        } else {
            setNewRule({...newRule, image: reader.result as string});
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveRule = () => {
    if (!firestore) return;
    const ruleToSave = editingRule || newRule;
    if (!ruleToSave.title || !ruleToSave.description) {
      toast({
        title: "Missing Information",
        description: "Please fill out title and description.",
        variant: "destructive",
      });
      return;
    }
    
    const isEditing = !!editingRule;
    const docId = isEditing ? editingRule.id : doc(collection(firestore, 'rules')).id;
    const ruleRef = doc(firestore, 'rules', docId);

    const payload: Omit<RuleAndTip, 'id'> = {
        title: ruleToSave.title,
        description: ruleToSave.description,
        image: ruleToSave.image,
        imageHint: ruleToSave.imageHint,
    };

    setDoc(ruleRef, payload, { merge: true });

    toast({
        title: isEditing ? "Rule Updated" : "Rule Added",
        description: `The rule has been successfully ${isEditing ? 'updated' : 'added'}.`,
    });
    
    closeRuleDialog();
  };

  const handleDeleteRule = (id: string) => {
    if (!firestore) return;
    deleteDoc(doc(firestore, 'rules', id));
    toast({
      title: "Rule Deleted",
      description: "The rule has been removed.",
      variant: "destructive"
    });
  };

  const handleAddAddress = () => {
    if (!newAddress.trim()) {
      toast({
        title: "Address cannot be empty",
        variant: "destructive",
      });
      return;
    }
    if (firestore) {
      setDoc(doc(firestore, "addresses", newAddress.trim()), {});
      toast({
        title: "Address Added",
        description: `${newAddress.trim()} can now be selected during signup.`,
      });
      setNewAddress("");
    }
  };
  
  const handleDeleteAddress = (address: string) => {
    const isAddressInUse = liveUsers?.some(user => user.address === address);
    if (isAddressInUse) {
      toast({
        title: "Cannot Delete Address",
        description: "This address is currently in use by a resident.",
        variant: "destructive",
      });
      return;
    }

    if (firestore) {
      deleteDoc(doc(firestore, "addresses", address));
      toast({
        title: "Address Removed",
        description: `${address} has been removed.`,
        variant: "destructive",
      });
    }
  };

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !firestore) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        const lines = [...new Set(text.split('\n').map(line => line.trim()).filter(line => line))];
        const batch = writeBatch(firestore);
        lines.forEach(address => {
            const docRef = doc(firestore, 'addresses', address);
            batch.set(docRef, {});
        });
        await batch.commit();
        toast({
          title: "Addresses Imported",
          description: `${lines.length} new addresses were successfully imported from the CSV.`,
        });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const openEditDialog = (rule: RuleAndTip) => {
    setEditingRule(rule);
    setIsRuleDialogOpen(true);
  };
  
  const openNewDialog = () => {
    setEditingRule(null);
    setNewRule(initialNewRuleState);
    setIsRuleDialogOpen(true);
  }

  const closeRuleDialog = () => {
    setIsRuleDialogOpen(false);
    setEditingRule(null);
    setNewRule(initialNewRuleState);
  };
  
  const openBoardMemberDialog = (member?: BoardMember) => {
    if (member) {
      setEditingBoardMember(member);
      setResponsibilitiesInput(member.responsibilities.join(', '));
    } else {
      setEditingBoardMember(null);
      setNewBoardMember(initialNewBoardMemberState);
      setResponsibilitiesInput("");
    }
    setIsBoardMemberDialogOpen(true);
  };

  const closeBoardMemberDialog = () => {
    setIsBoardMemberDialogOpen(false);
    setEditingBoardMember(null);
    setNewBoardMember(initialNewBoardMemberState);
    setResponsibilitiesInput("");
  };
  
  const handleSaveBoardMember = () => {
      if (!firestore) return;
      const currentData = editingBoardMember || newBoardMember;
      const userId = currentData.userId;
      const district = editingBoardMember ? editingBoardMember.district : newBoardMember.district;
  
      if (!userId || !district) {
          toast({ title: "Missing Information", description: "Please select a resident and enter a district.", variant: "destructive" });
          return;
      }
  
      const user = approvedUsersForDropdown.find(u => u.id === userId);
      if (!user) {
        toast({ title: "Invalid User", description: "The selected user could not be found.", variant: "destructive" });
        return;
      }

      const payload: BoardMember = {
          userId,
          primaryMember: user.name,
          district,
          responsibilities: responsibilitiesInput.split(',').map(r => r.trim()).filter(Boolean),
      };
  
      const boardMemberRef = doc(firestore, 'boardMembers', payload.userId);
      setDoc(boardMemberRef, payload, {});

      toast({
          title: editingBoardMember ? "Board Member Updated" : "Board Member Added",
          description: `The board member has been successfully ${editingBoardMember ? 'updated' : 'added'}.`
      });
      
      closeBoardMemberDialog();
  };

  const handleDeleteBoardMember = (userId: string) => {
    if (!firestore) return;
    const boardMemberRef = doc(firestore, 'boardMembers', userId);
    deleteDoc(boardMemberRef);
    toast({ title: "Board Member Removed", description: "The member has been removed from the board.", variant: 'destructive' });
  };

  const openNewsletterDialog = (newsletter?: Newsletter) => {
    if (newsletter) {
        setEditingNewsletter(newsletter);
        setNewNewsletter({ name: newsletter.name, publishedDate: newsletter.publishedDate, pdfUrl: newsletter.pdfUrl });
    } else {
        setEditingNewsletter(null);
        setNewNewsletter(initialNewNewsletterState as Newsletter);
    }
    setNewNewsletterPdf(null);
    setIsNewsletterDialogOpen(true);
  };

  const closeNewsletterDialog = () => {
      setIsNewsletterDialogOpen(false);
      setEditingNewsletter(null);
      setNewNewsletter(initialNewNewsletterState as Newsletter);
      setNewNewsletterPdf(null);
  };

  const handleNewsletterPdfChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast({
          title: "Invalid File Type",
          description: "Please upload a valid PDF file.",
          variant: "destructive",
        });
        return;
      }
      setNewNewsletterPdf(file);
    }
  };

  const handleSaveNewsletter = async () => {
    if (!firestore) return;

    const isEditing = !!editingNewsletter;
    const dataToSave = newNewsletter;
    
    if (!dataToSave.name || (!newNewsletterPdf && !isEditing)) {
        toast({ title: "Missing Information", description: "Please provide a name and a PDF.", variant: "destructive" });
        return;
    }
    
    setIsSubmittingNewsletter(true);
    try {
        const docId = isEditing ? editingNewsletter!.id : doc(collection(firestore, 'newsletters')).id;
        let finalPdfUrl = isEditing ? editingNewsletter!.pdfUrl : "";

        if (newNewsletterPdf) {
            finalPdfUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsDataURL(newNewsletterPdf);
            });
        }
    
        const payload: Omit<Newsletter, 'id'> = {
            name: dataToSave.name,
            publishedDate: dataToSave.publishedDate,
            pdfUrl: finalPdfUrl,
        };
        
        const newsletterDocRef = doc(firestore, 'newsletters', docId);
        await setDoc(newsletterDocRef, payload, { merge: true });
    
        const finalNewsletterData: Newsletter = { ...payload, id: docId };
    
        toast({
          title: isEditing ? "Newsletter Updated" : "Newsletter Added",
          description: `The newsletter has been successfully ${isEditing ? 'updated' : 'saved'}.`,
        });
    
        closeNewsletterDialog();
    
        if (!isEditing) {
          setNewsletterToSend(finalNewsletterData);
          setIsNotifyNewsletterDialogOpen(true);
        }
    } catch (error: any) {
        console.error("Error saving newsletter:", error);
        toast({ title: "Save Failed", description: "Could not save the newsletter. Please try again.", variant: "destructive" });
    } finally {
        setIsSubmittingNewsletter(false);
    }
  };

  const handleDeleteNewsletter = async (newsletter: Newsletter) => {
      if (!firestore) return;
      await deleteDoc(doc(firestore, 'newsletters', newsletter.id));
      toast({ title: "Newsletter Deleted", description: "The newsletter has been removed.", variant: "destructive" });
  };
  
  const dataUriToBlob = (dataUri: string) => {
    try {
      const [header, data] = dataUri.split(',');
      if (!header || !data) throw new Error("Invalid data URI format");
      const mime = header.match(/:(.*?);/)?.[1];
      if (!mime) throw new Error("Could not determine MIME type from data URI");
      const byteString = atob(data);
      let n = byteString.length;
      const u8arr = new Uint8Array(n);
      while(n--){
          u8arr[n] = byteString.charCodeAt(n);
      }
      return new Blob([u8arr], {type: mime});
    } catch (e: any) {
      console.error("Error converting data URI to Blob:", e);
      toast({
          title: "Corrupted PDF Data",
          description: e.message || "Could not process the PDF data stored in the database.",
          variant: "destructive",
      });
      return null;
    }
  }

  const handleViewPdf = (pdfDataUrl: string) => {
    const blob = dataUriToBlob(pdfDataUrl);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
    if (!newWindow) {
      toast({
          title: "Pop-up Blocked",
          description: "Please allow pop-ups for this site to view the PDF.",
          variant: "destructive",
      });
    }
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };
  
  const handleDownloadPdf = (pdfDataUrl: string, fileName: string) => {
    const blob = dataUriToBlob(pdfDataUrl);
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSendNewsletterNotification = async () => {
    if (!newsletterToSend || !liveUsers) return;

    const subscribers = liveUsers
        .filter(u => u.subscriptions.newsletters && u.email)
        .map(u => u.email);

    if (subscribers.length > 0) {
        const result = await sendNewsletterNotification(subscribers, newsletterToSend);
        if (result.success) {
            toast({
                title: "Newsletter Published & Subscribers Notified",
                description: `"${newsletterToSend.name}" has been published and an email sent to ${subscribers.length} subscribers.`,
            });
        } else {
            toast({
                title: "Email Failed to Send",
                description: result.error || "An unknown error occurred.",
                variant: "destructive",
            });
        }
    } else {
        toast({
            title: "Newsletter Published",
            description: `"${newsletterToSend.name}" has been published. There are no subscribers to notify.`,
        });
    }

    setIsNotifyNewsletterDialogOpen(false);
    setNewsletterToSend(null);
  };

  const openEventDialog = (event?: Event) => {
    if (event) {
        setEditingEvent(event);
        setNewEvent({ ...event });
    } else {
        setNewEvent(initialNewEventState);
        setEditingEvent(null);
    }
    setIsEventDialogOpen(true);
  };
  
  const closeEventDialog = () => {
    setIsEventDialogOpen(false);
    setEditingEvent(null);
    setNewEvent(initialNewEventState);
  };
  
  const handleEventImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // When editing, we need to update both the full 'editingEvent' object
        // and the 'newEvent' object which is bound to the form, to ensure
        // the preview updates correctly.
        if (editingEvent) {
          const updatedEvent = { ...editingEvent, image: result };
          setEditingEvent(updatedEvent);
          setNewEvent(updatedEvent);
        } else {
          setNewEvent({ ...newEvent, image: result });
        }
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleSaveEvent = async () => {
    if (!firestore) return;
    
    const isEditing = !!editingEvent;
    // Use `newEvent` as the source of truth for saving, as it's directly bound to form fields.
    const eventToSave = newEvent;
  
    if (!eventToSave.title || !eventToSave.description || !eventToSave.date || !eventToSave.time || !eventToSave.location) {
      toast({ title: "Missing Information", description: "Please fill out all event details.", variant: "destructive" });
      return;
    }
  
    // Construct the payload from `eventToSave`, ensuring we don't include the `id`.
    const payload: Omit<Event, 'id'> = {
      title: eventToSave.title,
      description: eventToSave.description,
      date: eventToSave.date,
      time: eventToSave.time,
      location: eventToSave.location,
      image: eventToSave.image,
      imageHint: eventToSave.imageHint,
    };
  
    try {
      if (isEditing && editingEvent) {
        // Update existing document using the original `editingEvent.id`.
        const eventRef = doc(firestore, 'events', editingEvent.id);
        await setDoc(eventRef, payload, { merge: true });
        toast({ title: "Event Updated", description: "The event has been successfully updated." });
      } else {
        // Create new document
        const docRef = await addDoc(collection(firestore, 'events'), payload);
        toast({ title: "Event Added", description: "The new event has been successfully created." });
        
        // Prepare for notification, including the new ID.
        const newEventForNotification: Event = { ...payload, id: docRef.id };
        setEventToSend(newEventForNotification);
        setIsNotifyEventDialogOpen(true);
      }
      closeEventDialog();
    } catch (error) {
      console.error("Failed to save event:", error);
      toast({ title: "Save Failed", description: "Could not save the event. Please try again.", variant: "destructive" });
    }
  };
  
  const handleDeleteEvent = (id: string) => {
    if (!firestore) return;
    deleteDoc(doc(firestore, 'events', id));
    toast({ title: "Event Deleted", description: "The event has been removed.", variant: "destructive" });
  };
  
  const handleSendEventNotification = async () => {
    if (!eventToSend || !liveUsers) return;
  
    const subscribers = liveUsers
        .filter(u => u.subscriptions.events && u.email)
        .map(u => u.email);
  
    if (subscribers.length > 0) {
        const result = await sendEventNotification(subscribers, eventToSend);
        if (result.success) {
            toast({
                title: "Event Published & Subscribers Notified",
                description: `"${eventToSend.title}" has been published and an email sent to ${subscribers.length} subscribers.`,
            });
        } else {
            toast({
                title: "Email Failed to Send",
                description: result.error || "An unknown error occurred.",
                variant: "destructive",
            });
        }
    } else {
        toast({
            title: "Event Published",
            description: `"${eventToSend.title}" has been published. There are no subscribers to notify.`,
        });
    }
  
    setIsNotifyEventDialogOpen(false);
    setEventToSend(null);
  };
  
  const openManagedUserDialog = (user?: User) => {
    if (user) {
        setEditingManagedUser(user);
        setManagedUserData({
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            address: user.address || '',
        });
    } else {
        setEditingManagedUser(null);
        setManagedUserData(initialManagedUserState);
    }
    setIsManagedUserDialogOpen(true);
};

const closeManagedUserDialog = () => {
    setIsManagedUserDialogOpen(false);
    setEditingManagedUser(null);
    setManagedUserData(initialManagedUserState);
};

const handleSaveManagedUser = async () => {
    if (!firestore) return;
    if (!managedUserData.name || !managedUserData.address) {
        toast({ title: "Missing Information", description: "Name and address are required.", variant: "destructive" });
        return;
    }

    setIsSavingManagedUser(true);
    const isEditing = !!editingManagedUser;
    
    try {
        if (isEditing && editingManagedUser) {
            const payload = {
                name: managedUserData.name,
                email: managedUserData.email || `managed-${editingManagedUser.id.substring(0,8)}@placeholder.user`,
                phone: managedUserData.phone || null,
                address: managedUserData.address,
            };
            const userDocRef = doc(firestore, 'users', editingManagedUser.id);
            await setDoc(userDocRef, payload, { merge: true });
            toast({
                title: "Resident Updated",
                description: `The resident has been successfully updated.`
            });
        } else {
            const docRef = doc(collection(firestore, 'users'));
            const payload: Omit<User, 'isPending'> & { createdAt: any, requestDate: any } = {
                id: docRef.id,
                name: managedUserData.name,
                address: managedUserData.address,
                avatar: `https://picsum.photos/seed/${managedUserData.name.replace(/\s/g, '')}/100/100`,
                role: 'user',
                approved: true,
                isManaged: true,
                providerId: 'managed',
                createdAt: serverTimestamp(),
                requestDate: serverTimestamp(),
                notifications: { emailNotifications: false, notificationFrequency: "never" },
                subscriptions: { newsletters: false, events: false, alerts: false },
                email: managedUserData.email || `managed-${docRef.id.substring(0, 8)}@placeholder.user`,
                phone: managedUserData.phone || undefined,
            };

            await setDoc(docRef, payload);
            toast({
                title: "Resident Added",
                description: `The resident has been successfully added to the directory.`
            });
        }
        closeManagedUserDialog();
    } catch (error: any) {
        console.error("Error saving managed user:", error);
        toast({ title: "Save Failed", description: error.message || "Could not save resident.", variant: "destructive" });
    } finally {
        setIsSavingManagedUser(false);
    }
};



  const currentRuleData = editingRule || newRule;
  const setCurrentRuleData = (editingRule ? setEditingRule : setNewRule) as React.Dispatch<React.SetStateAction<any>>;

  const currentNewsletterData = newNewsletter;
  const setCurrentNewsletterData = setNewNewsletter as React.Dispatch<React.SetStateAction<any>>;
  
  // `newEvent` is always the source of truth for the form fields.
  // When editing, `editingEvent` holds the original state, but `newEvent` is what the user modifies.
  const currentEventData = newEvent;
  const setCurrentEventData = setNewEvent;

  const isEditingBoardMember = !!editingBoardMember;
  const boardMemberData = isEditingBoardMember ? editingBoardMember : newBoardMember;
  const setBoardMemberData = isEditingBoardMember ? setEditingBoardMember : setNewBoardMember as any;
  const getUserAddress = (userId: string) => approvedUsersForDropdown.find(u => u.id === userId)?.address || 'Unknown Address';
  
  const handleRemoveEventImage = () => {
    // When editing, this needs to clear the image from both 'newEvent' (the form state)
    // and 'editingEvent' (the conceptual object being edited)
    if (editingEvent) {
      const updatedEvent = { ...editingEvent, image: null };
      setEditingEvent(updatedEvent);
      setNewEvent(updatedEvent);
    } else {
      setNewEvent({ ...newEvent, image: null });
    }
  };


  return (
    <div className="flex flex-col flex-1">
      <div className="flex items-center">
          <h1 className="text-lg font-semibold md:text-2xl font-headline">Admin Panel</h1>
      </div>
      <div className="flex-1 space-y-6">
          <Card>
          <CardHeader>
              <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-primary" />
              <div>
                  <CardTitle className="text-xl font-bold font-headline">Approve New Residents</CardTitle>
                  <CardDescription>
                  Review and approve new resident requests.
                  </CardDescription>
              </div>
              </div>
          </CardHeader>
          <CardContent>
              <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
                  <DialogContent>
                      <DialogHeader>
                          <DialogTitle>Resident Approved!</DialogTitle>
                          <DialogDescription>
                              An email can now be sent to {approvedUserInfo?.name} to welcome them to the Silver Lake Portal.
                          </DialogDescription>
                      </DialogHeader>
                      <div className="mt-4 p-4 bg-muted rounded-md space-y-2">
                          <p className="font-medium">{approvedUserInfo?.name}</p>
                          <div className="flex items-center gap-2">
                              <p className="text-muted-foreground">{approvedUserInfo?.email}</p>
                              <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-7 w-7"
                                  onClick={() => {
                                      navigator.clipboard.writeText(approvedUserInfo?.email || '');
                                      toast({ title: "Email Copied!" });
                                  }}
                              >
                                  <Copy className="h-4 w-4"/>
                              </Button>
                          </div>
                      </div>
                      <DialogFooter className="mt-4">
                          <Button variant="outline" onClick={() => { setIsApprovalDialogOpen(false); setApprovedUserInfo(null); }}>Skip for now</Button>
                          <Button onClick={handleSendWelcomeEmail}>Send Welcome Email</Button>
                      </DialogFooter>
                  </DialogContent>
              </Dialog>
              <Table>
              <TableHeader>
                  <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
              </TableHeader>
              <TableBody>
                  {pendingApprovalsLoading && (
                      <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center">
                              <p className="text-muted-foreground">Loading new requests...</p>
                          </TableCell>
                      </TableRow>
                  )}
                  {!pendingApprovalsLoading && pendingApprovals && pendingApprovals.length > 0 ? (
                  pendingApprovals.map((approval) => (
                      <TableRow key={approval.id}>
                      <TableCell className="font-medium">{approval.name}</TableCell>
                      <TableCell>{approval.email}</TableCell>
                      <TableCell>
                          <Badge variant="secondary">{approval.address}</Badge>
                      </TableCell>
                      <TableCell>{approval.requestDate ? approval.requestDate.toDate().toLocaleDateString() : 'N/A'}</TableCell>
                      <TableCell className="text-right space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleDeny(approval)}>
                          Deny
                          </Button>
                          <Button size="sm" onClick={() => handleApprove(approval)}>
                          Approve
                          </Button>
                      </TableCell>
                      </TableRow>
                  ))
                  ) : (
                    !pendingApprovalsLoading && (
                      <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center">
                          No pending requests.
                          </TableCell>
                      </TableRow>
                    )
                  )}
              </TableBody>
              </Table>
          </CardContent>
          </Card>

          <Card>
            <CardHeader>
                <div className="flex items-center gap-3">
                <Megaphone className="w-6 h-6 text-primary" />
                <div>
                    <CardTitle className="text-xl font-bold font-headline">Approve Neighborhood Alerts</CardTitle>
                    <CardDescription>
                    Review and publish alerts submitted by residents.
                    </CardDescription>
                </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Author</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {pendingAlertsLoading && (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                <p className="text-muted-foreground">Loading pending alerts...</p>
                            </TableCell>
                        </TableRow>
                    )}
                    {!pendingAlertsLoading && pendingAlerts && pendingAlerts.length > 0 ? (
                    pendingAlerts.map((alert) => (
                        <TableRow key={alert.id}>
                        <TableCell className="font-medium">{alert.title}</TableCell>
                        <TableCell>
                            <Badge variant="secondary">{alert.category}</Badge>
                        </TableCell>
                        <TableCell>{alert.author}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{alert.description}</TableCell>
                        <TableCell className="text-right space-x-2">
                            <Button variant="outline" size="sm" onClick={() => handleDenyAlert(alert.id)}>
                            Deny
                            </Button>
                            <Button size="sm" onClick={() => handleApproveAlert(alert.id)}>
                            Approve
                            </Button>
                        </TableCell>
                        </TableRow>
                    ))
                    ) : (
                    !pendingAlertsLoading && (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                            No pending alerts.
                            </TableCell>
                        </TableRow>
                    )
                    )}
                </TableBody>
                </Table>
            </CardContent>
          </Card>
          
          <Card>
              <CardHeader>
                  <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                          <Newspaper className="w-6 h-6 text-primary" />
                          <div>
                              <CardTitle className="text-xl font-bold font-headline">Manage Newsletters</CardTitle>
                              <CardDescription>
                              Create, edit, and publish neighborhood newsletters.
                              </CardDescription>
                          </div>
                      </div>
                      <Button onClick={() => openNewsletterDialog()}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add Newsletter
                      </Button>
                  </div>
              </CardHeader>
              <CardContent>
                   <Dialog open={isNewsletterDialogOpen} onOpenChange={closeNewsletterDialog}>
                      <DialogContent className="sm:max-w-xl">
                          <DialogHeader>
                          <DialogTitle>{editingNewsletter ? 'Edit' : 'Add New'} Newsletter</DialogTitle>
                          <DialogDescription>
                              Provide a name (e.g., "August 2024") and upload the PDF file.
                          </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4 py-4">
                              <div className="space-y-2">
                                  <Label htmlFor="newsletter-name">Name (Month/Year)</Label>
                                  <Input id="newsletter-name" value={currentNewsletterData.name} onChange={(e) => setCurrentNewsletterData({ ...currentNewsletterData, name: e.target.value })} placeholder="e.g., August 2024" />
                              </div>
                               <div className="space-y-2">
                                  <Label>PDF File</Label>
                                  {currentNewsletterData.pdfUrl && !newNewsletterPdf && editingNewsletter ? (
                                      <div className="flex items-center justify-between rounded-md border p-3">
                                          <div className="flex items-center gap-2">
                                            <Button variant="link" className="p-0 h-auto" onClick={() => handleViewPdf(editingNewsletter.pdfUrl)}>
                                                <ExternalLink className="mr-2 h-4 w-4" />
                                                View Current PDF
                                            </Button>
                                            <Button variant="link" className="p-0 h-auto" onClick={() => handleDownloadPdf(editingNewsletter.pdfUrl, editingNewsletter.name)}>
                                                <Download className="mr-2 h-4 w-4" />
                                                Download
                                            </Button>
                                          </div>
                                          <Button variant="outline" size="sm" onClick={() => newsletterPdfInputRef.current?.click()}>Replace</Button>
                                      </div>
                                  ) : (
                                    <>
                                      <Button variant="outline" className="w-full" onClick={() => newsletterPdfInputRef.current?.click()}>
                                          <Upload className="mr-2 h-4 w-4"/>
                                          {newNewsletterPdf ? `Selected: ${newNewsletterPdf.name}` : 'Upload PDF'}
                                      </Button>
                                       {newNewsletterPdf && <p className="text-xs text-muted-foreground">New file will be uploaded on save.</p>}
                                    </>
                                  )}
                                  <Input type="file" ref={newsletterPdfInputRef} onChange={handleNewsletterPdfChange} className="hidden" accept="application/pdf" />
                              </div>
                          </div>
                          <DialogFooter>
                          <Button type="button" variant="outline" onClick={closeNewsletterDialog}>Cancel</Button>
                          <Button type="submit" onClick={handleSaveNewsletter} disabled={isSubmittingNewsletter}>
                            {isSubmittingNewsletter ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                            {isSubmittingNewsletter ? 'Saving...' : editingNewsletter ? 'Save Changes' : 'Add Newsletter'}
                          </Button>
                          </DialogFooter>
                      </DialogContent>
                  </Dialog>

                  <Dialog open={isNotifyNewsletterDialogOpen} onOpenChange={setIsNotifyNewsletterDialogOpen}>
                      <DialogContent>
                          <DialogHeader>
                              <DialogTitle>Newsletter Added!</DialogTitle>
                              <DialogDescription>
                                  Would you like to send an email notification to all subscribed residents about this new newsletter?
                              </DialogDescription>
                          </DialogHeader>
                          <DialogFooter>
                              <Button variant="outline" onClick={() => {
                                  toast({ title: "Newsletter Published", description: "The new newsletter has been saved." });
                                  setIsNotifyNewsletterDialogOpen(false);
                                  setNewsletterToSend(null);
                              }}>
                                  No, just publish
                              </Button>
                              <Button onClick={handleSendNewsletterNotification}>Yes, notify subscribers</Button>
                          </DialogFooter>
                      </DialogContent>
                  </Dialog>

                  <Table>
                      <TableHeader>
                          <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>Published Date</TableHead>
                              <TableHead>File</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {newslettersLoading ? (
                            <TableRow><TableCell colSpan={4} className="h-24 text-center">Loading newsletters...</TableCell></TableRow>
                          ) : liveNewsletters && liveNewsletters.length > 0 ? (
                              liveNewsletters.map((newsletter) => (
                                  <TableRow key={newsletter.id}>
                                      <TableCell className="font-medium">{newsletter.name}</TableCell>
                                      <TableCell>{format(new Date(`${newsletter.publishedDate}T00:00:00`), "PP")}</TableCell>
                                      <TableCell>
                                        <Button variant="link" className="p-0 h-auto" onClick={() => router.push(`/newsletters/${newsletter.id}`)}>
                                            View Details
                                        </Button>
                                      </TableCell>
                                      <TableCell className="text-right space-x-2">
                                          <Button variant="outline" size="icon" onClick={() => openNewsletterDialog(newsletter)}>
                                              <Pencil className="h-4 w-4" />
                                              <span className="sr-only">Edit</span>
                                          </Button>
                                          <AlertDialog>
                                              <AlertDialogTrigger asChild>
                                                  <Button variant="destructive" size="icon">
                                                      <Trash2 className="h-4 w-4" />
                                                       <span className="sr-only">Delete</span>
                                                  </Button>
                                              </AlertDialogTrigger>
                                              <AlertDialogContent>
                                                  <AlertDialogHeader>
                                                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                  <AlertDialogDescription>
                                                      This action cannot be undone. This will permanently delete this newsletter.
                                                  </AlertDialogDescription>
                                                  </AlertDialogHeader>
                                                  <AlertDialogFooter>
                                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                  <AlertDialogAction onClick={() => handleDeleteNewsletter(newsletter)}>
                                                      Continue
                                                  </AlertDialogAction>
                                                  </AlertDialogFooter>
                                              </AlertDialogContent>
                                          </AlertDialog>
                                      </TableCell>
                                  </TableRow>
                              ))
                          ) : (
                              <TableRow>
                                  <TableCell colSpan={4} className="h-24 text-center">
                                      No newsletters have been added yet.
                                  </TableCell>
                              </TableRow>
                          )}
                      </TableBody>
                  </Table>
              </CardContent>
          </Card>

          <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <CalendarDays className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Manage Events</CardTitle>
                            <CardDescription>
                            Create, edit, and publish neighborhood events.
                            </CardDescription>
                        </div>
                    </div>
                    <Button onClick={() => openEventDialog()}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Event
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Dialog open={isEventDialogOpen} onOpenChange={closeEventDialog}>
                    <DialogContent className="sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{editingEvent ? 'Edit' : 'Add New'} Event</DialogTitle>
                            <DialogDescription>
                                Fill out the details for the neighborhood event.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-6">
                            <div className="space-y-2">
                                <Label htmlFor="event-title">Title</Label>
                                <Input id="event-title" value={currentEventData.title} onChange={(e) => setCurrentEventData({ ...currentEventData, title: e.target.value })} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="event-description">Description</Label>
                                <Textarea id="event-description" value={currentEventData.description} onChange={(e) => setCurrentEventData({ ...currentEventData, description: e.target.value })} rows={3} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="event-date">Date</Label>
                                    <Input id="event-date" type="date" value={currentEventData.date} onChange={(e) => setCurrentEventData({ ...currentEventData, date: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="event-time">Time</Label>
                                    <Input id="event-time" value={currentEventData.time} onChange={(e) => setCurrentEventData({ ...currentEventData, time: e.target.value })} placeholder="e.g., 2:00 PM - 7:00 PM" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="event-location">Location</Label>
                                <Input id="event-location" value={currentEventData.location} onChange={(e) => setCurrentEventData({ ...currentEventData, location: e.target.value })} placeholder="e.g., Community Green" />
                            </div>
                            <div className="space-y-2">
                                <Label>Image (Optional)</Label>
                                {currentEventData.image ? (
                                    <div className="relative w-full h-64 rounded-md bg-muted">
                                        <Image
                                            src={currentEventData.image}
                                            alt="Event preview"
                                            fill
                                            sizes="40rem"
                                            className="rounded-md object-contain"
                                        />
                                        <Button variant="destructive" size="sm" className="absolute top-2 right-2 z-10" onClick={handleRemoveEventImage}>Remove</Button>
                                    </div>
                                ) : (
                                    <Button variant="outline" className="w-full" onClick={() => eventImageInputRef.current?.click()}>
                                        <ImageIcon className="mr-2 h-4 w-4"/>
                                        Upload Image
                                    </Button>
                                )}
                                <Input type="file" ref={eventImageInputRef} onChange={handleEventImageChange} className="hidden" accept="image/*" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={closeEventDialog}>Cancel</Button>
                            <Button type="submit" onClick={handleSaveEvent}>{editingEvent ? 'Save Changes' : 'Add Event'}</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                <Dialog open={isNotifyEventDialogOpen} onOpenChange={setIsNotifyEventDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Event Added!</DialogTitle>
                            <DialogDescription>
                                Would you like to send an email notification to all subscribed residents about this new event?
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => {
                                toast({ title: "Event Published", description: "The new event has been saved." });
                                setIsNotifyEventDialogOpen(false);
                                setEventToSend(null);
                            }}>
                                No, just publish
                            </Button>
                            <Button onClick={handleSendEventNotification}>Yes, notify subscribers</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {eventsLoading ? (
                            <TableRow><TableCell colSpan={4} className="h-24 text-center">Loading events...</TableCell></TableRow>
                        ) : liveEvents && liveEvents.length > 0 ? (
                            liveEvents.map((event) => (
                                <TableRow key={event.id}>
                                    <TableCell className="font-medium">{event.title}</TableCell>
                                    <TableCell>{format(new Date(event.date.replace(/-/g, '/')), "PP")}</TableCell>
                                    <TableCell>{event.location}</TableCell>
                                    <TableCell className="text-right space-x-2">
                                        <Button variant="outline" size="icon" onClick={() => openEventDialog(event)}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete this event.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteEvent(event.id)}>Continue</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">No events have been added yet.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
          </Card>

          <Card>
              <CardHeader>
                  <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                          <FileText className="w-6 h-6 text-primary" />
                          <div>
                              <CardTitle className="text-xl font-bold font-headline">Manage Rules & Tips</CardTitle>
                              <CardDescription>
                              Add, edit, or remove rules and tips for the community.
                              </CardDescription>
                          </div>
                      </div>
                      <Button onClick={openNewDialog}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add Rule/Tip
                      </Button>
                  </div>
              </CardHeader>
              <CardContent>
                   <Dialog open={isRuleDialogOpen} onOpenChange={setIsRuleDialogOpen}>
                      <DialogContent className="sm:max-w-2xl grid-rows-[auto_1fr_auto]">
                          <DialogHeader>
                          <DialogTitle>{editingRule ? 'Edit' : 'Add New'} Rule or Tip</DialogTitle>
                          <DialogDescription>
                              Fill out the details below to {editingRule ? 'update this entry' : 'add a new entry'}.
                          </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4 py-4 overflow-y-auto px-6 max-h-[60vh]">
                              <div className="space-y-2">
                                  <Label htmlFor="rule-title">Title</Label>
                                  <Input id="rule-title" value={currentRuleData.title} onChange={(e) => setCurrentRuleData({ ...currentRuleData, title: e.target.value })} />
                              </div>
                              <div className="space-y-2">
                                <Label>Description</Label>
                                <SunEditor
                                    setOptions={{
                                        buttonList: [
                                            ['undo', 'redo'],
                                            ['bold', 'italic', 'underline', 'strike'],
                                            ['list', 'horizontalRule'],
                                            ['link'],
                                            ['removeFormat']
                                        ],
                                        defaultTag: "div",
                                        height: 'auto',
                                        minHeight: '150px',
                                    }}
                                    setContents={currentRuleData.description || ''}
                                    onChange={(value) => setCurrentRuleData({ ...currentRuleData, description: value === '<p><br></p>' ? '' : value })}
                                />
                              </div>
                              <div className="space-y-2">
                                  <Label>Image (Optional)</Label>
                                  {currentRuleData.image ? (
                                      <div className="relative aspect-video w-full">
                                          <Image src={currentRuleData.image} alt="Rule preview" fill className="rounded-md object-cover"/>
                                          <Button variant="destructive" size="sm" className="absolute top-2 right-2" onClick={() => setCurrentRuleData({...currentRuleData, image: null})}>Remove</Button>
                                      </div>
                                  ) : (
                                      <Button variant="outline" className="w-full" onClick={() => ruleImageInputRef.current?.click()}>
                                          <ImageIcon className="mr-2 h-4 w-4"/>
                                          Upload Image
                                      </Button>
                                  )}
                                  <Input type="file" ref={ruleImageInputRef} onChange={handleRuleImageChange} className="hidden" accept="image/*" />
                              </div>
                          </div>
                          <DialogFooter>
                          <Button type="button" variant="outline" onClick={closeRuleDialog}>Cancel</Button>
                          <Button type="submit" onClick={handleSaveRule}>{editingRule ? 'Save Changes' : 'Add Rule'}</Button>
                          </DialogFooter>
                      </DialogContent>
                  </Dialog>
                  <Table>
                      <TableHeader>
                          <TableRow>
                              <TableHead>Title</TableHead>
                              <TableHead>Has Image</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {rulesLoading ? (
                             <TableRow><TableCell colSpan={3} className="h-24 text-center">Loading rules...</TableCell></TableRow>
                          ) : rulesAndTips && rulesAndTips.length > 0 ? (
                              rulesAndTips.map((rule) => (
                                  <TableRow key={rule.id}>
                                      <TableCell className="font-medium">{rule.title}</TableCell>
                                      <TableCell>{rule.image ? "Yes" : "No"}</TableCell>
                                      <TableCell className="text-right space-x-2">
                                          <Button variant="outline" size="icon" onClick={() => openEditDialog(rule)}>
                                              <Pencil className="h-4 w-4" />
                                              <span className="sr-only">Edit</span>
                                          </Button>
                                          <AlertDialog>
                                              <AlertDialogTrigger asChild>
                                                  <Button variant="destructive" size="icon">
                                                      <Trash2 className="h-4 w-4" />
                                                       <span className="sr-only">Delete</span>
                                                  </Button>
                                              </AlertDialogTrigger>
                                              <AlertDialogContent>
                                                  <AlertDialogHeader>
                                                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                  <AlertDialogDescription>
                                                      This action cannot be undone. This will permanently delete this rule.
                                                  </AlertDialogDescription>
                                                  </AlertDialogHeader>
                                                  <AlertDialogFooter>
                                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                  <AlertDialogAction onClick={() => handleDeleteRule(rule.id)}>
                                                      Continue
                                                  </AlertDialogAction>
                                                  </AlertDialogFooter>
                                              </AlertDialogContent>
                                          </AlertDialog>
                                      </TableCell>
                                  </TableRow>
                              ))
                          ) : (
                              <TableRow>
                                  <TableCell colSpan={3} className="h-24 text-center">
                                      No rules or tips have been added yet.
                                  </TableCell>
                              </TableRow>
                          )}
                      </TableBody>
                  </Table>
              </CardContent>
          </Card>

          <Card>
              <CardHeader>
                  <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                          <Users className="w-6 h-6 text-primary" />
                          <div>
                              <CardTitle className="text-xl font-bold font-headline">Manage Board of Directors</CardTitle>
                              <CardDescription>Add, edit, or remove board members.</CardDescription>
                          </div>
                      </div>
                      <Button onClick={() => openBoardMemberDialog()}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add Member
                      </Button>
                  </div>
              </CardHeader>
              <CardContent>
                  <Dialog open={isBoardMemberDialogOpen} onOpenChange={setIsBoardMemberDialogOpen}>
                      <DialogContent>
                          <DialogHeader>
                              <DialogTitle>{isEditingBoardMember ? 'Edit' : 'Add'} Board Member</DialogTitle>
                              <DialogDescription>
                                  Select a resident and assign their role on the board.
                              </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4 py-4">
                              <div className="space-y-2">
                                  <Label>Resident</Label>
                                  <Popover open={openResidentSelect} onOpenChange={setOpenResidentSelect}>
                                      <PopoverTrigger asChild>
                                          <Button variant="outline" role="combobox" className="w-full justify-between" disabled={isEditingBoardMember}>
                                              {boardMemberData.userId ? getUserAddress(boardMemberData.userId) : "Select a resident..."}
                                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                          </Button>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-[--radix-popover-trigger-width)] p-0">
                                          <Command>
                                              <CommandInput placeholder="Search residents..." />
                                              <CommandList>
                                              <CommandEmpty>No residents found.</CommandEmpty>
                                              <CommandGroup>
                                                  {approvedUsersForDropdown.map((user) => (
                                                      <CommandItem
                                                          key={user.id}
                                                          value={user.id}
                                                          onSelect={(currentValue) => {
                                                              setBoardMemberData({ ...boardMemberData, userId: currentValue });
                                                              setOpenResidentSelect(false);
                                                          }}
                                                      >
                                                          <Check className={cn("mr-2 h-4 w-4", boardMemberData.userId === user.id ? "opacity-100" : "opacity-0")} />
                                                          {user.address} ({user.name})
                                                      </CommandItem>
                                                  ))}
                                              </CommandGroup>
                                              </CommandList>
                                          </Command>
                                      </PopoverContent>
                                  </Popover>
                              </div>
                              <div className="space-y-2">
                                  <Label htmlFor="district">District</Label>
                                  <Input id="district" value={boardMemberData.district} onChange={(e) => setBoardMemberData({ ...boardMemberData, district: e.target.value })} />
                              </div>
                              <div className="space-y-2">
                                  <Label htmlFor="responsibilities">Responsibilities (comma-separated)</Label>
                                  <Input id="responsibilities" value={responsibilitiesInput} onChange={(e) => setResponsibilitiesInput(e.target.value)} />
                              </div>
                          </div>
                          <DialogFooter>
                              <Button variant="outline" onClick={closeBoardMemberDialog}>Cancel</Button>
                              <Button onClick={handleSaveBoardMember}>{isEditingBoardMember ? 'Save Changes' : 'Add Member'}</Button>
                          </DialogFooter>
                      </DialogContent>
                  </Dialog>

                  <Table>
                      <TableHeader>
                          <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>District</TableHead>
                              <TableHead>Responsibilities</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {(boardMembersLoading || usersLoading) && (
                            <TableRow><TableCell colSpan={4} className="h-24 text-center">Loading board members...</TableCell></TableRow>
                          )}
                          {!(boardMembersLoading || usersLoading) && boardMembersForDisplay.length > 0 ? (
                              boardMembersForDisplay.map((member) => (
                                  <TableRow key={member.userId}>
                                      <TableCell className="font-medium">{member.primaryMember} ({member.address})</TableCell>
                                      <TableCell>{member.district}</TableCell>
                                      <TableCell>
                                          <div className="flex flex-wrap gap-1">
                                              {member.responsibilities.map(r => <Badge key={r} variant="secondary">{r}</Badge>)}
                                          </div>
                                      </TableCell>
                                      <TableCell className="text-right space-x-2">
                                          <Button variant="outline" size="icon" onClick={() => openBoardMemberDialog(member)}>
                                              <Pencil className="h-4 w-4" />
                                          </Button>
                                          <AlertDialog>
                                              <AlertDialogTrigger asChild>
                                                  <Button variant="destructive" size="icon">
                                                      <Trash2 className="h-4 w-4" />
                                                  </Button>
                                              </AlertDialogTrigger>
                                              <AlertDialogContent>
                                                  <AlertDialogHeader>
                                                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                      <AlertDialogDescription>This will remove this member from the board of directors. It will not remove the resident from the directory.</AlertDialogDescription>
                                                  </AlertDialogHeader>
                                                  <AlertDialogFooter>
                                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                      <AlertDialogAction onClick={() => handleDeleteBoardMember(member.userId)}>Continue</AlertDialogAction>
                                                  </AlertDialogFooter>
                                              </AlertDialogContent>
                                          </AlertDialog>
                                      </TableCell>
                                  </TableRow>
                              ))
                          ) : (
                             !(boardMembersLoading || usersLoading) && (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">No board members assigned.</TableCell>
                                </TableRow>
                              )
                          )}
                      </TableBody>
                  </Table>
              </CardContent>
          </Card>

          <Card>
              <CardHeader>
                  <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                          <Home className="w-6 h-6 text-primary" />
                          <div>
                              <CardTitle className="text-xl font-bold font-headline">Manage Valid Addresses</CardTitle>
                              <CardDescription>
                              Add or remove addresses available for user registration.
                              </CardDescription>
                          </div>
                      </div>
                  </div>
              </CardHeader>
              <CardContent>
                    <Dialog open={isManagedUserDialogOpen} onOpenChange={closeManagedUserDialog}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editingManagedUser ? 'Edit' : 'Add'} Offline Resident</DialogTitle>
                                <DialogDescription>
                                    Create or update a directory entry for a resident who does not have a login. Name and address are required.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="managed-name">Full Name</Label>
                                    <Input id="managed-name" value={managedUserData.name} onChange={(e) => setManagedUserData({...managedUserData, name: e.target.value})} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="managed-email">Email (Optional)</Label>
                                    <Input id="managed-email" type="email" value={managedUserData.email} onChange={(e) => setManagedUserData({...managedUserData, email: e.target.value})} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="managed-phone">Phone (Optional)</Label>
                                    <Input id="managed-phone" type="tel" value={managedUserData.phone} onChange={(e) => setManagedUserData({...managedUserData, phone: e.target.value})} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Address</Label>
                                    <Popover open={openAddressSelectForManagedUser} onOpenChange={setOpenAddressSelectForManagedUser}>
                                        <PopoverTrigger asChild>
                                        <Button variant="outline" role="combobox" className="w-full justify-between">
                                            {managedUserData.address ? managedUserData.address : "Select address..."}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[--radix-popover-trigger-width)] p-0">
                                        <Command>
                                            <CommandInput placeholder="Search address..." />
                                            <CommandList>
                                            <CommandEmpty>No available addresses found.</CommandEmpty>
                                            <CommandGroup>
                                                {addresses.map((address) => (
                                                <CommandItem key={address} value={address} onSelect={(currentValue) => { setManagedUserData({...managedUserData, address: currentValue }); setOpenAddressSelectForManagedUser(false); }}>
                                                    <Check className={cn("mr-2 h-4 w-4", managedUserData.address === address ? "opacity-100" : "opacity-0")}/>
                                                    {address}
                                                </CommandItem>
                                                ))}
                                            </CommandGroup>
                                            </CommandList>
                                        </Command>
                                        </PopoverContent>
                                    </Popover>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={closeManagedUserDialog}>Cancel</Button>
                                <Button onClick={handleSaveManagedUser} disabled={isSavingManagedUser}>
                                    {isSavingManagedUser ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    {isSavingManagedUser ? 'Saving...' : editingManagedUser ? 'Save Changes' : 'Add Resident'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                  <div className="flex gap-2 mb-4">
                      <Input 
                          placeholder="Enter new address" 
                          value={newAddress} 
                          onChange={(e) => setNewAddress(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddAddress()}
                      />
                      <Button onClick={handleAddAddress}>
                          <PlusCircle className="mr-2 h-4 w-4" /> Add
                      </Button>
                      <Button variant="outline" onClick={() => addressCsvInputRef.current?.click()}>
                         <Upload className="mr-2 h-4 w-4" /> Upload CSV
                      </Button>
                      <Button onClick={() => openManagedUserDialog()}>
                            <PlusCircle className="mr-2 h-4 w-4"/>
                            Add Offline Resident
                      </Button>
                      <Input 
                        type="file" 
                        ref={addressCsvInputRef}
                        onChange={handleCsvUpload}
                        className="hidden"
                        accept=".csv"
                      />
                  </div>
                  <ScrollArea className="h-64 rounded-md border">
                      <Table>
                          <TableBody>
                              {addressesLoading ? (
                                <TableRow>
                                    <TableCell className="h-24 text-center">
                                        Loading addresses...
                                    </TableCell>
                                </TableRow>
                              ) : addresses.length > 0 ? (
                                  addresses.map((address) => (
                                      <TableRow key={address}>
                                          <TableCell className="font-medium">{address}</TableCell>
                                          <TableCell className="text-right">
                                              <Button variant="ghost" size="icon" onClick={() => handleDeleteAddress(address)}>
                                                  <Trash2 className="h-4 w-4 text-destructive"/>
                                                  <span className="sr-only">Delete address</span>
                                              </Button>
                                          </TableCell>
                                      </TableRow>
                                  ))
                              ) : (
                                  <TableRow>
                                      <TableCell className="h-24 text-center">
                                          No addresses configured.
                                      </TableCell>
                                  </TableRow>
                              )}
                          </TableBody>
                      </Table>
                  </ScrollArea>
              </CardContent>
          </Card>
      </div>
    </div>
  );
}
