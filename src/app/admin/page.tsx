"use client"

import { useState } from "react";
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
import { pendingApprovals as initialApprovals } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";
import { Shield, ArrowLeft } from "lucide-react";

export default function AdminPage() {
  const [approvals, setApprovals] = useState(initialApprovals);
  const { toast } = useToast();

  const handleApprove = (id: string) => {
    // In a real app, this would be an API call.
    setApprovals(approvals.filter((approval) => approval.id !== id));
    toast({
      title: "User Approved",
      description: "The user now has access to the Neighborhood Hub.",
    });
  };

  const handleDeny = (id: string) => {
    // In a real app, this would be an API call.
    setApprovals(approvals.filter((approval) => approval.id !== id));
    toast({
      title: "User Denied",
      description: "The user's request has been denied.",
      variant: "destructive",
    });
  };


  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-10">
       <div className="max-w-7xl mx-auto">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Hub
        </Link>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary" />
              <div>
                <CardTitle className="text-2xl font-bold font-headline">Admin Panel</CardTitle>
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
                {approvals.length > 0 ? (
                  approvals.map((approval) => (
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
      </div>
    </div>
  );
}
