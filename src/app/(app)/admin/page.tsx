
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
import { Badge } from "@/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, Megaphone, FileText, PlusCircle, Image as ImageIcon, Trash2, Pencil, Home, Upload, Users, Check, ChevronsUpDown, Newspaper, CalendarDays, Loader2, ExternalLink, Download, ArrowUp, ArrowDown, Send, HardDrive, AlertTriangle, Bell, BellOff } from "lucide-react";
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
  const [itemToNotify, setItemToNotify] = useState<{ type: 'newsletter' | 'event', data: any } | null>(null);

  // Push notification test state
  const [log, setLog] = useState<string[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [isClientSupported, setIsClientSupported] = useState(false);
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
        setIsClientSupported(supported);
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

  const addLog = (message: string) => {
    console.log(message);
    setLog(prev => [...prev, message]);
  };

  const handleSendTestPush = async () => {
    setIsTesting(true);
    setLog([]);
    addLog("Starting push notification test...");

    if (!isClientSupported) {
        addLog("Error encountered: Push notifications are not supported in this browser.");
        addLog("Test finished.");
        setIsTesting(false);
        return;
    }
    
    if (permissionStatus === 'denied') {
        addLog("Error encountered: Notification permission is blocked by the browser.");
        addLog("Test finished.");
        setIsTesting(false);
        return;
    }

    if (!firebaseApp || !functions) {
      addLog("Error encountered: Firebase not initialized.");
      addLog("Test finished.");
      setIsTesting(false);
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_KEY;
    if (!vapidKey || vapidKey === 'YOUR_VAPID_KEY_HERE') {
        addLog("Error encountered: VAPID key not configured in .env file.");
        addLog("Please add NEXT_PUBLIC_VAPID_KEY to your .env file.");
        setIsTesting(false);
        toast({ title: "Configuration Error", description: "VAPID key is missing.", variant: "destructive" });
        return;
    }

    try {
      addLog("Getting messaging service...");
      const messaging = getMessaging(firebaseApp);
      addLog("Messaging service obtained.");
      
      addLog("Getting FCM token (this will request permission if needed)...");
      const currentToken = await getToken(messaging, { vapidKey });

      if (currentToken) {
        addLog(`FCM Token obtained: ${currentToken.substring(0, 20)}...`);
        addLog("Sending token to backend function for test push...");
        
        const sendTestPush = httpsCallable(functions, 'sendTestPush');
        const result = await sendTestPush({ token: currentToken });
        
        addLog("Backend function returned successfully.");
        console.log("Backend response:", result.data);
        
        toast({
          title: "Test Push Sent",
          description: "Check your device for a notification. It may take a moment to arrive.",
        });

      } else {
        addLog("No registration token available. Request permission to generate one.");
        toast({
          title: "Permission Required",
          description: "Notification permission is needed to get a token.",
          variant: "destructive"
        });
      }
    } catch (err: any) {
      let errorMessage = err.message;
      if (err.code === 'functions/internal' && err.message.includes('CORS')) {
          errorMessage = "CORS Error: The request to the Cloud Function was blocked. Make sure the function is deployed with the correct CORS settings.";
      }
      addLog(`Error encountered: ${errorMessage}`);
      console.error("Error sending test push:", err);
      toast({
        title: "Test Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      addLog("Test finished.");
      setIsTesting(false);
    }
  };


    const handleForceClearServiceWorkers = async () => {
    if ('serviceWorker' in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        if (registrations.length) {
          toast({
            title: "Clearing Service Workers...",
            description: `Found and attempting to unregister ${registrations.length} service worker(s).`,
          });
          await Promise.all(registrations.map(r => r.unregister()));
          toast({
            title: "Success",
            description: "All service workers have been unregistered. Reloading the page now.",
          });
          setTimeout(() => window.location.reload(true), 2000);
        } else {
          toast({
            title: "No Service Workers Found",
            description: "There were no active service workers to clear.",
          });
        }
      } catch (error) {
        console.error("Error unregistering service workers:", error);
        toast({
          title: "Error",
          description: "Could not clear service workers. See console for details.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Not Supported",
        description: "Your browser does not support service workers.",
        variant: "destructive",
      });
    }
  };

  const handleSendEmail = async ({ to, subject, html, fromName }: { to: string[], subject: string, html: string, fromName?: string }): Promise<boolean> => {
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, html, fromName }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error: ${response.statusText}`);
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
    if (!testEmail) {
      toast({
        title: "Recipient Missing",
        description: "Please enter an email address to send the test to.",
        variant: "destructive"
      });
      return;
    }
    
    if (!/\S+@\S+\.\S+/.test(testEmail)) {
        toast({ title: "Invalid Email", description: "Please enter a valid email address.", variant: "destructive" });
        return;
    }

    setIsSendingTestEmail(true);
    const success = await handleSendEmail({
        to: [testEmail],
        subject: "Test Email from Silver Lake Portal",
        html: `<h1>This is a test email.</h1><p>If you have received this, your email configuration is working correctly.</p><p>This email was sent from the Troubleshooting section of the Admin Panel.</p>`,
        fromName: "Portal Diagnostics"
    });

    if (success) {
        toast({ title: "Test Email Sent", description: `An email has been sent to ${testEmail}. Please check your inbox.` });
    }
    
    setIsSendingTestEmail(false);
  };
  
  const handleApprove = async (approval: User) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', approval.id);
    await setDoc(userRef, { approved: true }, { merge: true });

    toast({
      title: "User Approved",
      description: `${approval.name} can now access the portal.`,
    });
    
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

    // This triggers the Cloud Function for PUSH notifications only
    const alertRef = doc(firestore, 'alerts', id);
    await setDoc(alertRef, { approved: true, timestamp: serverTimestamp() }, { merge: true });

    // Handle sending emails from the client-side via the API route for reliability
    if (!liveUsers) {
      toast({
        title: "Database Error",
        description: "User list not loaded. Could not send email notifications.",
        variant: "destructive"
      });
      return;
    }

    // Combine approved registered users and manual members who have emails
    const registeredSubscribers = liveUsers.filter(u => 
        u.approved && 
        (u.notifications?.emailNotifications !== false) && 
        (u.subscriptions?.alerts !== false)
    );
    
    const manualSubscribers = (manualMembers || []).filter(m => !!m.email);
    
    const recipientEmails = [
        ...registeredSubscribers.map(u => u.email),
        ...manualSubscribers.map(m => m.email!)
    ].filter(Boolean) as string[];
    
    if (recipientEmails.length > 0) {
        const emailSent = await handleSendEmail({
            to: recipientEmails,
            subject: `New Alert: ${alertToApprove.title}`,
            html: `
                <h1>A new neighborhood alert has been published.</h1>
                <p><strong>${alertToApprove.title}</strong></p>
                <p>${alertToApprove.description}</p>
                <br/>
                <a href="{{APP_BASE_URL}}/alerts/${id}">View the alert</a>
            `,
            fromName: "Silver Lake Alerts"
        });

        if (emailSent) {
          toast({
              title: "Alert Approved & Notifications Sent",
              description: `Alert is published. Sent emails to ${recipientEmails.length} residents.`,
          });
        }
    } else {
         toast({
            title: "Alert Approved",
            description: "The alert has been published. No email subscribers were found.",
        });
    }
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
        order: isEditing ? (editingRule as RuleAndTip).order : (() => {
            if (!rulesAndTips || rulesAndTips.length === 0) {
                return 0;
            }
            const validOrders = rulesAndTips
                .map(r => r.order)
                .filter((o): o is number => o != null && Number.isFinite(o));

            if (validOrders.length === 0) {
                return rawRulesAndTips?.length ?? 0;
            }

            return Math.max(...validOrders) + 1;
        })()
    };

    setDoc(ruleRef, payload, { merge: true });

    toast({
        title: isEditing ? "Rule Updated" : "Rule Added",
        description: `The rule has been successfully ${isEditing ? 'updated' : 'added'}.`,
    });
    
    closeRuleDialog();
  };
  
  const handleReorderRule = async (index: number, direction: 'up' | 'down') => {
    if (!firestore || !rulesAndTips) return;

    const ruleToMove = rulesAndTips[index];
    let ruleToSwap;
    let swapIndex;

    if (direction === 'up') {
      if (index === 0) return;
      swapIndex = index - 1;
      ruleToSwap = rulesAndTips[swapIndex];
    } else {
      if (index === rulesAndTips.length - 1) return;
      swapIndex = index + 1;
      ruleToSwap = rulesAndTips[swapIndex];
    }

    if (!ruleToMove || !ruleToSwap) return;
    
    const ruleToMoveOrder = ruleToMove.order ?? index;
    const ruleToSwapOrder = ruleToSwap.order ?? swapIndex;

    const batch = writeBatch(firestore);

    const ruleToMoveRef = doc(firestore, 'rules', ruleToMove.id);
    batch.update(ruleToMoveRef, { order: ruleToSwapOrder });

    const ruleToSwapRef = doc(firestore, 'rules', ruleToSwap.id);
    batch.update(ruleToSwapRef, { order: ruleToMoveOrder });

    await batch.commit();

    toast({
      title: "Rule Reordered",
      description: "The rule order has been updated.",
    });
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
  
      const resident = allResidentsForDropdown.find(u => u.id === userId);
      if (!resident) {
        toast({ title: "Invalid User", description: "The selected user could not be found.", variant: "destructive" });
        return;
      }

      const payload: BoardMember = {
          userId,
          primaryMember: resident.name,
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
    if (!firestore || !storage) return;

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
            const pdfStorageRef = storageRef(storage, `newsletters/${docId}/${newNewsletterPdf.name}`);
            await uploadBytes(pdfStorageRef, newNewsletterPdf);
            finalPdfUrl = await getDownloadURL(pdfStorageRef);
        }
    
        const payload: Omit<Newsletter, 'id'> = {
            name: dataToSave.name,
            publishedDate: dataToSave.publishedDate,
            pdfUrl: finalPdfUrl,
        };
        
        const newsletterDocRef = doc(firestore, 'newsletters', docId);
        await setDoc(newsletterDocRef, payload, { merge: true });
    
        toast({
          title: isEditing ? "Newsletter Updated" : "Newsletter Added",
          description: `The newsletter has been successfully ${isEditing ? 'updated' : 'saved'}.`,
        });
    
        closeNewsletterDialog();
        setItemToNotify({ type: 'newsletter', data: { ...payload, id: docId } });
    
    } catch (error: any) {
        console.error("Error saving newsletter:", error);
        toast({ title: "Save Failed", description: "Could not save the newsletter. Please try again.", variant: "destructive" });
    } finally {
        setIsSubmittingNewsletter(false);
    }
  };

  const handleDeleteNewsletter = async (newsletter: Newsletter) => {
    if (!firestore || !storage) return;

    try {
        if (newsletter.pdfUrl) {
            const fileRef = storageRef(storage, newsletter.pdfUrl);
            await deleteObject(fileRef);
        }
        
        await deleteDoc(doc(firestore, 'newsletters', newsletter.id));
        
        toast({ title: "Newsletter Deleted", description: "The newsletter and its file have been removed.", variant: "destructive" });

    } catch (error: any) {
        if (error.code === 'storage/object-not-found') {
            // The file was already gone, but we should still delete the document.
            console.warn("Storage file not found, proceeding to delete Firestore document.");
            await deleteDoc(doc(firestore, 'newsletters', newsletter.id));
            toast({ title: "Newsletter Deleted", description: "The newsletter record has been removed (file was already deleted).", variant: "destructive" });
        } else {
            console.error("Error deleting newsletter:", error);
            toast({ title: "Deletion Failed", description: "Could not delete the newsletter. See console for details.", variant: "destructive" });
        }
    }
  };

  const handleViewPdf = (pdfUrl: string) => {
    const newWindow = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
    if (!newWindow) {
      toast({
          title: "Pop-up Blocked",
          description: "Please allow pop-ups for this site to view the PDF.",
          variant: "destructive",
      });
    }
  };
  
  const handleDownloadPdf = (pdfUrl: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = `${fileName}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
    const eventToSave = newEvent;
  
    if (!eventToSave.title || !eventToSave.description || !eventToSave.date || !eventToSave.time || !eventToSave.location) {
      toast({ title: "Missing Information", description: "Please fill out all event details.", variant: "destructive" });
      return;
    }
  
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
        const eventRef = doc(firestore, 'events', editingEvent.id);
        await setDoc(eventRef, payload, { merge: true });
        toast({ title: "Event Updated", description: "The event has been successfully updated." });
        closeEventDialog();
        setItemToNotify({ type: 'event', data: { ...payload, id: editingEvent.id } });
      } else {
        const docRef = await addDoc(collection(firestore, 'events'), payload);
        toast({ title: "Event Added", description: "The new event has been successfully created." });
        closeEventDialog();
        setItemToNotify({ type: 'event', data: { ...payload, id: docRef.id } });
      }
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
  
  const handleRemoveEventImage = () => {
    if (editingEvent) {
      const updatedEvent = { ...editingEvent, image: null };
      setEditingEvent(updatedEvent);
      setNewEvent(updatedEvent);
    } else {
      setNewEvent({ ...newEvent, image: null });
    }
  };

  const handleConfirmNotification = async () => {
    if (!itemToNotify || !liveUsers) return;

    const { type, data } = itemToNotify;
    let subject = '';
    let html = '';
    let fromName = '';
    
    // Gathering eligible recipients from both live users and manual members
    let recipientEmails: string[] = [];

    if (type === 'newsletter') {
      subject = `New Newsletter Published: ${data.name}`;
      html = `<h1>A new newsletter has been published!</h1><p>The "${data.name}" newsletter is now available. <a href="{{APP_BASE_URL}}/newsletters/${data.id}">Click here to view it.</a></p>`;
      fromName = 'Silver Lake News';
      
      const registeredRecipients = liveUsers.filter(u => u.approved && u.subscriptions?.newsletters !== false).map(u => u.email);
      const manualRecipients = (manualMembers || []).filter(m => !!m.email).map(m => m.email!);
      recipientEmails = [...registeredRecipients, ...manualRecipients];

    } else if (type === 'event') {
      subject = `New Event: ${data.title}`;
      html = `<h1>A new event has been scheduled!</h1><p>Join us for "${data.title}" on ${data.date} at ${data.time}. <a href="{{APP_BASE_URL}}/events/${data.id}">Click here for details.</a></p>`;
      fromName = 'Silver Lake Events';

      const registeredRecipients = liveUsers.filter(u => u.approved && u.subscriptions?.events !== false).map(u => u.email);
      const manualRecipients = (manualMembers || []).filter(m => !!m.email).map(m => m.email!);
      recipientEmails = [...registeredRecipients, ...manualRecipients];
    }

    const filteredRecipients = recipientEmails.filter(Boolean);

    if (filteredRecipients.length > 0) {
        const emailSent = await handleSendEmail({
            to: filteredRecipients,
            subject,
            html,
            fromName
        });
        if (emailSent) {
          toast({
              title: "Notifications Sent",
              description: `Sent notifications to ${filteredRecipients.length} residents.`,
          });
        }
    } else {
        toast({
            title: "No Subscribers",
            description: `No residents are currently subscribed to ${type} notifications.`,
        });
    }

    setItemToNotify(null);
  };


  const currentRuleData = editingRule || newRule;
  const setCurrentRuleData = (editingRule ? setEditingRule : setNewRule) as React.Dispatch<React.SetStateAction<any>>;

  const currentNewsletterData = newNewsletter;
  const setCurrentNewsletterData = setNewNewsletter as React.Dispatch<React.SetStateAction<any>>;
  
  const currentEventData = newEvent;
  const setCurrentEventData = setNewEvent;

  const isEditingBoardMember = !!editingBoardMember;
  const boardMemberData = isEditingBoardMember ? editingBoardMember : newBoardMember;
  const setBoardMemberData = isEditingBoardMember ? setEditingBoardMember : setNewBoardMember as any;
  
  const getResidentDisplay = (userId: string) => {
    const resident = allResidentsForDropdown.find(u => u.id === userId);
    return resident ? `${resident.address} (${resident.name})` : "Select a resident...";
  }
  
  return (
    <div className="flex flex-col flex-1">
      <AlertDialog open={!!itemToNotify} onOpenChange={() => setItemToNotify(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Notify Subscribers?</AlertDialogTitle>
                <AlertDialogDescription>
                    Do you want to send an email notification to all subscribed residents about this new {itemToNotify?.type}?
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>No, Don't Send</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmNotification}>Yes, Notify Subscribers</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="flex items-center">
          <h1 className="text-lg font-semibold md:text-2xl font-headline">Admin Panel</h1>
      </div>
      <div className="flex-1 space-y-6">
          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3">
                      <Shield className="w-6 h-6 text-primary" />
                      <div>
                          <CardTitle className="text-xl font-bold font-headline">Approve New Residents</CardTitle>
                          <CardDescription>Review and approve new resident requests.</CardDescription>
                      </div>
                  </div>
                  <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="icon">
                          <ChevronsUpDown className="h-5 w-5" />
                          <span className="sr-only">Toggle</span>
                      </Button>
                  </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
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
              </CollapsibleContent>
            </Collapsible>
          </Card>

          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3">
                  <Megaphone className="w-6 h-6 text-primary" />
                  <div>
                      <CardTitle className="text-xl font-bold font-headline">Approve Neighborhood Alerts</CardTitle>
                      <CardDescription>
                      Review and publish alerts submitted by residents.
                      </CardDescription>
                  </div>
                  </div>
                   <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="icon">
                          <ChevronsUpDown className="h-5 w-5" />
                          <span className="sr-only">Toggle</span>
                      </Button>
                  </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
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
              </CollapsibleContent>
            </Collapsible>
          </Card>
          
          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Newspaper className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Manage Newsletters</CardTitle>
                            <CardDescription>
                            Create, edit, and publish neighborhood newsletters.
                            </CardDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button onClick={() => openNewsletterDialog()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Newsletter
                        </Button>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <ChevronsUpDown className="h-5 w-5" />
                                <span className="sr-only">Toggle</span>
                            </Button>
                        </CollapsibleTrigger>
                    </div>
              </CardHeader>
              <CollapsibleContent>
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
              </CollapsibleContent>
            </Collapsible>
          </Card>

          <Card>
            <Collapsible>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <CalendarDays className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Manage Events</CardTitle>
                            <CardDescription>
                            Create, edit, and publish neighborhood events.
                            </CardDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button onClick={() => openEventDialog()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Event
                        </Button>
                         <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <ChevronsUpDown className="h-5 w-5" />
                                <span className="sr-only">Toggle</span>
                            </Button>
                        </CollapsibleTrigger>
                    </div>
                </CardHeader>
                <CollapsibleContent>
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
                </CollapsibleContent>
            </Collapsible>
          </Card>

          <Card>
            <Collapsible>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Manage Rules & Tips</CardTitle>
                            <CardDescription>
                            Add, edit, or remove rules and tips for the community.
                            </CardDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button onClick={openNewDialog}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Rule/Tip
                        </Button>
                         <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <ChevronsUpDown className="h-5 w-5" />
                                <span className="sr-only">Toggle</span>
                            </Button>
                        </CollapsibleTrigger>
                    </div>
                </CardHeader>
                <CollapsibleContent>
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
                                        <Input id="rule-title" value={currentRuleData.title} onChange={(e) => setCurrentRuleData(current => ({ ...current, title: e.target.value }))} />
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
                                            onChange={(value) => setCurrentRuleData(current => ({ ...current, description: value === '<p><br></p>' ? '' : value }))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Image (Optional)</Label>
                                        {currentRuleData.image ? (
                                            <div className="relative aspect-video w-full">
                                                <Image src={currentRuleData.image} alt="Rule preview" fill className="rounded-md object-cover"/>
                                                <Button variant="destructive" size="sm" className="absolute top-2 right-2" onClick={() => setCurrentRuleData(current => ({...current, image: null}))}>Remove</Button>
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
                                    <TableHead className="w-[80px]">Order</TableHead>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Has Image</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rulesLoading ? (
                                    <TableRow><TableCell colSpan={4} className="h-24 text-center">Loading rules...</TableCell></TableRow>
                                ) : rulesAndTips && rulesAndTips.length > 0 ? (
                                    rulesAndTips.map((rule, index) => (
                                        <TableRow key={rule.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-1">
                                                    <div className="flex flex-col">
                                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReorderRule(index, 'up')} disabled={index === 0}>
                                                            <ArrowUp className="h-4 w-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReorderRule(index, 'down')} disabled={index === rulesAndTips.length - 1}>
                                                            <ArrowDown className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </TableCell>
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
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            No rules or tips have been added yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </CollapsibleContent>
            </Collapsible>
          </Card>

          <Card>
            <Collapsible>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Users className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Manage Board of Directors</CardTitle>
                            <CardDescription>Add, edit, or remove board members.</CardDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button onClick={() => openBoardMemberDialog()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Member
                        </Button>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <ChevronsUpDown className="h-5 w-5" />
                                <span className="sr-only">Toggle</span>
                            </Button>
                        </CollapsibleTrigger>
                    </div>
                </CardHeader>
                <CollapsibleContent>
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
                                                    {boardMemberData.userId ? getResidentDisplay(boardMemberData.userId) : "Select a resident..."}
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[--radix-popover-trigger-width)] p-0">
                                                <Command>
                                                    <CommandInput placeholder="Search residents..." />
                                                    <CommandList>
                                                    <CommandEmpty>No residents found.</CommandEmpty>
                                                    <CommandGroup>
                                                        {allResidentsForDropdown.map((res) => (
                                                            <CommandItem
                                                                key={res.id}
                                                                value={`${res.name} ${res.address}`}
                                                                onSelect={() => {
                                                                    setBoardMemberData({ ...boardMemberData, userId: res.id });
                                                                    setOpenResidentSelect(false);
                                                                }}
                                                            >
                                                                <Check className={cn("mr-2 h-4 w-4", boardMemberData.userId === res.id ? "opacity-100" : "opacity-0")} />
                                                                {res.address} ({res.name})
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
                                {(boardMembersLoading || usersLoading || manualMembersLoading) && (
                                    <TableRow><TableCell colSpan={4} className="h-24 text-center">Loading board members...</TableCell></TableRow>
                                )}
                                {!(boardMembersLoading || usersLoading || manualMembersLoading) && boardMembersForDisplay.length > 0 ? (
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
                                    !(boardMembersLoading || usersLoading || manualMembersLoading) && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">No board members assigned.</TableCell>
                                        </TableRow>
                                    )
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </CollapsibleContent>
            </Collapsible>
          </Card>

          <Card>
            <Collapsible>
              <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3">
                      <Home className="w-6 h-6 text-primary" />
                      <div>
                          <CardTitle className="text-xl font-bold font-headline">Manage Valid Addresses</CardTitle>
                          <CardDescription>
                          Add or remove addresses available for user registration.
                          </CardDescription>
                      </div>
                  </div>
                  <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="icon">
                          <ChevronsUpDown className="h-5 w-5" />
                          <span className="sr-only">Toggle</span>
                      </Button>
                  </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent>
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
              </CollapsibleContent>
            </Collapsible>
          </Card>
          
           <Card>
                <Collapsible>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <HardDrive className="w-6 h-6 text-primary" />
                            <div>
                                <CardTitle className="text-xl font-bold font-headline">Troubleshooting</CardTitle>
                                <CardDescription>Tools to resolve client-side issues.</CardDescription>
                            </div>
                        </div>
                         <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <ChevronsUpDown className="h-5 w-5" />
                                <span className="sr-only">Toggle</span>
                            </Button>
                        </CollapsibleTrigger>
                    </CardHeader>
                    <CollapsibleContent>
                        <CardContent>
                             <Alert variant="destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Use with caution</AlertTitle>
                                <AlertDescription>
                                These tools are for resolving persistent browser-related issues.
                                </AlertDescription>
                            </Alert>
                             <div className="mt-4 rounded-lg border p-4 space-y-4">
                                <div>
                                    <h3 className="font-medium">Send Test Email</h3>
                                    <p className="text-sm text-muted-foreground">Verify that your email provider (Resend) is configured correctly by sending a test email to a single recipient.</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Input 
                                        placeholder="recipient@example.com" 
                                        value={testEmail}
                                        onChange={(e) => setTestEmail(e.target.value)}
                                        type="email"
                                        disabled={isSendingTestEmail}
                                    />
                                    <Button onClick={handleSendTestEmail} disabled={isSendingTestEmail || !testEmail}>
                                        {isSendingTestEmail ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
                                        {isSendingTestEmail ? 'Sending...' : 'Send Test'}
                                    </Button>
                                </div>
                            </div>
                             <div className="mt-4 rounded-lg border p-4 space-y-4">
                                <div>
                                    <h3 className="font-medium">Recent Client Errors</h3>
                                    <p className="text-sm text-muted-foreground">This list shows the 20 most recent errors logged from user browsers.</p>
                                </div>
                                <ScrollArea className="h-64">
                                    <Table>
                                    <TableHeader>
                                        <TableRow>
                                        <TableHead>User</TableHead>
                                        <TableHead>Path</TableHead>
                                        <TableHead>Error</TableHead>
                                        <TableHead className="text-right">Time</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {clientErrorsLoading && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="h-24 text-center">
                                                    <p className="text-muted-foreground">Loading errors...</p>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {!clientErrorsLoading && clientErrors && clientErrors.length > 0 ? (
                                        clientErrors.map((error) => (
                                            <TableRow key={error.id}>
                                            <TableCell className="font-medium">{error.userEmail || 'anonymous'}</TableCell>
                                            <TableCell>{error.pathname}</TableCell>
                                            <TableCell className="text-sm text-destructive max-w-xs truncate" title={error.message}>{error.message}</TableCell>
                                            <TableCell className="text-right">{error.timestamp ? format(error.timestamp.toDate(), 'Pp') : 'N/A'}</TableCell>
                                            </TableRow>
                                        ))
                                        ) : (
                                        !clientErrorsLoading && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="h-24 text-center">
                                                No client errors have been logged.
                                                </TableCell>
                                            </TableRow>
                                        )
                                        )}
                                    </TableBody>
                                    </Table>
                                </ScrollArea>
                            </div>
                             <div className="mt-4 rounded-lg border p-4 space-y-4">
                                <div>
                                    <h3 className="font-medium">Push Notification Test</h3>
                                    <p className="text-sm text-muted-foreground">Verify that your client and server are configured correctly to send and receive push notifications.</p>
                                </div>
                                
                                {!isClientSupported && (
                                    <Alert variant="destructive">
                                    <BellOff className="h-4 w-4" />
                                    <AlertTitle>Browser Not Supported</AlertTitle>
                                    <AlertDescription>
                                        This browser does not support push notifications. Please try a different browser like Chrome, Firefox, or Edge.
                                    </AlertDescription>
                                </Alert>
                                )}

                                {isClientSupported && permissionStatus === 'denied' && (
                                    <Alert variant="destructive">
                                    <BellOff className="h-4 w-4" />
                                    <AlertTitle>Permission Denied</AlertTitle>
                                    <AlertDescription>
                                        You have blocked notifications for this site. To test push notifications, you must enable them in your browser's site settings, then reload this page.
                                    </AlertDescription>
                                </Alert>
                                )}

                                {isClientSupported && permissionStatus === 'granted' && (
                                    <Alert>
                                    <Bell className="h-4 w-4" />
                                    <AlertTitle>Permission Granted</AlertTitle>
                                    <AlertDescription>
                                        Push notifications are enabled for this device. You're ready to send a test.
                                    </AlertDescription>
                                </Alert>
                                )}

                                <Button onClick={handleSendTestPush} disabled={isTesting || !isClientSupported || permissionStatus === 'denied'}>
                                    {isTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
                                    {isTesting ? 'Running Test...' : 'Send Test Notification'}
                                </Button>
                                
                                <div>
                                    <h4 className="font-medium text-sm">Diagnostic Log</h4>
                                    <div className="bg-muted rounded-lg p-4 h-64 overflow-y-auto font-mono text-xs mt-2">
                                        <Table>
                                            <TableBody>
                                                {log.map((entry, index) => (
                                                <TableRow key={index}>
                                                    <TableCell className="p-1">{new Date().toLocaleTimeString()}</TableCell>
                                                    <TableCell className="p-1">{entry}</TableCell>
                                                </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>
                            </div>
                             <div className="mt-4 flex items-center justify-between p-4 border rounded-lg">
                                <div>
                                    <h3 className="font-medium">Clear Stale Service Workers</h3>
                                    <p className="text-sm text-muted-foreground">If the app is not updating or behaving correctly, stale service workers might be cached. This will unregister all of them and force a hard reload.</p>
                                </div>
                                <Button variant="destructive" onClick={handleForceClearServiceWorkers}>Force Clear and Reload</Button>
                            </div>
                        </CardContent>
                    </CollapsibleContent>
                </Collapsible>
            </Card>
      </div>
    </div>
  );
}
