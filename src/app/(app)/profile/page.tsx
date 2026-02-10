
"use client";

import { useState, useRef, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { User as UserIcon, Mail, Phone } from "lucide-react";
import { useUser, useUserDispatch } from "@/context/user-context";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useFirebase } from "@/firebase";
import { doc, setDoc } from "firebase/firestore";
import { Separator } from "@/components/ui/separator";


function ProfileSkeleton() {
    return (
        <Card className="max-w-2xl mx-auto">
            <CardHeader>
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-full max-w-sm" />
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-20 w-20 rounded-full" />
                    <Skeleton className="h-10 w-32" />
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                </div>
                 <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                </div>
                 <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                </div>
                <Skeleton className="h-10 w-32" />
            </CardContent>
        </Card>
    )
}


export default function ProfilePage() {
  const user = useUser();
  const dispatch = useUserDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { firestore } = useFirebase();

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (user && user.id !== 'anonymous') {
        setName(user.name);
        setEmail(user.email);
        setPhone(user.phone || "");
        setAvatarPreview(user.avatar);
    }
  }, [user]);

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleSaveChanges = () => {
    if (dispatch) {
        dispatch.update_profile({
            name,
            email,
            phone,
            avatar: avatarPreview,
        });
        toast({
            title: "Changes Saved",
            description: "Your profile has been updated successfully.",
        });
    }
  };

  const handleClaimAdmin = async () => {
    if (user && user.id !== 'anonymous' && firestore) {
        const adminRoleRef = doc(firestore, 'roles_admin', user.id);
        const userDocRef = doc(firestore, 'users', user.id);
        try {
            await setDoc(adminRoleRef, { uid: user.id });
            // Also update the role on the user document for UI purposes
            await setDoc(userDocRef, { role: 'admin' }, { merge: true });
            toast({
                title: "Admin Role Claimed",
                description: "You are now an administrator. Please refresh the page to see admin controls.",
            });
        } catch (error: any) {
            toast({
                title: "Error Claiming Admin Role",
                description: error.message || "An unknown error occurred.",
                variant: "destructive",
            });
        }
    }
  };

  if (user.id === 'anonymous') {
    return <ProfileSkeleton />;
  }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">
          My Profile
        </h1>
      </div>
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>
            Update your account's profile information and contact details.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              {avatarPreview && (
                <AvatarImage src={avatarPreview} alt="User avatar" data-ai-hint="person portrait" />
              )}
              <AvatarFallback>{name?.charAt(0)}</AvatarFallback>
            </Avatar>
            <Button variant="outline" onClick={handleButtonClick}>Change Photo</Button>
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handlePhotoChange}
              className="hidden"
              accept="image/*"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="pl-10" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="pl-10" placeholder="Phone number not set" />
            </div>
          </div>
          <Button onClick={handleSaveChanges}>Save Changes</Button>

          {user.email === 'kari.hady13@gmail.com' && (
              <div className="pt-6">
                  <Separator />
                  <div className="space-y-4 pt-6">
                      <div>
                        <h3 className="font-semibold text-lg text-destructive">Admin Recovery</h3>
                        <p className="text-sm text-muted-foreground">This is a temporary tool to fix your account's admin status. Click the button below to claim your administrator role.</p>
                      </div>
                      <Button variant="destructive" onClick={handleClaimAdmin}>Claim Admin Role</Button>
                  </div>
              </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
