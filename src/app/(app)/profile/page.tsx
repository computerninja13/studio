
"use client";

import { useState, useRef, useEffect, useMemo } from "react";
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
import { User as UserIcon, Mail, Phone, Loader2 } from "lucide-react";
import { useUser, useUserDispatch } from "@/context/user-context";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useFirebase } from "@/firebase";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";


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
  const { user, isLoading } = useUser();
  const dispatch = useUserDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { firebaseApp } = useFirebase();
  const storage = useMemo(() => firebaseApp ? getStorage(firebaseApp) : null, [firebaseApp]);

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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
      setAvatarFile(file);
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
    if (!dispatch || !user || !storage) {
        toast({ title: "Error", description: "Could not save changes. Service not ready.", variant: "destructive"});
        return;
    }

    setIsSaving(true);
    let newAvatarUrl = user.avatar; // Start with the existing avatar URL

    try {
        // If a new file was selected, upload it to Storage
        if (avatarFile) {
            const avatarStoragePath = `avatars/${user.id}/${avatarFile.name}`;
            const avatarStorageReference = storageRef(storage, avatarStoragePath);
            await uploadBytes(avatarStorageReference, avatarFile);
            newAvatarUrl = await getDownloadURL(avatarStorageReference);
        }

        // Dispatch the update with the new URL (or the old one if no file was changed)
        dispatch.updateProfile({
            name,
            email,
            phone,
            avatar: newAvatarUrl,
        });

        toast({
            title: "Changes Saved",
            description: "Your profile has been updated successfully.",
        });

    } catch(error) {
        console.error("Error saving profile:", error);
        toast({ title: "Save Failed", description: "There was an error saving your profile.", variant: "destructive" });
    } finally {
        setIsSaving(false);
        setAvatarFile(null); // Reset the file state
    }
  };

  if (isLoading || !user) {
    return (
        <>
         <div className="flex items-center">
            <h1 className="text-lg font-semibold md:text-2xl font-headline">
              My Profile
            </h1>
          </div>
          <ProfileSkeleton />
        </>
    );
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
          <Button onClick={handleSaveChanges} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
