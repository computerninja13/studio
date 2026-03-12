
'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useUser } from '@/context/user-context';
import { useFirebase, useMemoFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, where, addDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { Folder, File as FileIcon, Upload, Plus, Home, ChevronRight, Download, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { type LegacyDocument } from '@/context/residents-context';

function formatBytes(bytes: number, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function LegacyPageSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">Legacy Documents</h1>
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-36" />
                    <Skeleton className="h-10 w-36" />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/4" />
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead><Skeleton className="h-5 w-24" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-16" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-16" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-24" /></TableHead>
                                <TableHead className="w-[100px] text-right" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

function LegacyPageContents() {
    const { user } = useUser();
    const { firestore, firebaseApp } = useFirebase();
    const storage = useMemo(() => firebaseApp ? getStorage(firebaseApp) : null, [firebaseApp]);
    const { toast } = useToast();

    const [currentPath, setCurrentPath] = useState('/');
    const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [isUploadFileOpen, setIsUploadFileOpen] = useState(false);
    const [fileToUpload, setFileToUpload] = useState<File | null>(null);
    const [fileTitle, setFileTitle] = useState('');
    const [itemToDelete, setItemToDelete] = useState<LegacyDocument | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const legacyDocsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'legacyDocuments'), where('path', '==', currentPath));
    }, [firestore, currentPath]);

    const { data: rawItems, isLoading: isDocsLoading } = useCollection<LegacyDocument>(legacyDocsQuery);

    const items = useMemo(() => {
        if (!rawItems) return [];
        return rawItems.sort((a, b) => {
            if (a.type === 'folder' && b.type === 'file') return -1;
            if (a.type === 'file' && b.type === 'folder') return 1;
            return a.name.localeCompare(b.name);
        });
    }, [rawItems]);

    const breadcrumbs = useMemo(() => {
        const pathParts = currentPath.split('/').filter(Boolean);
        const crumbs = [{ name: 'Home', path: '/' }];
        let currentCrumbPath = '/';
        pathParts.forEach(part => {
            currentCrumbPath += `${part}/`;
            crumbs.push({ name: part, path: currentCrumbPath });
        });
        return crumbs;
    }, [currentPath]);

    const handleCreateFolder = async () => {
        if (!newFolderName.trim() || !firestore) return;
        setIsSubmitting(true);
        try {
            await addDoc(collection(firestore, 'legacyDocuments'), {
                name: newFolderName.trim(),
                type: 'folder',
                path: currentPath,
                createdAt: serverTimestamp(),
            });
            toast({ title: "Folder Created", description: `Folder "${newFolderName.trim()}" has been created.` });
            closeCreateFolderDialog();
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "Could not create folder.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const closeCreateFolderDialog = () => {
        setIsCreateFolderOpen(false);
        setNewFolderName('');
    }

    const handleFileUpload = async () => {
        if (!fileToUpload || !storage || !firestore) return;
        setIsSubmitting(true);
        const filePath = `legacy${currentPath}${fileToUpload.name}`;
        const fileStorageRef = storageRef(storage, filePath);
        try {
            const uploadResult = await uploadBytes(fileStorageRef, fileToUpload);
            const downloadUrl = await getDownloadURL(uploadResult.ref);

            const docPayload: Partial<LegacyDocument> & { createdAt: any, name: string, type: 'file', path: string, downloadUrl: string, storagePath: string, fileType?: string, size?: number } = {
                name: fileToUpload.name,
                type: 'file',
                path: currentPath,
                downloadUrl,
                storagePath: filePath,
                fileType: fileToUpload.type,
                size: fileToUpload.size,
                createdAt: serverTimestamp(),
            };
    
            if (fileTitle.trim()) {
                docPayload.title = fileTitle.trim();
            }

            await addDoc(collection(firestore, 'legacyDocuments'), docPayload);

            toast({ title: "File Uploaded", description: `File "${fileToUpload.name}" has been uploaded.` });
            closeUploadFileDialog();
        } catch (error) {
            console.error(error);
            toast({ title: "Upload Failed", description: "Could not upload the file.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const closeUploadFileDialog = () => {
        setIsUploadFileOpen(false);
        setFileToUpload(null);
        setFileTitle('');
    }
    
    const handleDeleteItem = async () => {
        if (!itemToDelete || !firestore) return;
        
        try {
            if (itemToDelete.type === 'file' && itemToDelete.storagePath && storage) {
                const fileRef = storageRef(storage, itemToDelete.storagePath);
                await deleteObject(fileRef);
            }
            await deleteDoc(doc(firestore, 'legacyDocuments', itemToDelete.id));

            toast({ title: "Item Deleted", variant: "destructive" });
            setItemToDelete(null);
        } catch (error) {
            console.error("Deletion Error:", error);
            toast({ title: "Deletion Failed", description: "Could not delete the item.", variant: "destructive" });
        }
    }
    
    if (isDocsLoading) {
      return <LegacyPageSkeleton />
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl font-headline">Legacy Documents</h1>
                {user?.role === 'admin' && (
                    <div className="flex gap-2">
                        <Button onClick={() => setIsCreateFolderOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Folder</Button>
                        <Button onClick={() => setIsUploadFileOpen(true)}><Upload className="mr-2 h-4 w-4" /> Upload File</Button>
                    </div>
                )}
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {breadcrumbs.map((crumb, index) => (
                            <React.Fragment key={crumb.path}>
                                {index > 0 && <ChevronRight className="h-4 w-4" />}
                                <button onClick={() => setCurrentPath(crumb.path)} className="hover:underline disabled:hover:no-underline disabled:cursor-text" disabled={index === breadcrumbs.length - 1}>
                                    {crumb.name === "Home" ? <Home className="h-4 w-4" /> : crumb.name}
                                </button>
                            </React.Fragment>
                        ))}
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Size</TableHead>
                                <TableHead>Date Added</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.length > 0 ? (
                                items.map(item => (
                                    <TableRow key={item.id} onDoubleClick={() => item.type === 'folder' && setCurrentPath(`${item.path}${item.name}/`)} className={item.type === 'folder' ? 'cursor-pointer' : ''}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                {item.type === 'folder' ? <Folder className="h-5 w-5 text-primary" /> : <FileIcon className="h-5 w-5 text-muted-foreground" />}
                                                <div className="grid">
                                                    <span className="font-semibold">{item.title || item.name}</span>
                                                    {item.type === 'file' && item.title && (
                                                        <span className="text-xs text-muted-foreground">{item.name}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>{item.fileType || item.type}</TableCell>
                                        <TableCell>{item.size ? formatBytes(item.size) : '--'}</TableCell>
                                        <TableCell>{item.createdAt ? format(item.createdAt.toDate(), 'PP') : 'N/A'}</TableCell>
                                        <TableCell className="text-right">
                                            {item.type === 'file' && item.downloadUrl && (
                                                <Button asChild variant="ghost" size="icon">
                                                    <a href={item.downloadUrl} target="_blank" rel="noopener noreferrer" download={item.name}>
                                                        <Download className="h-4 w-4" />
                                                    </a>
                                                </Button>
                                            )}
                                            {user?.role === 'admin' && (
                                                <Button variant="ghost" size="icon" onClick={() => setItemToDelete(item)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">This folder is empty.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Create Folder Dialog */}
            <Dialog open={isCreateFolderOpen} onOpenChange={setIsCreateFolderOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Create New Folder</DialogTitle></DialogHeader>
                    <div className="py-4"><Label htmlFor="folder-name">Folder Name</Label><Input id="folder-name" value={newFolderName} onChange={e => setNewFolderName(e.target.value)} /></div>
                    <DialogFooter><Button variant="outline" onClick={closeCreateFolderDialog}>Cancel</Button><Button onClick={handleCreateFolder} disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create</Button></DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Upload File Dialog */}
            <Dialog open={isUploadFileOpen} onOpenChange={setIsUploadFileOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Upload File</DialogTitle><DialogDescription>Select a file to upload to the current folder: {currentPath}</DialogDescription></DialogHeader>
                    <div className="py-4 space-y-4">
                        <div>
                            <Label htmlFor="file-title">Display Name (Optional)</Label>
                            <Input id="file-title" value={fileTitle} onChange={(e) => setFileTitle(e.target.value)} placeholder="e.g., January 2005 Meeting Minutes" />
                        </div>
                        <div>
                            <Label>File</Label>
                            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full">
                                <Upload className="mr-2 h-4 w-4"/> {fileToUpload ? `Selected: ${fileToUpload.name}` : 'Choose File'}
                            </Button>
                            <Input type="file" ref={fileInputRef} onChange={(e) => setFileToUpload(e.target.files?.[0] || null)} className="hidden" />
                        </div>
                    </div>
                    <DialogFooter><Button variant="outline" onClick={closeUploadFileDialog}>Cancel</Button><Button onClick={handleFileUpload} disabled={!fileToUpload || isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Upload</Button></DialogFooter>
                </DialogContent>
            </Dialog>

             {/* Delete Confirmation Dialog */}
            <AlertDialog open={!!itemToDelete} onOpenChange={() => setItemToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete "{itemToDelete?.name}". This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDeleteItem}>Delete</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}


export default function LegacyPage() {
    const { isLoading: isUserLoading } = useUser();

    if (isUserLoading) {
        return <LegacyPageSkeleton />;
    }
    
    return <LegacyPageContents />;
}
