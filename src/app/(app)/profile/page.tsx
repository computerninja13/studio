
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
import { useToast } from "@/hooks/use-toast";
import { useUser, useAuth } from "@/firebase";
import { updateProfile, updateEmail, reauthenticateWithCredential, EmailAuthProvider } from "firebase/auth";

export default function ProfilePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { user } = useUser();
  const auth = useAuth();

  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.photoURL || null);
  const [name, setName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phoneNumber || "");

  useEffect(() => {
    if (user) {
        setAvatarPreview(user.photoURL || null);
        setName(user.displayName || "");
        setEmail(user.email || "");
        setPhone(user.phoneNumber || "");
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

  const handleSaveChanges = async () => {
    if (!user) {
        toast({ title: "Not Authenticated", description: "You must be logged in to save changes.", variant: "destructive" });
        return;
    }
    
    try {
        // Update profile (name, photo)
        await updateProfile(user, {
            displayName: name,
            photoURL: avatarPreview,
        });

        // Update email if it has changed
        if (email !== user.email) {
            // Re-authentication might be required for security-sensitive operations like changing an email.
            // This is a simplified example. A real app would prompt for the user's current password.
            await updateEmail(user, email);
        }

        // Note: Updating phone number with Firebase Auth requires a more complex verification flow
        // which is not fully implemented here. We'll update it in the display for now.
        // In a real app, you'd use something like `updatePhoneNumber`.
        
        toast({
            title: "Changes Saved",
            description: "Your profile has been updated successfully.",
        });
    } catch (error: any) {
        let description = "An unknown error occurred.";
        if (error.code === 'auth/requires-recent-login') {
            description = "This action requires you to have recently signed in. Please log out and log back in to continue.";
        }
        toast({
            title: "Update Failed",
            description: description,
            variant: "destructive",
        });
    }
  };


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
              <AvatarFallback>{name.charAt(0)}</AvatarFallback>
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
        </CardContent>
      </Card>
    </>
  );
}
