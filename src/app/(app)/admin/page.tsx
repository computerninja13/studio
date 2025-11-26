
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
import { Shield, ArrowLeft, Megaphone } from "lucide-react";
import { useResidents, useResidentsDispatch } from "@/context/residents-context";
import { Separator } from "@/components/ui/separator";

export default function AdminPage() {
  const { pendingApprovals, pendingAlerts } = useResidents();
  const dispatch = useResidentsDispatch();
  const { toast } = useToast();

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
        </div>
    </>
  );
}
