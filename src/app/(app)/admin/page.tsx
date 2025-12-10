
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
import { Shield, ArrowLeft, Megaphone, FileText, PlusCircle, Image as ImageIcon, Trash2, Pencil } from "lucide-react";
import { useResidents, useResidentsDispatch } from "@/context/residents-context";
import { Separator } from "@/components/ui/separator";
import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import { WysiwygEditor } from "@/components/ui/wysiwyg-editor";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function AdminPage() {
  const { pendingApprovals, pendingAlerts, rulesAndTips } = useResidents();
  const dispatch = useResidentsDispatch();
  const { toast } = useToast();
  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const initialNewRuleState = {
    title: "",
    description: "",
    image: null as string | null,
    pdf: null as File | null,
  };
  const [newRule, setNewRule] = useState(initialNewRuleState);
  const ruleImageInputRef = useRef<HTMLInputElement>(null);
  const rulePdfInputRef = useRef<HTMLInputElement>(null);

  const handleApprove = (id: string) => {
    if (dispatch) {
      dispatch({ type: 'APPROVE_USER', payload: { id } });
      toast({
        title: "User Approved",
        description: "The user now has access to the Neighborhood Hub.",
      });
    }
  };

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
        setNewRule({...newRule, image: reader.result as string});
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRulePdfChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setNewRule({...newRule, pdf: file});
    }
  };

  const handleCreateRule = () => {
     if (!newRule.title || !newRule.description) {
      toast({
        title: "Missing Information",
        description: "Please fill out title and description.",
        variant: "destructive",
      });
      return;
    }
    if (dispatch) {
      dispatch({ type: 'ADD_RULE', payload: {
        id: `rule-${new Date().getTime()}`,
        title: newRule.title,
        description: newRule.description,
        image: newRule.image,
        pdfUrl: newRule.pdf ? URL.createObjectURL(newRule.pdf) : undefined,
        imageHint: "rule tip",
      }});
      toast({
        title: "Rule Added",
        description: "The new rule or tip has been published.",
      });
      setRuleDialogOpen(false);
      setNewRule(initialNewRuleState);
    }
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
                            <Button size="sm" onClick={() => handleApprove(approval.id)}>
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
                         <Dialog open={ruleDialogOpen} onOpenChange={setRuleDialogOpen}>
                            <DialogTrigger asChild>
                                <Button>
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add Rule/Tip
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-2xl">
                                <DialogHeader>
                                <DialogTitle>Add New Rule or Tip</DialogTitle>
                                <DialogDescription>
                                    Fill out the details below to add a new entry.
                                </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="rule-title">Title</Label>
                                    <Input id="rule-title" value={newRule.title} onChange={(e) => setNewRule({ ...newRule, title: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="rule-description">Description</Label>
                                    <WysiwygEditor value={newRule.description} onChange={(value) => setNewRule({ ...newRule, description: value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Image (Optional)</Label>
                                    {newRule.image ? (
                                        <div className="relative aspect-video w-full">
                                            <Image src={newRule.image} alt="Rule preview" fill className="rounded-md object-cover"/>
                                            <Button variant="destructive" size="sm" className="absolute top-2 right-2" onClick={() => setNewRule({...newRule, image: null})}>Remove</Button>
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
                                    {newRule.pdf ? (
                                         <div className="flex items-center justify-between p-2 border rounded-md">
                                            <span className="text-sm text-muted-foreground truncate">{newRule.pdf.name}</span>
                                            <Button variant="destructive" size="sm" onClick={() => setNewRule({...newRule, pdf: null})}>Remove</Button>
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
                                <Button type="button" variant="outline" onClick={() => { setRuleDialogOpen(false); setNewRule(initialNewRuleState)}}>Cancel</Button>
                                <Button type="submit" onClick={handleCreateRule}>Add Rule</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardHeader>
                <CardContent>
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
                                            <Button variant="outline" size="sm">
                                                <Pencil className="mr-2 h-4 w-4" />
                                                Edit
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="sm">
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Delete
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
        </div>
    </>
  );
}

    