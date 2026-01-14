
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
import { Shield, ArrowLeft, Megaphone, FileText, PlusCircle, Image as ImageIcon, Trash2, Pencil, Home, Upload, Users, Check, ChevronsUpDown, Download, Mail } from "lucide-react";
import { useResidents, useResidentsDispatch, type ResidentMember, type PendingApproval } from "@/context/residents-context";
import { Separator } from "@/components/ui/separator";
import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { RuleAndTip, BoardMember, Resident } from "@/context/residents-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";


export default function AdminPage() {
  const { pendingApprovals, pendingAlerts, rulesAndTips, addresses, residents, boardMembers } = useResidents();
  const dispatch = useResidentsDispatch();
  const { toast } = useToast();
  
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleAndTip | null>(null);

  const [approvedResident, setApprovedResident] = useState<PendingApproval | null>(null);

  const initialNewRuleState = {
    id: `rule-${new Date().getTime()}`,
    title: "",
    description: "",
    image: null as string | null,
    pdf: null as File | null,
    imageHint: "rule tip",
  };
  const [newRule, setNewRule] = useState(initialNewRuleState);

  const ruleImageInputRef = useRef<HTMLInputElement>(null);
  const rulePdfInputRef = useRef<HTMLInputElement>(null);
  const addressCsvInputRef = useRef<HTMLInputElement>(null);
  
  const [newAddress, setNewAddress] = useState("");

  const [isBoardMemberDialogOpen, setIsBoardMemberDialogOpen] = useState(false);
  const [editingBoardMember, setEditingBoardMember] = useState<BoardMember | null>(null);
  
  const initialNewBoardMemberState: Omit<BoardMember, 'primaryMember'> = {
    residentId: '',
    district: '',
    responsibilities: [],
  };
  const [newBoardMember, setNewBoardMember] = useState(initialNewBoardMemberState);
  const [openResidentSelect, setOpenResidentSelect] = useState(false);
  const [responsibilitiesInput, setResponsibilitiesInput] = useState("");


  const handleApprove = (approval: PendingApproval) => {
    if (dispatch) {
      dispatch({ type: 'APPROVE_USER', payload: { id: approval.id } });
      setApprovedResident(approval);
    }
  };

  const closeApprovalDialog = () => {
    if (approvedResident) {
        toast({
            title: "User Approved",
            description: `${approvedResident.name} now has access. Remember to send them a welcome email!`,
        });
        setApprovedResident(null);
    }
  };

  const copyEmail = () => {
    if (approvedResident?.email) {
      navigator.clipboard.writeText(approvedResident.email);
      toast({
        title: "Email Copied",
        description: `${approvedResident.email} copied to clipboard.`,
      });
    }
  }

  const handleDeny = (id: string) => {
    if (dispatch) {
      dispatch({ type: 'DENY_USER', payload: { id } });
      toast({
        title: "User Denied",
        description: "The user's request has been denied.",
        variant: "destructive",
      });
    }
  };

  const handleApproveAlert = (id: string) => {
    if (dispatch) {
      dispatch({ type: 'APPROVE_ALERT', payload: { id } });
      toast({
        title: "Alert Approved",
        description: "The alert has been published to the neighborhood.",
      });
    }
  };

  const handleDenyAlert = (id: string) => {
    if (dispatch) {
      dispatch({ type: 'DENY_ALERT', payload: { id } });
      toast({
        title: "Alert Denied",
        description: "The alert has been rejected.",
        variant: "destructive",
      });
    }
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

  const handleRulePdfChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (editingRule) {
        setEditingRule({...editingRule, pdf: file, pdfUrl: URL.createObjectURL(file)});
      } else {
        setNewRule({...newRule, pdf: file});
      }
    }
  };

  const handleSaveRule = () => {
    const ruleToSave = editingRule || newRule;
    if (!ruleToSave.title || !ruleToSave.description) {
      toast({
        title: "Missing Information",
        description: "Please fill out title and description.",
        variant: "destructive",
      });
      return;
    }
    
    if (dispatch) {
        const payload = {
            id: ruleToSave.id,
            title: ruleToSave.title,
            description: ruleToSave.description,
            image: ruleToSave.image,
            imageHint: ruleToSave.imageHint,
            pdfUrl: 'pdf' in ruleToSave && ruleToSave.pdf ? URL.createObjectURL(ruleToSave.pdf as File) : ('pdfUrl' in ruleToSave ? ruleToSave.pdfUrl : undefined),
        }
        dispatch({ type: editingRule ? 'UPDATE_RULE' : 'ADD_RULE', payload });

        toast({
            title: editingRule ? "Rule Updated" : "Rule Added",
            description: `The rule has been successfully ${editingRule ? 'updated' : 'added'}.`,
        });
    }
    closeRuleDialog();
  };

  const handleDeleteRule = (id: string) => {
    if (dispatch) {
      dispatch({ type: 'DELETE_RULE', payload: { id } });
      toast({
        title: "Rule Deleted",
        description: "The rule has been removed.",
        variant: "destructive"
      });
    }
  };

  const handleAddAddress = () => {
    if (!newAddress.trim()) {
      toast({
        title: "Address cannot be empty",
        variant: "destructive",
      });
      return;
    }
    if (dispatch) {
      dispatch({ type: "ADD_ADDRESS", payload: { address: newAddress.trim() } });
      toast({
        title: "Address Added",
        description: `${newAddress.trim()} can now be selected during signup.`,
      });
      setNewAddress("");
    }
  };
  
  const handleDeleteAddress = (address: string) => {
    const isAddressInUseByResident = residents.some(resident => resident.address === address);
    if (isAddressInUseByResident) {
      toast({
        title: "Cannot Delete Address",
        description: "This address is currently in use by a resident in the directory.",
        variant: "destructive",
      });
      return;
    }

    const isAddressInUseByPending = pendingApprovals.some(pending => pending.address === address);
    if (isAddressInUseByPending) {
        toast({
            title: "Cannot Delete Address",
            description: "This address is in use by a resident pending approval.",
            variant: "destructive",
        });
        return;
    }

    if (dispatch) {
      dispatch({ type: "DELETE_ADDRESS", payload: { address } });
      toast({
        title: "Address Removed",
        description: `${address} has been removed.`,
        variant: "destructive",
      });
    }
  };

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        const lines = [...new Set(text.split('\n').map(line => line.trim()).filter(line => line))];
        if (dispatch) {
          dispatch({ type: 'ADD_ADDRESSES', payload: { addresses: lines } });
          toast({
            title: "Addresses Imported",
            description: `${lines.length} new addresses were successfully imported from the CSV.`,
          });
        }
      }
    };
    reader.readAsText(file);
    // Reset file input value to allow uploading the same file again
    event.target.value = '';
  };

  const openEditDialog = (rule: RuleAndTip) => {
    setEditingRule({...rule, pdf: null}); // Reset pdf file on edit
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
      const currentData = editingBoardMember || newBoardMember;
      const residentId = currentData.residentId;
      const district = editingBoardMember ? editingBoardMember.district : newBoardMember.district;
  
      if (!residentId || !district) {
          toast({ title: "Missing Information", description: "Please select a resident and enter a district.", variant: "destructive" });
          return;
      }
  
      const resident = residents.find(r => r.id === residentId);
      if (!resident) {
        toast({ title: "Invalid Resident", description: "The selected resident could not be found.", variant: "destructive" });
        return;
      }

      // The primary member is one of the members of the household. 
      // It's not guaranteed to be a specific member, so we'll pick the first one.
      const primaryMember = resident.members[0]?.name || resident.name;

  
      const payload: BoardMember = {
          residentId,
          primaryMember,
          district,
          responsibilities: responsibilitiesInput.split(',').map(r => r.trim()).filter(Boolean),
      };
  
      if (dispatch) {
          dispatch({ type: editingBoardMember ? 'UPDATE_BOARD_MEMBER' : 'ADD_BOARD_MEMBER', payload });
          toast({
              title: editingBoardMember ? "Board Member Updated" : "Board Member Added",
              description: `The board member has been successfully ${editingBoardMember ? 'updated' : 'added'}.`
          });
      }
      closeBoardMemberDialog();
  };

  const handleDeleteBoardMember = (residentId: string) => {
    if (dispatch) {
      dispatch({ type: 'DELETE_BOARD_MEMBER', payload: { residentId } });
      toast({ title: "Board Member Removed", description: "The member has been removed from the board.", variant: 'destructive' });
    }
  };

  const handleDownloadDirectory = () => {
    const header = ["Address", "Name", "Email", "Phone", "Role"];
    const csvRows = [header.join(",")];

    const escapeCsvCell = (cell: string | undefined | null) => {
        if (cell === undefined || cell === null) {
            return '';
        }
        const str = String(cell);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    residents.forEach(resident => {
        resident.members.forEach(member => {
            const row = [
                escapeCsvCell(resident.address),
                escapeCsvCell(member.name),
                escapeCsvCell(member.email),
                escapeCsvCell(member.phone),
                escapeCsvCell(member.role),
            ];
            csvRows.push(row.join(","));
        });
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    if (link.href) {
        URL.revokeObjectURL(link.href);
    }
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "resident_directory.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
        title: "Download Started",
        description: "Your resident directory is downloading as a CSV file.",
    });
};


  const currentRuleData = editingRule || newRule;
  const setCurrentRuleData = (editingRule ? setEditingRule : setNewRule) as React.Dispatch<React.SetStateAction<any>>;

  // Logic for board member dialog
  const isEditingBoardMember = !!editingBoardMember;
  const boardMemberData = isEditingBoardMember ? editingBoardMember : newBoardMember;
  const setBoardMemberData = isEditingBoardMember ? setEditingBoardMember : setNewBoardMember as any;
  const getResidentAddress = (residentId: string) => residents.find(r => r.id === residentId)?.address || 'Unknown Address';

  return (
    <>
        <div className="flex items-center">
            <h1 className="text-lg font-semibold md:text-2xl font-headline">Admin Panel</h1>
        </div>
        <div className="space-y-6">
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
                <Dialog open={!!approvedResident} onOpenChange={(isOpen) => !isOpen && closeApprovalDialog()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Resident Approved!</DialogTitle>
                            <DialogDescription>
                                {approvedResident?.name} has been added to the directory. Send them a welcome email to let them know they can log in.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                            <div className="flex items-center space-x-2">
                                <Input value={approvedResident?.email} readOnly />
                                <Button onClick={copyEmail} size="sm">
                                    <Mail className="mr-2 h-4 w-4" />
                                    Copy Email
                                </Button>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={closeApprovalDialog}>Done</Button>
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
                    {pendingApprovals.length > 0 ? (
                    pendingApprovals.map((approval) => (
                        <TableRow key={approval.id}>
                        <TableCell className="font-medium">{approval.name}</TableCell>
                        <TableCell>{approval.email}</TableCell>
                        <TableCell>
                            <Badge variant="secondary">{approval.address}</Badge>
                        </TableCell>
                        <TableCell>{approval.requestDate}</TableCell>
                        <TableCell className="text-right space-x-2">
                            <Button variant="outline" size="sm" onClick={() => handleDeny(approval.id)}>
                            Deny
                            </Button>
                            <Button size="sm" onClick={() => handleApprove(approval)}>
                            Approve
                            </Button>
                        </TableCell>
                        </TableRow>
                    ))
                    ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                        No pending requests.
                        </TableCell>
                    </TableRow>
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
                    {pendingAlerts.length > 0 ? (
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
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                        No pending alerts.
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
                                    <Label htmlFor="rule-description">Description</Label>
                                    <Textarea id="rule-description" value={currentRuleData.description} onChange={(e) => setCurrentRuleData({ ...currentRuleData, description: e.target.value })} rows={5} />
                                    <p className="text-xs text-muted-foreground">You can use basic HTML for formatting, like &lt;b&gt;bold&lt;/b&gt;, &lt;i&gt;italics&lt;/i&gt;, and &lt;ul&gt;&lt;li&gt;lists&lt;/li&gt;&lt;/ul&gt;.</p>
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
                                <div className="space-y-2">
                                    <Label>PDF Document (Optional)</Label>
                                    { ('pdf' in currentRuleData && currentRuleData.pdf) || ('pdfUrl' in currentRuleData && currentRuleData.pdfUrl) ? (
                                        <div className="flex items-center justify-between p-2 border rounded-md">
                                            <span className="text-sm text-muted-foreground truncate">
                                                {('pdf' in currentRuleData && currentRuleData.pdf) ? (currentRuleData.pdf as File).name : currentRuleData.pdfUrl}
                                            </span>
                                            <Button variant="destructive" size="sm" onClick={() => setCurrentRuleData({...currentRuleData, pdf: null, pdfUrl: undefined})}>Remove</Button>
                                        </div>
                                    ) : (
                                        <Button variant="outline" className="w-full" onClick={() => rulePdfInputRef.current?.click()}>
                                            <FileText className="mr-2 h-4 w-4"/>
                                            Upload PDF
                                        </Button>
                                    )}
                                    <Input type="file" ref={rulePdfInputRef} onChange={handleRulePdfChange} className="hidden" accept=".pdf" />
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
                                <TableHead>Has PDF</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rulesAndTips.length > 0 ? (
                                rulesAndTips.map((rule) => (
                                    <TableRow key={rule.id}>
                                        <TableCell className="font-medium">{rule.title}</TableCell>
                                        <TableCell>{rule.image ? "Yes" : "No"}</TableCell>
                                        <TableCell>{rule.pdfUrl ? "Yes" : "No"}</TableCell>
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
                                                {boardMemberData.residentId ? getResidentAddress(boardMemberData.residentId) : "Select a resident..."}
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[--radix-popover-trigger-width)] p-0">
                                            <Command>
                                                <CommandInput placeholder="Search residents..." />
                                                <CommandList>
                                                <CommandEmpty>No residents found.</CommandEmpty>
                                                <CommandGroup>
                                                    {residents.map((resident) => (
                                                        <CommandItem
                                                            key={resident.id}
                                                            value={resident.id}
                                                            onSelect={(currentValue) => {
                                                                setBoardMemberData({ ...boardMemberData, residentId: currentValue });
                                                                setOpenResidentSelect(false);
                                                            }}
                                                        >
                                                            <Check className={cn("mr-2 h-4 w-4", boardMemberData.residentId === resident.id ? "opacity-100" : "opacity-0")} />
                                                            {resident.address} ({resident.members.map(m => m.name).join(', ')})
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
                            {boardMembers.length > 0 ? (
                                boardMembers.map((member) => (
                                    <TableRow key={member.residentId}>
                                        <TableCell className="font-medium">{member.primaryMember} ({getResidentAddress(member.residentId)})</TableCell>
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
                                                        <AlertDialogAction onClick={() => handleDeleteBoardMember(member.residentId)}>Continue</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">No board members assigned.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Home className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Manage Valid Addresses</CardTitle>
                            <CardDescription>
                            Add or remove addresses available for user registration.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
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
                                {addresses.length > 0 ? (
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

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Users className="w-6 h-6 text-primary" />
                        <div>
                            <CardTitle className="text-xl font-bold font-headline">Directory Management</CardTitle>
                            <CardDescription>
                            Export the resident directory.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Button onClick={handleDownloadDirectory}>
                        <Download className="mr-2 h-4 w-4" />
                        Download Directory as CSV
                    </Button>
                </CardContent>
            </Card>

        </div>
    </>
  );
}

    
