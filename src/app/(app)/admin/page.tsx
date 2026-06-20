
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
import { 
  Shield, 
  Megaphone, 
  FileText, 
  PlusCircle, 
  Image as ImageIcon, 
  Trash2, 
  Pencil, 
  Home, 
  Upload, 
  Users, 
  Check, 
  ChevronsUpDown, 
  Newspaper, 
  CalendarDays, 
  Loader2, 
  ExternalLink, 
  Download, 
  ArrowUp, 
  ArrowDown, 
  Send, 
  HardDrive, 
  AlertTriangle, 
  Bell, 
  BellOff, 
  Layers, 
  Eye,
  Presentation,
  Clock,
  MapPin,
  X
} from "lucide-react";
import type { Newsletter, Event, ClientError } from "@/context/residents-context";
import { useState, useRef, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { RuleAndTip, BoardMember, Alert as PendingAlertType, ManualMember } from "@/context/residents-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection, query, where, doc, orderBy, writeBatch, setDoc, deleteDoc, serverTimestamp, addDoc, limit } from "firebase/firestore";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { getFunctions, httpsCallable } from "firebase/functions";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import type { User } from "@/context/user-context";
import dynamic from 'next/dynamic';
import { useUser } from "@/context/user-context";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const SunEditor = dynamic(() => import("suneditor-react"), {
  ssr: false,
});

export default function AdminPage() {
  const { toast } = useToast();
  const { firestore, firebaseApp } = useFirebase();
  const storage = useMemo(() => firebaseApp ? getStorage(firebaseApp) : null, [firebaseApp]);
  const functions = useMemo(() => firebaseApp ? getFunctions(firebaseApp) : null, [firebaseApp]);
  const { user } = useUser();
  const router = useRouter();
  
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleAndTip | null>(null);

  const initialNewRuleState: Omit<RuleAndTip, 'id' | 'order'> = {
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
  const [eventImageFile, setEventImageFile] = useState<File | null>(null);
  const [isSubmittingEvent, setIsSubmittingEvent] = useState(false);
  
  // Unified state for broadcasting notifications
  const [itemToNotify, setItemToNotify] = useState<{ type: 'newsletter' | 'event' | 'alert', data: any } | null>(null);

  // Preview state
  const [previewingAlert, setPreviewingAlert] = useState<PendingAlertType | null>(null);

  // Diagnostics state
  const [log, setLog] = useState<string[]>([]);
  const [isTestingPush, setIsTestingPush] = useState(false);
  const [isClientPushSupported, setIsClientPushSupported] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission | null>(null);
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  // Firestore Queries
  const clientErrorsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, "client_errors"), orderBy("timestamp", "desc"), limit(20)) : null, [firestore]);
  const { data: clientErrors, isLoading: clientErrorsLoading } = useCollection<ClientError>(clientErrorsQuery);

  const pendingAlertsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, "alerts"), where("approved", "==", false), orderBy("timestamp", "desc")) : null, [firestore]);
  const { data: pendingAlerts, isLoading: pendingAlertsLoading } = useCollection<PendingAlertType>(pendingAlertsQuery);
  
  const pendingApprovalsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, "users"), where("approved", "==", false)) : null, [firestore]);
  const { data: pendingApprovals, isLoading: pendingApprovalsLoading } = useCollection<User>(pendingApprovalsQuery);

  const liveUsersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const { data: liveUsers, isLoading: usersLoading } = useCollection<User>(liveUsersQuery);

  const manualMembersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'manualMembers') : null, [firestore]);
  const { data: manualMembers, isLoading: manualMembersLoading } = useCollection<ManualMember>(manualMembersQuery);
  
  const liveBoardMembersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'boardMembers') : null, [firestore]);
  const { data: liveBoardMembers, isLoading: boardMembersLoading } = useCollection<BoardMember>(liveBoardMembersQuery);

  const rulesQuery = useMemoFirebase(() => firestore ? collection(firestore, "rules") : null, [firestore]);
  const { data: rawRulesAndTips, isLoading: rulesLoading } = useCollection<RuleAndTip>(rulesQuery);
  
  const rulesAndTips = useMemo(() => {
    if (!rawRulesAndTips) return null;
    return [...rawRulesAndTips].sort((a, b) => {
        const orderA = a.order ?? Infinity;
        const orderB = b.order ?? Infinity;
        return orderA - orderB;
    });
  }, [rawRulesAndTips]);

  const liveNewslettersQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'newsletters'), orderBy("publishedDate", "desc")) : null, [firestore]);
  const { data: liveNewsletters, isLoading: newslettersLoading } = useCollection<Newsletter>(liveNewslettersQuery);

  const liveEventsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'events'), orderBy("date", "desc")) : null, [firestore]);
  const { data: liveEvents, isLoading: eventsLoading } = useCollection<Event>(liveEventsQuery);
  
  const addressesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'addresses') : null, [firestore]);
  const { data: addressDocs, isLoading: addressesLoading } = useCollection(addressesQuery);
  const addresses = useMemo(() => addressDocs?.map(doc => doc.id).sort() || [], [addressDocs]);

  const allResidentsForDropdown = useMemo(() => {
    const approvedLoginUsers = (liveUsers || []).filter(user => user.approved);
    const manual = manualMembers || [];
    const combined = [...approvedLoginUsers, ...manual].sort((a, b) => a.name.localeCompare(b.name));
    return combined;
  }, [liveUsers, manualMembers]);

  const boardMembersForDisplay = useMemo(() => {
    if (!liveBoardMembers || !liveUsers || !manualMembers) return [];
    const usersMap = new Map(liveUsers.map(u => [u.id, u]));
    const manualMembersMap = new Map(manualMembers.map(m => [m.id, m]));

    return liveBoardMembers.map(member => {
        const user = usersMap.get(member.userId) || manualMembersMap.get(member.userId);
        return {
            ...member,
            primaryMember: user?.name || member.primaryMember,
            address: user?.address || "Unknown Address",
        };
    });
  }, [liveBoardMembers, liveUsers, manualMembers]);

  useEffect(() => {
    isSupported().then(supported => {
        setIsClientPushSupported(supported);
        if (supported && 'permissions' in navigator) {
            navigator.permissions.query({name: 'notifications'}).then(status => {
                setPermissionStatus(status.state);
                status.onchange = () => {
                    setPermissionStatus(status.state);
                };
            });
        }
    });
  }, []);

  const addDiagnosticLog = (message: string) => {
    console.log(message);
    setLog(prev => [...prev, message]);
  };

  const handleSendTestPush = async () => {
    setIsTestingPush(true);
    setLog([]);
    addDiagnosticLog("Starting push notification test...");

    if (!isClientPushSupported) {
        addDiagnosticLog("Error: Push notifications are not supported in this browser.");
        setIsTestingPush(false);
        return;
    }
    
    if (permissionStatus === 'denied') {
        addDiagnosticLog("Error: Notification permission is blocked.");
        setIsTestingPush(false);
        return;
    }

    if (!firebaseApp || !functions) {
      addDiagnosticLog("Error: Firebase not initialized.");
      setIsTestingPush(false);
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_KEY;
    if (!vapidKey) {
        addDiagnosticLog("Error: VAPID key missing from configuration.");
        setIsTestingPush(false);
        return;
    }

    try {
      addDiagnosticLog("Getting messaging service...");
      const messaging = getMessaging(firebaseApp);
      
      addDiagnosticLog("Requesting FCM token...");
      const currentToken = await getToken(messaging, { vapidKey });

      if (currentToken) {
        addDiagnosticLog(`Token obtained: ${currentToken.substring(0, 15)}...`);
        addDiagnosticLog("Calling backend function...");
        
        const sendTestPush = httpsCallable(functions, 'sendTestPush');
        await sendTestPush({ token: currentToken });
        
        addDiagnosticLog("Success! Request accepted by server.");
        toast({ title: "Test Push Sent", description: "Check your device for a notification." });
      } else {
        addDiagnosticLog("Error: No registration token available.");
      }
    } catch (err: any) {
      addDiagnosticLog(`Error: ${err.message}`);
      toast({ title: "Test Failed", description: err.message, variant: "destructive" });
    } finally {
      setIsTestingPush(false);
    }
  };

  const handleSendEmail = async ({ to, subject, html, fromName }: { to: string[], subject: string, html: string, fromName?: string }): Promise<boolean> => {
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, html, fromName }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || `Server error: ${response.statusText}`);
      }
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      toast({
        title: "Email Failed",
        description: error instanceof Error ? error.message : "Could not send notification emails.",
        variant: "destructive"
      });
      return false;
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmail || !/\S+@\S+\.\S+/.test(testEmail)) {
        toast({ title: "Invalid Email", description: "Please enter a valid email address.", variant: "destructive" });
        return;
    }

    setIsSendingTestEmail(true);
    const success = await handleSendEmail({
        to: [testEmail],
        subject: "Test Email from Silver Lake Portal",
        html: `<h1>Diagnostic Test Successful</h1><p>This email confirms that your Resend configuration is working correctly.</p><p>Sent from the Troubleshooting section of the Admin Panel.</p>`,
        fromName: "Portal Diagnostics"
    });

    if (success) {
        toast({ title: "Test Email Sent", description: `A test email has been sent to ${testEmail}.` });
    }
    setIsSendingTestEmail(false);
  };

  const handleBatchTestEmail = async () => {
    if (!testEmail || !testEmail.includes('@')) {
        toast({ title: "Invalid Email", description: "Please enter a valid email address to use as a template.", variant: "destructive" });
        return;
    }

    setIsSendingTestEmail(true);
    setLog([]);
    const [userPart, domainPart] = testEmail.split('@');
    
    // Generate 100 variations using plus-addressing
    const dummyRecipients = Array.from({ length: 100 }, (_, i) => `${userPart}+test${i + 1}@${domainPart}`);

    addDiagnosticLog(`Starting batch test with 100 generated recipients...`);
    addDiagnosticLog(`This will verify chunking into groups of 49.`);

    const success = await handleSendEmail({
        to: dummyRecipients,
        subject: "Batch Sending Diagnostic Test (100 Recipients)",
        html: `<h1>Batch Test Successful</h1><p>This email was part of a large batch test to verify recipient chunking logic.</p><p>If you see multiple batches in your Resend Dashboard, the system is working correctly.</p>`,
        fromName: "Batch Diagnostics"
    });

    if (success) {
        toast({ title: "Batch Test Triggered", description: `100 test emails sent in 3 chunks. Verify in your Resend Dashboard.` });
        addDiagnosticLog("Success! Batch test request accepted by API.");
    }
    setIsSendingTestEmail(false);
  };
  
  const handleApprove = async (approval: User) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', approval.id);
    await setDoc(userRef, { approved: true }, { merge: true });

    toast({ title: "User Approved", description: `${approval.name} can now access the portal.` });
    
    await handleSendEmail({
        to: [approval.email],
        subject: "Your Silver Lake Portal Account is Approved!",
        html: `
            <h1>Welcome to the Silver Lake Portal!</h1>
            <p>Hi ${approval.name},</p>
            <p>Your account has been approved by an administrator. You can now log in and access all the features of the neighborhood portal.</p>
            <a href="{{APP_BASE_URL}}">Click here to log in</a>
        `,
        fromName: 'Silver Lake Admin'
    });
  };

  const handleDeny = (approval: User) => {
    if (!firestore) return;
    deleteDoc(doc(firestore, 'users', approval.id));
    toast({ title: "User Denied", description: "The request has been removed.", variant: "destructive" });
  };

  const handleApproveAlert = async (id: string) => {
    if (!firestore) return;
    const alertToApprove = pendingAlerts?.find(a => a.id === id);
    if (!alertToApprove) return;

    const alertRef = doc(firestore, 'alerts', id);
    await setDoc(alertRef, { approved: true, timestamp: serverTimestamp() }, { merge: true });

    toast({ title: "Alert Approved", description: "The alert is now live." });
    
    // Set for confirmation dialog
    setItemToNotify({ type: 'alert', data: { ...alertToApprove, id } });
  };

  const handleDenyAlert = (id: string) => {
    if (!firestore) return;
    deleteDoc(doc(firestore, 'alerts', id));
    toast({ title: "Alert Denied", variant: "destructive" });
  };

  const handleRuleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (editingRule) {
            setEditingRule(prev => ({...prev!, image: reader.result as string}));
        } else {
            setNewRule(prev => ({...prev, image: reader.result as string}));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveRule = () => {
    if (!firestore) return;
    const ruleToSave = editingRule || newRule;
    if (!ruleToSave.title || !ruleToSave.description) {
      toast({ title: "Missing Info", variant: "destructive" });
      return;
    }
    
    const isEditing = !!editingRule;
    const docId = isEditing ? editingRule.id : doc(collection(firestore, 'rules')).id;
    const payload: Omit<RuleAndTip, 'id'> = {
        title: ruleToSave.title,
        description: ruleToSave.description,
        image: ruleToSave.image,
        imageHint: ruleToSave.imageHint,
        order: isEditing ? (editingRule as RuleAndTip).order : (rulesAndTips?.length ?? 0)
    };

    setDoc(doc(firestore, 'rules', docId), payload, { merge: true });
    toast({ title: isEditing ? "Rule Updated" : "Rule Added" });
    closeRuleDialog();
  };
  
  const handleReorderRule = async (index: number, direction: 'up' | 'down') => {
    if (!firestore || !rulesAndTips) return;
    const ruleToMove = rulesAndTips[index];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const ruleToSwap = rulesAndTips[swapIndex];
    if (!ruleToMove || !ruleToSwap) return;

    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'rules', ruleToMove.id), { order: ruleToSwap.order });
    batch.update(doc(firestore, 'rules', ruleToSwap.id), { order: ruleToMove.order });
    await batch.commit();
  };

  const handleDeleteRule = (id: string) => {
    if (!firestore) return;
    deleteDoc(doc(firestore, 'rules', id));
    toast({ title: "Rule Deleted", variant: "destructive" });
  };

  const handleAddAddress = () => {
    if (!newAddress.trim()) return;
    if (firestore) {
      setDoc(doc(firestore, "addresses", newAddress.trim()), {});
      setNewAddress("");
    }
  };
  
  const handleDeleteAddress = (address: string) => {
    if (firestore) {
      deleteDoc(doc(firestore, "addresses", address));
    }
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
  };

  const handleSaveNewsletter = async () => {
    if (!firestore || !storage) return;
    const isEditing = !!editingNewsletter;
    if (!newNewsletter.name || (!newNewsletterPdf && !isEditing)) return;
    
    setIsSubmittingNewsletter(true);
    try {
        const docId = isEditing ? editingNewsletter!.id : doc(collection(firestore, 'newsletters')).id;
        let finalPdfUrl = isEditing ? editingNewsletter!.pdfUrl : "";

        if (newNewsletterPdf) {
            const pdfRef = storageRef(storage, `newsletters/${docId}/${newNewsletterPdf.name}`);
            await uploadBytes(pdfRef, newNewsletterPdf);
            finalPdfUrl = await getDownloadURL(pdfRef);
        }
    
        const payload: Omit<Newsletter, 'id'> = { name: newNewsletter.name, publishedDate: newNewsletter.publishedDate, pdfUrl: finalPdfUrl };
        await setDoc(doc(firestore, 'newsletters', docId), payload, { merge: true });
    
        toast({ title: "Newsletter Saved" });
        closeNewsletterDialog();
        setItemToNotify({ type: 'newsletter', data: { ...payload, id: docId } });
    } catch (e) {
        toast({ title: "Save Failed", variant: "destructive" });
    } finally {
        setIsSubmittingNewsletter(false);
    }
  };

  const handleDeleteNewsletter = async (newsletter: Newsletter) => {
    if (!firestore || !storage) return;
    try {
        if (newsletter.pdfUrl) await deleteObject(storageRef(storage, newsletter.pdfUrl));
        await deleteDoc(doc(firestore, 'newsletters', newsletter.id));
        toast({ title: "Deleted", variant: "destructive" });
    } catch (e) {
        await deleteDoc(doc(firestore, 'newsletters', newsletter.id));
    }
  };

  const openEventDialog = (event?: Event) => {
    if (event) {
        setEditingEvent(event);
        setNewEvent({ ...event });
    } else {
        setNewEvent(initialNewEventState);
        setEditingEvent(null);
    }
    setEventImageFile(null);
    setIsEventDialogOpen(true);
  };
  
  const handleSaveEvent = async () => {
    if (!firestore || !storage) return;
    setIsSubmittingEvent(true);
    const isEditing = !!editingEvent;
    
    try {
      const docId = isEditing ? editingEvent!.id : doc(collection(firestore, 'events')).id;
      let finalImageUrl = newEvent.image;

      if (eventImageFile) {
          const imageRef = storageRef(storage, `events/${docId}/${eventImageFile.name}`);
          await uploadBytes(imageRef, eventImageFile);
          finalImageUrl = await getDownloadURL(imageRef);
      }
    
      const payload: Omit<Event, 'id'> = { 
          ...newEvent,
          image: finalImageUrl
      };

      if (isEditing && editingEvent) {
        await setDoc(doc(firestore, 'events', editingEvent.id), payload, { merge: true });
      } else {
        await setDoc(doc(firestore, 'events', docId), payload);
      }
      
      setIsEventDialogOpen(false);
      setItemToNotify({ type: 'event', data: { ...payload, id: docId } });
      toast({ title: isEditing ? "Event Updated" : "Event Created" });
    } catch (e) {
      console.error(e);
      toast({ title: "Failed to save event", variant: "destructive" });
    } finally {
      setIsSubmittingEvent(false);
    }
  };

  const handleConfirmNotification = async () => {
    if (!itemToNotify || !liveUsers) return;
    const { type, data } = itemToNotify;
    
    // Gather recipients
    const subKey = type === 'newsletter' ? 'newsletters' : type === 'event' ? 'events' : 'alerts';
    const registered = liveUsers.filter(u => u.approved && u.subscriptions?.[subKey as 'newsletters' | 'events' | 'alerts'] !== false).map(u => u.email);
    const manual = (manualMembers || []).filter(m => !!m.email).map(m => m.email!);
    const recipients = [...new Set([...registered, ...manual])].filter(Boolean) as string[];

    if (recipients.length > 0) {
        let subject = "";
        let html = "";
        
        if (type === 'alert') {
            subject = `New Alert: ${data.title}`;
            html = `<h1>A new neighborhood alert has been published.</h1><p><strong>${data.title}</strong></p><p>${data.description}</p><br/><a href="{{APP_BASE_URL}}/alerts">View the alert</a>`;
        } else {
            subject = type === 'newsletter' ? `New Newsletter: ${data.name}` : `New Event: ${data.title}`;
            html = `<h1>A new ${type} is available!</h1><p><a href="{{APP_BASE_URL}}/${type}s/${data.id}">Click here to view details.</a></p>`;
        }

        const success = await handleSendEmail({
            to: recipients,
            subject: subject,
            html: html,
            fromName: "Silver Lake Portal"
        });

        if (success) {
            toast({ title: "Notifications Sent", description: `Messages queued for ${recipients.length} residents.` });
        }
    } else {
        toast({ title: "No Recipients", description: "No residents are subscribed to these notifications." });
    }
    setItemToNotify(null);
  };

  const closeRuleDialog = () => { setIsRuleDialogOpen(false); setEditingRule(null); };
  const closeBoardMemberDialog = () => { setIsBoardMemberDialogOpen(false); setEditingBoardMember(null); };

  const handleSaveBoardMember = () => {
      if (!firestore) return;
      const data = editingBoardMember || newBoardMember;
      const res = allResidentsForDropdown.find(u => u.id === data.userId);
      if (!res) return;
      const payload: BoardMember = { userId: data.userId, primaryMember: res.name, district: data.district, responsibilities: responsibilitiesInput.split(',').map(r => r.trim()).filter(Boolean) };
      setDoc(doc(firestore, 'boardMembers', payload.userId), payload, {});
      setIsBoardMemberDialogOpen(false);
  };

  const currentRuleData = editingRule || newRule;
  const setCurrentRuleData = (editingRule ? setEditingRule : setNewRule) as React.Dispatch<React.SetStateAction<any>>;

  return (
    <div className="flex flex-col flex-1">
      <AlertDialog open={!!itemToNotify} onOpenChange={() => setItemToNotify(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Changes Saved</AlertDialogTitle>
              <AlertDialogDescription>
                The {itemToNotify?.type} has been updated successfully. Would you like to send an email notification to all subscribed residents now?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>No, just save</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmNotification}>Yes, Send Emails</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Alert Preview Dialog */}
      <Dialog open={!!previewingAlert} onOpenChange={() => setPreviewingAlert(null)}>
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle>Preview Neighborhood Alert</DialogTitle>
                <DialogDescription>Review full details before approval.</DialogDescription>
            </DialogHeader>
            {previewingAlert && (
                <div className="space-y-4 py-4">
                    {previewingAlert.image && (
                        <div className="relative aspect-video w-full rounded-md overflow-hidden bg-muted">
                            <Image src={previewingAlert.image} alt={previewingAlert.title} fill className="object-cover" />
                        </div>
                    )}
                    <div>
                        <h3 className="text-xl font-bold font-headline">{previewingAlert.title}</h3>
                        <Badge variant="secondary" className="mt-1">{previewingAlert.category}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                        <p><strong>Submitted By:</strong> {previewingAlert.author}</p>
                        <p><strong>Date:</strong> {previewingAlert.timestamp ? format(previewingAlert.timestamp.toDate(), 'PPpp') : 'N/A'}</p>
                    </div>
                    <Separator />
                    <ScrollArea className="max-h-[30vh]">
                        <div className="whitespace-pre-wrap text-sm leading-relaxed pr-4">
                            {previewingAlert.description}
                        </div>
                    </ScrollArea>
                </div>
            )}
            <DialogFooter className="flex-row justify-end space-x-2">
                <Button variant="outline" onClick={() => { handleDenyAlert(previewingAlert!.id); setPreviewingAlert(null); }}>Deny</Button>
                <Button onClick={() => { handleApproveAlert(previewingAlert!.id); setPreviewingAlert(null); }}>Approve Alert</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex items-center mb-6"><h1 className="text-lg font-semibold md:text-2xl font-headline">Admin Panel</h1></div>
      <div className="flex-1 space-y-6">
          {/* Residents Approval */}
          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3"><Shield className="w-6 h-6 text-primary" /><div><CardTitle className="text-xl font-bold font-headline">Approve New Residents</CardTitle><CardDescription>Review and approve new resident requests.</CardDescription></div></div>
                  <CollapsibleTrigger asChild><Button variant="ghost" size="icon"><ChevronsUpDown className="h-5 w-5" /></Button></CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
                    <Table>
                    <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Address</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {!pendingApprovalsLoading && pendingApprovals && pendingApprovals.length > 0 ? (
                        pendingApprovals.map((approval) => (
                            <TableRow key={approval.id}><TableCell className="font-medium">{approval.name}</TableCell><TableCell>{approval.email}</TableCell><TableCell><Badge variant="secondary">{approval.address}</Badge></TableCell><TableCell className="text-right space-x-2"><Button variant="outline" size="sm" onClick={() => handleDeny(approval)}>Deny</Button><Button size="sm" onClick={() => handleApprove(approval)}>Approve</Button></TableCell></TableRow>
                        ))
                        ) : (<TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No pending requests.</TableCell></TableRow>)}
                    </TableBody>
                    </Table>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Alerts Approval */}
          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3"><Megaphone className="w-6 h-6 text-primary" /><div><CardTitle className="text-xl font-bold font-headline">Approve Neighborhood Alerts</CardTitle><CardDescription>Review and publish alerts submitted by residents.</CardDescription></div></div>
                  <CollapsibleTrigger asChild><Button variant="ghost" size="icon"><ChevronsUpDown className="h-5 w-5" /></Button></CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
                    <Table>
                    <TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Category</TableHead><TableHead>Author</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {!pendingAlertsLoading && pendingAlerts && pendingAlerts.length > 0 ? (
                        pendingAlerts.map((alert) => (
                            <TableRow key={alert.id}>
                                <TableCell className="font-medium">{alert.title}</TableCell>
                                <TableCell><Badge variant="secondary">{alert.category}</Badge></TableCell>
                                <TableCell>{alert.author}</TableCell>
                                <TableCell className="text-right space-x-2">
                                    <Button variant="ghost" size="sm" onClick={() => setPreviewingAlert(alert)}><Eye className="h-4 w-4 mr-1" /> View</Button>
                                    <Button variant="outline" size="sm" onClick={() => handleDenyAlert(alert.id)}>Deny</Button>
                                    <Button size="sm" onClick={() => handleApproveAlert(alert.id)}>Approve</Button>
                                </TableCell>
                            </TableRow>
                        ))
                        ) : (<TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No pending alerts.</TableCell></TableRow>)}
                    </TableBody>
                    </Table>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
          
          {/* Newsletters Management */}
          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3"><Newspaper className="w-6 h-6 text-primary" /><div><CardTitle className="text-xl font-bold font-headline">Manage Newsletters</CardTitle><CardDescription>Create and edit newsletters.</CardDescription></div></div>
                    <div className="flex items-center gap-2"><Button onClick={() => openNewsletterDialog()}><PlusCircle className="mr-2 h-4 w-4" />Add</Button><CollapsibleTrigger asChild><Button variant="ghost" size="icon"><ChevronsUpDown className="h-5 w-5" /></Button></CollapsibleTrigger></div>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
                    <Dialog open={isNewsletterDialogOpen} onOpenChange={closeNewsletterDialog}>
                        <DialogContent className="sm:max-w-xl">
                            <DialogHeader><DialogTitle>{editingNewsletter ? 'Edit' : 'Add'} Newsletter</DialogTitle></DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="space-y-2"><Label>Name</Label><Input value={newNewsletter.name} onChange={(e) => setNewNewsletter({ ...newNewsletter, name: e.target.value })} /></div>
                                <div className="space-y-2"><Label>PDF</Label><Button variant="outline" className="w-full" onClick={() => newsletterPdfInputRef.current?.click()}><Upload className="mr-2 h-4 w-4"/>{newNewsletterPdf ? newNewsletterPdf.name : 'Upload PDF'}</Button><Input type="file" ref={newsletterPdfInputRef} onChange={(e) => setNewNewsletterPdf(e.target.files?.[0] || null)} className="hidden" accept=".pdf" /></div>
                            </div>
                            <DialogFooter><Button variant="outline" onClick={closeNewsletterDialog}>Cancel</Button><Button onClick={handleSaveNewsletter} disabled={isSubmittingNewsletter}>{isSubmittingNewsletter ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : 'Save'}</Button></DialogFooter>
                        </DialogContent>
                    </Dialog>
                    <Table>
                        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {liveNewsletters?.map(n => (
                                <TableRow key={n.id}><TableCell className="font-medium">{n.name}</TableCell><TableCell>{n.publishedDate}</TableCell><TableCell className="text-right space-x-2"><Button variant="outline" size="icon" onClick={() => openNewsletterDialog(n)}><Pencil className="h-4 w-4" /></Button><Button variant="destructive" size="icon" onClick={() => handleDeleteNewsletter(n)}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Events Management */}
          <Card>
            <Collapsible>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3"><CalendarDays className="w-6 h-6 text-primary" /><div><CardTitle className="text-xl font-bold font-headline">Manage Events</CardTitle><CardDescription>Create and edit neighborhood events.</CardDescription></div></div>
                    <div className="flex items-center gap-2"><Button onClick={() => openEventDialog()}><PlusCircle className="mr-2 h-4 w-4" />Add</Button><CollapsibleTrigger asChild><Button variant="ghost" size="icon"><ChevronsUpDown className="h-5 w-5" /></Button></CollapsibleTrigger></div>
                </CardHeader>
                <CollapsibleContent>
                    <CardContent>
                        <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
                            <DialogContent className="sm:max-w-2xl">
                                <DialogHeader><DialogTitle>{editingEvent ? 'Edit' : 'Add'} Event</DialogTitle></DialogHeader>
                                <ScrollArea className="max-h-[70vh] pr-4">
                                    <div className="grid gap-6 py-4">
                                        <div className="space-y-2">
                                            <Label>Title</Label>
                                            <Input value={newEvent.title} onChange={e => setNewEvent({...newEvent, title: e.target.value})} placeholder="e.g., Summer BBQ" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label className="flex items-center gap-2"><CalendarDays className="w-4 h-4" /> Date</Label>
                                                <Input type="date" value={newEvent.date} onChange={e => setNewEvent({...newEvent, date: e.target.value})} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="flex items-center gap-2"><Clock className="w-4 h-4" /> Time</Label>
                                                <Input value={newEvent.time} onChange={e => setNewEvent({...newEvent, time: e.target.value})} placeholder="e.g., 5:00 PM - 8:00 PM" />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="flex items-center gap-2"><MapPin className="w-4 h-4" /> Location</Label>
                                            <Input value={newEvent.location} onChange={e => setNewEvent({...newEvent, location: e.target.value})} placeholder="e.g., Wilkinson Drive Cul-de-sac" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Description</Label>
                                            <Textarea 
                                                value={newEvent.description} 
                                                onChange={e => setNewEvent({...newEvent, description: e.target.value})} 
                                                rows={4}
                                                placeholder="Describe the event details..."
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Event Image</Label>
                                            <div className="flex flex-col gap-4">
                                                {(eventImageFile || newEvent.image) && (
                                                    <div className="relative aspect-video w-full rounded-md overflow-hidden bg-muted group">
                                                        <Image 
                                                            src={eventImageFile ? URL.createObjectURL(eventImageFile) : newEvent.image!} 
                                                            alt="Event preview" 
                                                            fill 
                                                            className="object-cover"
                                                        />
                                                        <Button 
                                                            variant="destructive" 
                                                            size="icon" 
                                                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                                                            onClick={() => { setEventImageFile(null); setNewEvent({...newEvent, image: null}); }}
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                                <Button 
                                                    variant="outline" 
                                                    className="w-full border-dashed" 
                                                    onClick={() => eventImageInputRef.current?.click()}
                                                >
                                                    <Upload className="mr-2 h-4 w-4" />
                                                    {eventImageFile ? 'Change Selected Image' : (newEvent.image ? 'Replace Image' : 'Upload Event Photo')}
                                                </Button>
                                                <input 
                                                    type="file" 
                                                    ref={eventImageInputRef} 
                                                    onChange={e => setEventImageFile(e.target.files?.[0] || null)} 
                                                    className="hidden" 
                                                    accept="image/*" 
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </ScrollArea>
                                <DialogFooter>
                                    <Button variant="outline" onClick={() => setIsEventDialogOpen(false)}>Cancel</Button>
                                    <Button onClick={handleSaveEvent} disabled={isSubmittingEvent}>
                                        {isSubmittingEvent ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                        {isSubmittingEvent ? 'Saving...' : 'Save Event'}
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                        <Table>
                            <TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {liveEvents?.map(e => (
                                    <TableRow key={e.id}>
                                        <TableCell className="font-medium">{e.title}</TableCell>
                                        <TableCell>{e.date}</TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Button variant="outline" size="icon" onClick={() => openEventDialog(e)}><Pencil className="h-4 w-4" /></Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Rules and Tips */}
          <Card>
            <Collapsible>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3"><FileText className="w-6 h-6 text-primary" /><div><CardTitle className="text-xl font-bold font-headline">Manage Rules & Tips</CardTitle><CardDescription>Community guidelines and tips.</CardDescription></div></div>
                    <div className="flex items-center gap-2"><Button onClick={() => setIsRuleDialogOpen(true)}><PlusCircle className="mr-2 h-4 w-4" />Add</Button><CollapsibleTrigger asChild><Button variant="ghost" size="icon"><ChevronsUpDown className="h-5 w-5" /></Button></CollapsibleTrigger></div>
                </CardHeader>
                <CollapsibleContent>
                    <CardContent>
                        <Dialog open={isRuleDialogOpen} onOpenChange={setIsRuleDialogOpen}>
                            <DialogContent className="sm:max-w-2xl">
                                <DialogHeader><DialogTitle>{editingRule ? 'Edit' : 'Add'} Rule</DialogTitle></DialogHeader>
                                <div className="space-y-4 py-4"><div className="space-y-2"><Label>Title</Label><Input value={currentRuleData.title} onChange={e => setCurrentRuleData({...currentRuleData, title: e.target.value})} /></div></div>
                                <DialogFooter><Button onClick={handleSaveRule}>Save</Button></DialogFooter>
                            </DialogContent>
                        </Dialog>
                        <Table>
                            <TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Title</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {rulesAndTips?.map((r, i) => (
                                    <TableRow key={r.id}><TableCell>{r.order}</TableCell><TableCell>{r.title}</TableCell><TableCell className="text-right space-x-2"><Button variant="ghost" size="icon" onClick={() => handleReorderRule(i, 'up')} disabled={i===0}><ArrowUp className="h-4 w-4"/></Button><Button variant="outline" size="icon" onClick={() => {setEditingRule(r); setIsRuleDialogOpen(true);}}><Pencil className="h-4 w-4" /></Button></TableCell></TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Addresses Management */}
          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3"><Home className="w-6 h-6 text-primary" /><div><CardTitle className="text-xl font-bold font-headline">Manage Valid Addresses</CardTitle><CardDescription>Allowed registration addresses.</CardDescription></div></div>
                  <CollapsibleTrigger asChild><Button variant="ghost" size="icon"><ChevronsUpDown className="h-5 w-5" /></Button></CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
                    <div className="flex gap-2 mb-4"><Input placeholder="Enter address" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} /><Button onClick={handleAddAddress}>Add</Button></div>
                    <ScrollArea className="h-64 rounded-md border"><Table><TableBody>{addresses.map(a => (<TableRow key={a}><TableCell>{a}</TableCell><TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => handleDeleteAddress(a)}><Trash2 className="h-4 w-4 text-destructive"/></Button></TableCell></TableRow>))}</TableBody></Table></ScrollArea>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
          
          {/* Troubleshooting Section */}
          <Card className="border-accent/50 bg-accent/5">
                <Collapsible>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <HardDrive className="w-6 h-6 text-accent" />
                            <div>
                                <CardTitle className="text-xl font-bold font-headline">Troubleshooting & Tools</CardTitle>
                                <CardDescription>Diagnostics and board presentation tools.</CardDescription>
                            </div>
                        </div>
                         <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <ChevronsUpDown className="h-5 w-5" />
                            </Button>
                        </CollapsibleTrigger>
                    </CardHeader>
                    <CollapsibleContent>
                        <CardContent className="space-y-8">
                             <div className="flex flex-col md:flex-row gap-4">
                                <Alert variant="destructive" className="flex-1">
                                    <AlertTriangle className="h-4 w-4" />
                                    <AlertTitle>Admin Only</AlertTitle>
                                    <AlertDescription>
                                    These tools are for technical diagnostics. Use with caution.
                                    </AlertDescription>
                                </Alert>
                                <div className="flex-1 p-4 border-2 border-primary/20 bg-background rounded-lg flex items-center justify-between shadow-sm">
                                    <div className="space-y-1">
                                        <h3 className="font-bold flex items-center gap-2"><Presentation className="h-5 w-5 text-primary" /> Board Presentation</h3>
                                        <p className="text-sm text-muted-foreground">Ready to present the portal to the board?</p>
                                    </div>
                                    <Button asChild>
                                        <Link href="/admin/presentation">Launch Presentation</Link>
                                    </Button>
                                </div>
                             </div>

                            {/* Email Testing */}
                             <div className="rounded-lg border p-4 space-y-4 bg-card shadow-sm">
                                <div>
                                    <h3 className="font-semibold flex items-center gap-2"><Send className="h-4 w-4" /> Email Delivery Tests</h3>
                                    <p className="text-sm text-muted-foreground mt-1">Verify your Resend configuration. You can send a single message or a 100-recipient batch to test chunking.</p>
                                </div>
                                <div className="flex flex-col gap-4">
                                    <div className="flex items-center gap-2">
                                        <Input 
                                            placeholder="your-email@example.com" 
                                            value={testEmail}
                                            onChange={(e) => setTestEmail(e.target.value)}
                                            type="email"
                                            className="max-w-sm"
                                            disabled={isSendingTestEmail}
                                        />
                                        <Button variant="outline" onClick={handleSendTestEmail} disabled={isSendingTestEmail || !testEmail}>
                                            {isSendingTestEmail ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
                                            {isSendingTestEmail ? 'Sending...' : 'Single Test'}
                                        </Button>
                                        <Button variant="secondary" onClick={handleBatchTestEmail} disabled={isSendingTestEmail || !testEmail}>
                                            {isSendingTestEmail ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Layers className="mr-2 h-4 w-4" />}
                                            {isSendingTestEmail ? 'Processing...' : 'Run 100-Email Batch Test'}
                                        </Button>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground italic">
                                        Note: The Batch Test generates 100 aliases of your email (e.g. you+test1@domain.com) to verify the 49-recipient chunking logic without bothering neighbors.
                                    </p>
                                </div>
                            </div>

                            {/* Push Notification Testing */}
                             <div className="rounded-lg border p-4 space-y-4 bg-card shadow-sm">
                                <div>
                                    <h3 className="font-semibold flex items-center gap-2"><Bell className="h-4 w-4" /> Push Notification Test</h3>
                                    <p className="text-sm text-muted-foreground mt-1">Verify that your browser and Firebase Cloud Messaging are correctly configured to receive alerts.</p>
                                </div>
                                
                                {!isClientPushSupported && (
                                    <Alert variant="destructive">
                                        <BellOff className="h-4 w-4" />
                                        <AlertTitle>Unsupported Browser</AlertTitle>
                                        <AlertDescription>Push notifications are not supported in this browser.</AlertDescription>
                                    </Alert>
                                )}

                                {isClientPushSupported && permissionStatus === 'denied' && (
                                    <Alert variant="destructive">
                                        <BellOff className="h-4 w-4" />
                                        <AlertTitle>Notifications Blocked</AlertTitle>
                                        <AlertDescription>Please enable notifications in your browser settings to test this feature.</AlertDescription>
                                    </Alert>
                                )}

                                <div className="flex flex-col gap-4">
                                    <Button className="w-fit" onClick={handleSendTestPush} disabled={isTestingPush || !isClientPushSupported || permissionStatus === 'denied'}>
                                        {isTestingPush ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
                                        {isTestingPush ? 'Running Test...' : 'Send Test Notification to This Device'}
                                    </Button>
                                    
                                    {log.length > 0 && (
                                        <div className="space-y-2">
                                            <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wider">Diagnostic Log</h4>
                                            <div className="bg-muted rounded border p-3 h-40 overflow-y-auto font-mono text-[10px] leading-relaxed">
                                                {log.map((entry, index) => (
                                                    <div key={index} className="flex gap-2 border-b border-muted-foreground/10 py-1 last:border-0">
                                                        <span className="opacity-40">{new Date().toLocaleTimeString()}</span>
                                                        <span>{entry}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Client Errors Log */}
                             <div className="rounded-lg border p-4 space-y-4 bg-card shadow-sm">
                                <div>
                                    <h3 className="font-semibold flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Recent Portal Errors</h3>
                                    <p className="text-sm text-muted-foreground mt-1">Real-time log of technical errors encountered by residents in their browsers.</p>
                                </div>
                                <ScrollArea className="h-64 border rounded-md">
                                    <Table>
                                    <TableHeader>
                                        <TableRow>
                                        <TableHead>Resident</TableHead>
                                        <TableHead>Location</TableHead>
                                        <TableHead>Error Message</TableHead>
                                        <TableHead className="text-right">Timestamp</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {!clientErrorsLoading && clientErrors && clientErrors.length > 0 ? (
                                        clientErrors.map((err) => (
                                            <TableRow key={err.id}>
                                            <TableCell className="font-medium text-xs">{err.userEmail || 'Guest'}</TableCell>
                                            <TableCell className="text-xs">{err.pathname}</TableCell>
                                            <TableCell className="text-xs text-destructive font-mono max-w-xs truncate" title={err.message}>{err.message}</TableCell>
                                            <TableCell className="text-right text-xs opacity-60">{err.timestamp ? format(err.timestamp.toDate(), 'Pp') : 'N/A'}</TableCell>
                                            </TableRow>
                                        ))
                                        ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center text-muted-foreground italic">No errors logged.</TableCell>
                                        </TableRow>
                                        )}
                                    </TableBody>
                                    </Table>
                                </ScrollArea>
                            </div>
                        </CardContent>
                    </CollapsibleContent>
                </Collapsible>
            </Card>
      </div>
    </div>
  );
}
