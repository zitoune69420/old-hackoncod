"use client";

import React, { useState, useMemo, useEffect } from "react";
import { ShopAccount } from "@/types/shop";
import { Skeleton } from "@/components/ui/skeleton";
import { useCsrfToken } from "@/hooks/use-csrf";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";
import { useTranslations } from "@/hooks/use-translations";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const CURRENCIES = ['EUR', 'USD', 'GBP'];

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

// Fonctions d'API
const addShopAccount = async (account: Omit<ShopAccount, 'id' | 'created_at' | 'updated_at' | 'prices'>, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch('/api/admin/shop/accounts', {
    method: 'POST',
    headers,
    body: JSON.stringify(account)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to add account' }));
    throw new Error(errorData.error || 'Failed to add account');
  }
  return response.json();
};

const updateShopAccount = async (id: string, account: Partial<ShopAccount>, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch('/api/admin/shop/accounts', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id, ...account })
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to update account' }));
    throw new Error(errorData.error || 'Failed to update account');
  }
  return response.json();
};

const deleteShopAccount = async (id: string, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch(`/api/admin/shop/accounts?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to delete account' }));
    throw new Error(errorData.error || 'Failed to delete account');
  }
  return response.json();
};

interface AdminShopAccountsClientProps {
  session: any;
  initialAccounts: ShopAccount[];
}

export const AdminShopAccountsClient: React.FC<AdminShopAccountsClientProps> = ({ session, initialAccounts }) => {
  const { token: csrfToken, loading: csrfLoading } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<ShopAccount>();
  const t = useTranslations("adminShop.accounts");
  const [accounts, setAccounts] = useState<ShopAccount[]>(initialAccounts);
  const [loading, setLoading] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<ShopAccount | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [account, setAccount] = useState<Omit<ShopAccount, 'id' | 'created_at' | 'updated_at'>>({
    slug: '',
    name: '',
    description: null,
    image: null,
    games: null,
    region: null,
    login: null,
    email: null,
    password: null,
    two_fa: false,
    level: null,
    is_ranked: false,
    last_activity: null,
    price: 0,
    currency: 'EUR',
    requires_chat: false,
    revolut: null,
    paypal: null,
    created_by: null,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteOldFile, setConfirmDeleteOldFile] = useState(false);

  const filteredAccounts = useMemo(() => {
    return accounts.filter(account =>
      account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.slug.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [accounts, searchTerm]);

  const paginatedAccounts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredAccounts.slice(start, start + itemsPerPage);
  }, [filteredAccounts, currentPage]);

  const handleDelete = (id: string) => {
    const accountToDelete = accounts.find((a) => a.id === id);
    if (!accountToDelete) return;
    
    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }

    deleteWithRollback({
      item: accountToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteShopAccount(itemId as string, csrfToken);
        setAccounts((prev) => prev.filter((a) => a.id !== itemId));
      },
      onRestore: (item) => {
        setAccounts((prev) => {
          const exists = prev.some((a) => a.id === item.id);
          if (!exists) return [...prev, item];
          return prev;
        });
      },
      successMessage: t("accountDeleted") || "Compte supprimé",
      cancelMessage: t("deletionCancelled") || "Suppression annulée",
      countdownSeconds: 5,
    });
  };

  const handleAdd = async () => {
    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }
    
    try {
      setLoading(true);
      
      // Upload de l'image si un fichier est sélectionné
      let imagePath = account.image;
      if (imageFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/accounts/image', {
          method: 'POST',
          headers: {
            'x-csrf-token': csrfToken
          },
          body: formData
        });
        
        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({ error: 'Failed to upload image' }));
          throw new Error(errorData.error || 'Échec de l\'upload de l\'image');
        }
        
        const uploadData = await uploadResponse.json();
        imagePath = uploadData.imagePath;
        setUploadingImage(false);
      }
      
      // Générer le slug depuis le nom si non fourni
      const slug = account.slug || account.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      
      const response = await fetch('/api/admin/shop/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken
        },
        body: JSON.stringify({ ...account, slug, image: imagePath })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to add service' }));
        throw new Error(errorData.error || 'Failed to add service');
      }

      toast.success(t("accountAdded") || "Compte ajouté");
      setIsAddOpen(false);
      setAccount({
        slug: '',
        name: '',
        description: null,
        image: null,
        games: null,
        region: null,
        login: null,
        email: null,
        password: null,
        two_fa: false,
        level: null,
        is_ranked: false,
        last_activity: null,
        price: 0,
        currency: 'EUR',
        requires_chat: false,
        revolut: null,
        paypal: null,
        created_by: null,
      });
      setImageFile(null);
      setImagePreview(null);
      // Recharger la liste
      const listResponse = await fetch('/api/admin/shop/accounts');
      const listData = await listResponse.json();
      setAccounts(listData.accounts || []);
    } catch (error: any) {
      toast.error(error.message || t("errorAdding") || "Erreur lors de l'ajout");
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedAccount) return;
    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }
    
    // Vérifier la confirmation si on modifie un fichier existant
    if (imageFile && selectedAccount.image && !confirmDeleteOldFile) {
      toast.error("Veuillez confirmer la suppression de l'ancien fichier");
      return;
    }
    
    try {
      setLoading(true);
      
      // Sauvegarder l'ancien chemin de l'image avant modification
      const oldImagePath = selectedAccount.image;
      
      // Upload de l'image si un nouveau fichier est sélectionné
      let imagePath = account.image;
      if (imageFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/accounts/image', {
          method: 'POST',
          headers: {
            'x-csrf-token': csrfToken
          },
          body: formData
        });
        
        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({ error: 'Failed to upload image' }));
          throw new Error(errorData.error || 'Échec de l\'upload de l\'image');
        }
        
        const uploadData = await uploadResponse.json();
        imagePath = uploadData.imagePath;
        setUploadingImage(false);
      }
      
      // Générer le slug depuis le nom si non fourni
      const slug = account.slug || account.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      
      await updateShopAccount(selectedAccount.id, { ...account, slug, image: imagePath }, csrfToken);

      // Supprimer l'ancien fichier si un nouveau fichier a été uploadé et qu'il y avait un ancien fichier
      if (imageFile && oldImagePath && oldImagePath !== imagePath) {
        try {
          const deleteResponse = await fetch(`/api/admin/shop/accounts/image?path=${encodeURIComponent(oldImagePath)}`, {
            method: 'DELETE',
            headers: {
              'x-csrf-token': csrfToken
            }
          });
          
          if (!deleteResponse.ok) {
            console.error('Erreur lors de la suppression de l\'ancien fichier');
            // On continue quand même car la mise à jour a réussi
          }
        } catch (deleteError) {
          console.error('Erreur lors de la suppression de l\'ancien fichier:', deleteError);
          // On continue quand même car la mise à jour a réussi
        }
      }

      toast.success(t("accountUpdated") || "Compte modifié");
      setIsEditOpen(false);
      setSelectedAccount(null);
      setImageFile(null);
      setImagePreview(null);
      setConfirmDeleteOldFile(false);
      // Recharger la liste
      const response = await fetch('/api/admin/shop/accounts');
      const data = await response.json();
      setAccounts(data.accounts || []);
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la modification");
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const openEdit = async (account: ShopAccount) => {
    setSelectedAccount(account);
    setAccount({
      slug: account.slug,
      name: account.name,
      description: account.description,
      image: account.image,
      games: account.games,
      region: account.region,
      login: account.login,
      email: account.email,
      password: account.password,
      two_fa: account.two_fa,
      level: account.level,
      is_ranked: account.is_ranked,
      last_activity: account.last_activity,
      price: account.price,
      currency: account.currency || 'EUR',
      requires_chat: account.requires_chat,
      revolut: account.revolut,
      paypal: account.paypal, 
      created_by: account.created_by,
    });
    
    // Réinitialiser l'image
    setImageFile(null);
    setImagePreview(null);
    setConfirmDeleteOldFile(false);
    
    setIsEditOpen(true);
  };

  const totalPages = Math.ceil(filteredAccounts.length / itemsPerPage);

  return (
    <>
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
      <div className="flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("addAccount")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("addAccountTitle")}</DialogTitle>
                <DialogDescription>
                  {t("addAccountDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="pb-2 block">{t("slugRequired")}</Label>
                  <Input value={account.slug} onChange={(e) => setAccount({ ...account, slug: e.target.value })} />
                </div>
                <div>
                  <Label className="pb-2 block">{t("name")}</Label>
                  <Input value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
                </div>
                <div>
                  <Label className="pb-2 block">{t("description")}</Label>
                  <Textarea value={account.description || ''} onChange={(e) => setAccount({ ...account, description: e.target.value || null })} />
                </div>
                <div>
                  <Label className="pb-2 block">{t("image")}</Label>
                  <Input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImageFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setImagePreview(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="cursor-pointer"
                  />
                  {imagePreview && (
                    <div className="mt-2">
                      <img src={imagePreview} alt="Aperçu" className="w-32 h-32 object-cover rounded-md border" />
                    </div>
                  )}
                  {account.image && !imagePreview && (
                    <div className="mt-2">
                      <p className="text-sm text-muted-foreground">{t("currentImage")}: {account.image}</p>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="pb-2 block">{t("games")}</Label>
                    <Input value={account.games || ''} onChange={(e) => setAccount({ ...account, games: e.target.value || null })} placeholder={t("gamesPlaceholder")} />
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("region")}</Label>
                    <Input value={account.region || ''} onChange={(e) => setAccount({ ...account, region: e.target.value || null })} placeholder={t("regionPlaceholder")} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="pb-2 block">{t("login")}</Label>
                    <Input value={account.login || ''} onChange={(e) => setAccount({ ...account, login: e.target.value || null })} />
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("email")}</Label>
                    <Input type="email" value={account.email || ''} onChange={(e) => setAccount({ ...account, email: e.target.value || null })} />
                  </div>
                </div>
                <div>
                  <Label className="pb-2 block">{t("password")}</Label>
                  <Input type="password" value={account.password || ''} onChange={(e) => setAccount({ ...account, password: e.target.value || null })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="pb-2 block">{t("level")}</Label>
                    <Input type="number" value={account.level || ''} onChange={(e) => setAccount({ ...account, level: e.target.value ? parseInt(e.target.value) : null })} />
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("lastActivity")}</Label>
                    <Input type="date" value={account.last_activity || ''} onChange={(e) => setAccount({ ...account, last_activity: e.target.value || null })} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="pb-2 block">{t("priceRequired")}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={account.price || ''}
                      onChange={(e) => setAccount({ ...account, price: parseFloat(e.target.value) || 0 })}
                      placeholder={t("pricePlaceholder")}
                    />
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("currency")}</Label>
                    <Select
                      value={account.currency || 'EUR'}
                      onValueChange={(value) => setAccount({ ...account, currency: value })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("selectCurrency")} />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((currency) => (
                          <SelectItem key={currency} value={currency}>
                            {currency}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={account.two_fa} onCheckedChange={(checked) => setAccount({ ...account, two_fa: !!checked })} />
                    <Label>{t("twoFA")}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={account.is_ranked} onCheckedChange={(checked) => setAccount({ ...account, is_ranked: !!checked })} />
                    <Label>{t("isRanked")}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={account.requires_chat} onCheckedChange={(checked) => setAccount({ ...account, requires_chat: !!checked })} />
                    <Label>{t("requiresChat")}</Label>
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4 mt-4">
                  <div>
                    <Label className="pb-2 block">{t("paypalInstructions")}</Label>
                    <Textarea 
                      value={account.paypal || ''} 
                      onChange={(e) => setAccount({ ...account, paypal: e.target.value || null })} 
                      placeholder={t("paypalInstructionsPlaceholder")}
                      rows={4}
                    />
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("revolutInstructions")}</Label>
                    <Textarea 
                      value={account.revolut || ''} 
                      onChange={(e) => setAccount({ ...account, revolut: e.target.value || null })} 
                      placeholder={t("revolutInstructionsPlaceholder")}
                      rows={4}
                    />
                  </div>
                </div>

                <Button onClick={handleAdd} disabled={loading || uploadingImage || csrfLoading || !csrfToken || !account.slug?.trim() || !account.name?.trim()}>
                  {loading || uploadingImage || csrfLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {uploadingImage ? t("upload") : t("adding")}
                    </>
                  ) : (
                    t("add")
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

      </div>

      <div>
        <Input
          placeholder={t("search")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm mb-4"
        />
      </div>

      {loading && !paginatedAccounts.length ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("tableHeaders.slug")}</TableHead>
                <TableHead>{t("tableHeaders.name")}</TableHead>
                <TableHead>{t("tableHeaders.price")}</TableHead>
                <TableHead>{t("tableHeaders.region")}</TableHead>
                <TableHead>{t("tableHeaders.level")}</TableHead>
                <TableHead>{t("tableHeaders.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedAccounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell>{account.slug}</TableCell>
                  <TableCell>{account.name}</TableCell>
                  <TableCell>{account.price} {account.currency || 'EUR'}</TableCell>
                  <TableCell>{account.region || '-'}</TableCell>
                  <TableCell>{account.level || '-'}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(account)}>{t("edit")}</Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(account.id)}>{t("delete")}</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

            {totalPages > 1 && (
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  {[...Array(totalPages)].map((_, i) => (
                    <PaginationItem key={i + 1}>
                      <PaginationLink
                        onClick={() => setCurrentPage(i + 1)}
                        isActive={currentPage === i + 1}
                        className="cursor-pointer"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </>
        )}
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("editAccount")}</DialogTitle>
            <DialogDescription>
              {t("editAccountDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="pb-2 block">{t("slugRequired")}</Label>
              <Input value={account.slug} onChange={(e) => setAccount({ ...account, slug: e.target.value })} />
            </div>
            <div>
              <Label className="pb-2 block">{t("name")}</Label>
              <Input value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
            </div>
            <div>
              <Label className="pb-2 block">{t("description")}</Label>
              <Textarea value={account.description || ''} onChange={(e) => setAccount({ ...account, description: e.target.value || null })} />
            </div>
            <div>
              <Label className="pb-2 block">{t("image")}</Label>
              <Input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setImageFile(file);
                    setConfirmDeleteOldFile(false); // Réinitialiser la confirmation quand on change de fichier
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setImagePreview(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="cursor-pointer"
              />
              {imagePreview && (
                <div className="mt-2">
                  <img src={imagePreview as string} alt="Aperçu" className="w-32 h-32 object-cover rounded-md border" />
                </div>
              )}
              {account.image && !imagePreview && (
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground">{t("currentImage")}: {account.image}</p>
                </div>
              )}
              {imageFile && selectedAccount?.image && (
                <div className="mt-3 flex items-start space-x-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                  <Checkbox
                    id="confirm-delete-file"
                    checked={confirmDeleteOldFile}
                    onCheckedChange={(checked) => setConfirmDeleteOldFile(!!checked)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="confirm-delete-file" className="text-sm cursor-pointer">
                    {t("confirmDeleteOldFile")}
                  </Label>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="pb-2 block">{t("games")}</Label>
                <Input value={account.games || ''} onChange={(e) => setAccount({ ...account, games: e.target.value || null })} placeholder={t("gamesPlaceholder")} />
              </div>
              <div>
                <Label className="pb-2 block">{t("region")}</Label>
                <Input value={account.region || ''} onChange={(e) => setAccount({ ...account, region: e.target.value || null })} placeholder={t("regionPlaceholder")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="pb-2 block">{t("login")}</Label>
                <Input value={account.login || ''} onChange={(e) => setAccount({ ...account, login: e.target.value || null })} />
              </div>
              <div>
                <Label className="pb-2 block">{t("email")}</Label>
                <Input type="email" value={account.email || ''} onChange={(e) => setAccount({ ...account, email: e.target.value || null })} />
              </div>
            </div>
            <div>
              <Label className="pb-2 block">{t("password")}</Label>
              <Input type="password" value={account.password || ''} onChange={(e) => setAccount({ ...account, password: e.target.value || null })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="pb-2 block">{t("level")}</Label>
                <Input type="number" value={account.level || ''} onChange={(e) => setAccount({ ...account, level: e.target.value ? parseInt(e.target.value) : null })} />
              </div>
              <div>
                <Label className="pb-2 block">{t("lastActivity")}</Label>
                <Input type="date" value={account.last_activity || ''} onChange={(e) => setAccount({ ...account, last_activity: e.target.value || null })} />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="pb-2 block">{t("priceRequired")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={account.price || ''}
                  onChange={(e) => setAccount({ ...account, price: parseFloat(e.target.value) || 0 })}
                  placeholder={t("pricePlaceholder")}
                />
              </div>
              <div>
                <Label className="pb-2 block">{t("currency")}</Label>
                <Select
                  value={account.currency || 'EUR'}
                  onValueChange={(value) => setAccount({ ...account, currency: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("selectCurrency")} />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((currency) => (
                      <SelectItem key={currency} value={currency}>
                        {currency}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="flex gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox checked={account.two_fa} onCheckedChange={(checked) => setAccount({ ...account, two_fa: !!checked })} />
                <Label>{t("twoFA")}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={account.is_ranked} onCheckedChange={(checked) => setAccount({ ...account, is_ranked: !!checked })} />
                <Label>{t("isRanked")}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={account.requires_chat} onCheckedChange={(checked) => setAccount({ ...account, requires_chat: !!checked })} />
                <Label>{t("requiresChat")}</Label>
              </div>
            </div>

            <div className="space-y-4 border-t pt-4 mt-4">
              <div>
                <Label className="pb-2 block">Instructions PayPal</Label>
                <Textarea 
                  value={account.paypal || ''} 
                  onChange={(e) => setAccount({ ...account, paypal: e.target.value || null })} 
                  placeholder="Texte à afficher dans la popup de paiement pour PayPal"
                  rows={4}
                />
              </div>
              <div>
                <Label className="pb-2 block">Instructions Revolut</Label>
                <Textarea 
                  value={account.revolut || ''} 
                  onChange={(e) => setAccount({ ...account, revolut: e.target.value || null })} 
                  placeholder="Texte à afficher dans la popup de paiement pour Revolut"
                  rows={4}
                />
              </div>
            </div>

            <Button 
              onClick={handleEdit} 
              disabled={
                loading || 
                uploadingImage || 
                csrfLoading || 
                !csrfToken || 
                !account.slug?.trim() || 
                !account.name?.trim() ||
                (imageFile && selectedAccount?.image ? !confirmDeleteOldFile : false)
              }
            >
              {loading || uploadingImage || csrfLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {uploadingImage ? t("upload") : t("saving")}
                </>
              ) : (
                t("save")
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      </>
  );
};

