"use client";

import React, { useState, useMemo, useEffect } from "react";
import { ShopCheat, CheatPrice } from "@/types/shop";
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
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const PLATFORMS = ['PC', 'Xbox', 'PlayStation', 'Nintendo Switch', 'Mobile'];
const STATUSES = ['Undetected', 'Detected', 'Working', 'Not Working', 'Unknown'];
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
const addShopCheat = async (cheat: Omit<ShopCheat, 'id' | 'created_at' | 'updated_at'>, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch('/api/admin/shop/cheats', {
    method: 'POST',
    headers,
    body: JSON.stringify(cheat)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to add cheat' }));
    throw new Error(errorData.error || 'Failed to add cheat');
  }
  return response.json();
};

const updateShopCheat = async (id: string, cheat: Partial<ShopCheat>, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch('/api/admin/shop/cheats', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id, ...cheat })
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to update cheat' }));
    throw new Error(errorData.error || 'Failed to update cheat');
  }
  return response.json();
};

const deleteShopCheat = async (id: string, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch(`/api/admin/shop/cheats?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to delete cheat' }));
    throw new Error(errorData.error || 'Failed to delete cheat');
  }
  return response.json();
};

interface AdminShopCheatsClientProps {
  session: any;
  initialCheats: ShopCheat[];
}

export const AdminShopCheatsClient: React.FC<AdminShopCheatsClientProps> = ({ session, initialCheats }) => {
  const { token: csrfToken, loading: csrfLoading } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<ShopCheat>();
  const t = useTranslations("adminShop.cheats");
  const [cheats, setCheats] = useState<ShopCheat[]>(initialCheats);
  const [loading, setLoading] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedCheat, setSelectedCheat] = useState<ShopCheat | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [games, setGames] = useState<{ id: string; title: string }[]>([]);
  const itemsPerPage = 10;
  
  // Vérifier que le token CSRF est chargé
  useEffect(() => {
    if (!csrfLoading && !csrfToken) {
      // do nothing
    }
  }, [csrfToken, csrfLoading]);

  // Charger la liste des jeux depuis l'API
  useEffect(() => {
    const loadGames = async () => {
      try {
        const response = await fetch('/api/games/all');
        if (response.ok) {
          const data = await response.json();
          setGames(data.games || []);
        }
      } catch (error) {
        console.error('Error loading games:', error);
      }
    };
    loadGames();
  }, []);

  const [cheat, setCheat] = useState<Omit<ShopCheat, 'id' | 'created_at' | 'updated_at' | 'prices'>>({
    slug: '',
    name: '',
    description: null,
    game: null,
    platform: 'PC',
    status: 'Undetected',
    image: null,
    requires_spoofer: false,
    requires_chat: false,
    is_active: true,
    revolut: null,
    paypal: null,
    created_by: null,
  });
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteOldFile, setConfirmDeleteOldFile] = useState(false);

  // État pour gérer les prix
  const [prices, setPrices] = useState<{
    day: { price: number; currency: string; enabled: boolean };
    week: { price: number; currency: string; enabled: boolean };
    month: { price: number; currency: string; enabled: boolean };
    lifetime: { price: number; currency: string; enabled: boolean };
  }>({
    day: { price: 0, currency: 'EUR', enabled: false },
    week: { price: 0, currency: 'EUR', enabled: false },
    month: { price: 0, currency: 'EUR', enabled: false },
    lifetime: { price: 0, currency: 'EUR', enabled: false },
  });

  const filteredCheats = useMemo(() => {
    return cheats.filter(cheat =>
      cheat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cheat.slug.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [cheats, searchTerm]);

  const paginatedCheats = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredCheats.slice(start, start + itemsPerPage);
  }, [filteredCheats, currentPage]);

  const handleDelete = (id: string) => {
    const cheatToDelete = cheats.find((c) => c.id === id);
    if (!cheatToDelete) return;
    
    if (!csrfToken) {
      toast.error(t("missingCsrfToken"));
      return;
    }

    deleteWithRollback({
      item: cheatToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteShopCheat(itemId as string, csrfToken);
        setCheats((prev) => prev.filter((c) => c.id !== itemId));
      },
      onRestore: (item) => {
        setCheats((prev) => {
          const exists = prev.some((c) => c.id === item.id);
          if (!exists) return [...prev, item];
          return prev;
        });
      },
      successMessage: t("cheatDeleted"),
      cancelMessage: t("deletionCancelled"),
      countdownSeconds: 5,
    });
  };

  const handleAdd = async () => {
    if (!csrfToken) {
      toast.error(t("missingCsrfToken"));
      return;
    }
    
    try {
      setLoading(true);
      
      // Upload de l'image si un fichier est sélectionné
      let imagePath = cheat.image;
      if (imageFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/cheats/image', {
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
      
      // Créer le cheat avec l'image
      const response = await fetch('/api/admin/shop/cheats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken
        },
        body: JSON.stringify({ ...cheat, image: imagePath })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to add cheat' }));
        throw new Error(errorData.error || 'Failed to add cheat');
      }
      
      const { id: cheatId } = await response.json();
      
      // Créer les prix
      const pricesToCreate = [
        { label: '1 Day', duration_days: 1, ...prices.day },
        { label: '7 Days', duration_days: 7, ...prices.week },
        { label: '30 Days', duration_days: 30, ...prices.month },
        { label: 'Lifetime', duration_days: null, ...prices.lifetime },
      ].filter(p => p.enabled);

      if (pricesToCreate.length > 0) {
        const pricesResponse = await fetch('/api/admin/shop/cheats/prices', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': csrfToken
          },
          body: JSON.stringify({
            cheatId,
            prices: pricesToCreate.map(({ enabled, ...p }) => p)
          })
        });

        if (!pricesResponse.ok) {
          const errorData = await pricesResponse.json().catch(() => ({ error: 'Failed to add prices' }));
          throw new Error(errorData.error || 'Failed to add prices');
        }
      }

      toast.success(t("cheatAdded"));
      setIsAddOpen(false);
      setCheat({
        slug: '',
        name: '',
        description: null,
        game: null,
        platform: 'PC',
        status: 'Undetected',
        image: null,
        requires_spoofer: false,
        requires_chat: false,
        is_active: true,
        revolut: null,
        paypal: null,
        created_by: null,
      });
      setImageFile(null);
      setImagePreview(null);
      setPrices({
        day: { price: 0, currency: 'EUR', enabled: false },
        week: { price: 0, currency: 'EUR', enabled: false },
        month: { price: 0, currency: 'EUR', enabled: false },
        lifetime: { price: 0, currency: 'EUR', enabled: false },
      });
      // Recharger la liste
      const listResponse = await fetch('/api/admin/shop/cheats');
      const listData = await listResponse.json();
      setCheats(listData.cheats || []);
    } catch (error: any) {
      toast.error(error.message || t("errorAdding"));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedCheat) return;
    if (!csrfToken) {
      toast.error(t("missingCsrfToken"));
      return;
    }
    
    // Vérifier la confirmation si on modifie un fichier existant
    if (imageFile && selectedCheat.image && !confirmDeleteOldFile) {
      toast.error(t("confirmDeleteOldFile"));
      return;
    }
    
    try {
      setLoading(true);
      
      // Sauvegarder l'ancien chemin de l'image avant modification
      const oldImagePath = selectedCheat.image;
      
      // Upload de l'image si un nouveau fichier est sélectionné
      let imagePath = cheat.image;
      if (imageFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/cheats/image', {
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
      
      // Mettre à jour le cheat avec l'image
      await updateShopCheat(selectedCheat.id, { ...cheat, image: imagePath }, csrfToken);
      
      // Mettre à jour les prix
      const pricesToUpdate = [
        { label: '1 Day', duration_days: 1, ...prices.day },
        { label: '7 Days', duration_days: 7, ...prices.week },
        { label: '30 Days', duration_days: 30, ...prices.month },
        { label: 'Lifetime', duration_days: null, ...prices.lifetime },
      ];

      const pricesResponse = await fetch('/api/admin/shop/cheats/prices', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken
        },
        body: JSON.stringify({
          cheatId: selectedCheat.id,
          prices: pricesToUpdate.map(({ enabled, ...p }) => ({ ...p, is_active: enabled }))
        })
      });

      if (!pricesResponse.ok) {
        const errorData = await pricesResponse.json().catch(() => ({ error: 'Failed to update prices' }));
        throw new Error(errorData.error || 'Failed to update prices');
      }

      // Supprimer l'ancien fichier si un nouveau fichier a été uploadé et qu'il y avait un ancien fichier
      if (imageFile && oldImagePath && oldImagePath !== imagePath) {
        try {
          const deleteResponse = await fetch(`/api/admin/shop/cheats/image?path=${encodeURIComponent(oldImagePath)}`, {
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

      toast.success(t("cheatUpdated"));
      setIsEditOpen(false);
      setSelectedCheat(null);
      setImageFile(null);
      setImagePreview(null);
      setConfirmDeleteOldFile(false);
      // Recharger la liste
      const response = await fetch('/api/admin/shop/cheats');
      const data = await response.json();
      setCheats(data.cheats || []);
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la modification");
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const openEdit = (cheat: ShopCheat) => {
    setSelectedCheat(cheat);
    setCheat({
      slug: cheat.slug,
      name: cheat.name,
      description: cheat.description,
      game: cheat.game,
      platform: cheat.platform || 'PC',
      status: cheat.status || 'Undetected',
      image: cheat.image,
      requires_spoofer: cheat.requires_spoofer,
      requires_chat: cheat.requires_chat,
      is_active: cheat.is_active,
      revolut: cheat.revolut,
      paypal: cheat.paypal,
      created_by: cheat.created_by,
    });
    
    // Réinitialiser l'image
    setImageFile(null);
    setImagePreview(null);
    setConfirmDeleteOldFile(false);
    
    // Charger les prix existants
    const newPrices = {
      day: { price: 0, currency: 'EUR', enabled: false },
      week: { price: 0, currency: 'EUR', enabled: false },
      month: { price: 0, currency: 'EUR', enabled: false },
      lifetime: { price: 0, currency: 'EUR', enabled: false },
    };
    
    if (cheat.prices) {
      cheat.prices.forEach((price) => {
        if (price.duration_days === 1) {
          newPrices.day = { price: price.price, currency: price.currency, enabled: price.is_active };
        } else if (price.duration_days === 7) {
          newPrices.week = { price: price.price, currency: price.currency, enabled: price.is_active };
        } else if (price.duration_days === 30) {
          newPrices.month = { price: price.price, currency: price.currency, enabled: price.is_active };
        } else if (price.duration_days === null) {
          newPrices.lifetime = { price: price.price, currency: price.currency, enabled: price.is_active };
        }
      });
    }
    
    setPrices(newPrices);
    setIsEditOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("description")}</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>{t("addCheat")}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("addCheat")}</DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="pb-2 block">Slug *</Label>
                <Input value={cheat.slug} onChange={(e) => setCheat({ ...cheat, slug: e.target.value })} />
              </div>
              <div>
                <Label className="pb-2 block">{t("name")}</Label>
                <Input value={cheat.name} onChange={(e) => setCheat({ ...cheat, name: e.target.value })} />
              </div>
              <div>
                <Label className="pb-2 block">Description</Label>
                <Textarea value={cheat.description || ''} onChange={(e) => setCheat({ ...cheat, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="pb-2 block">Jeu</Label>
                  <Select value={cheat.game || 'none'} onValueChange={(value) => setCheat({ ...cheat, game: value === 'none' ? null : value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Sélectionnez un jeu" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Aucun</SelectItem>
                      {games.map((game) => (
                        <SelectItem key={game.id} value={game.title}>
                          {game.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="pb-2 block">Plateforme</Label>
                  <Select value={cheat.platform || 'PC'} onValueChange={(value) => setCheat({ ...cheat, platform: value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Sélectionnez une plateforme" />
                    </SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map((platform) => (
                        <SelectItem key={platform} value={platform}>
                          {platform}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="pb-2 block">Statut</Label>
                <Select value={cheat.status || 'Undetected'} onValueChange={(value) => setCheat({ ...cheat, status: value })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Sélectionnez un statut" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="pb-2 block">Image</Label>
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
                {cheat.image && !imagePreview && (
                  <div className="mt-2">
                    <p className="text-sm text-muted-foreground">Image actuelle: {cheat.image}</p>
                  </div>
                )}
              </div>
              <div className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox checked={cheat.requires_spoofer} onCheckedChange={(checked) => setCheat({ ...cheat, requires_spoofer: !!checked })} />
                  <Label>Requiert spoofer</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox checked={cheat.requires_chat} onCheckedChange={(checked) => setCheat({ ...cheat, requires_chat: !!checked })} />
                  <Label>{t("requiresChat")}</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox checked={cheat.is_active} onCheckedChange={(checked) => setCheat({ ...cheat, is_active: !!checked })} />
                  <Label>{t("activeLabel")}</Label>
                </div>
              </div>

              <div className="space-y-4 border-t pt-4 mt-4">
                <div>
                  <Label className="pb-2 block">{t("paypalInstructions")}</Label>
                  <Textarea 
                    value={cheat.paypal || ''} 
                    onChange={(e) => setCheat({ ...cheat, paypal: e.target.value || null })} 
                    placeholder={t("paypalInstructionsPlaceholder")}
                    rows={4}
                  />
                </div>
                <div>
                  <Label className="pb-2 block">{t("revolutInstructions")}</Label>
                  <Textarea 
                    value={cheat.revolut || ''} 
                    onChange={(e) => setCheat({ ...cheat, revolut: e.target.value || null })} 
                    placeholder={t("revolutInstructionsPlaceholder")}
                    rows={4}
                  />
                </div>
              </div>

              <div className="space-y-4 border-t pt-6 mt-6">
                <div className="space-y-3">
                    {/* 1 Day */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.day.enabled) {
                          setPrices({ ...prices, day: { ...prices.day, enabled: true } });
                        }
                      }}
                    >
                      <div 
                        className="flex items-center space-x-3" 
                        onClick={() => {
                          if (!prices.day.enabled) {
                            setPrices({ ...prices, day: { ...prices.day, enabled: true } });
                          }
                        }}
                      >
                        <Checkbox 
                          checked={prices.day.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, day: { ...prices.day, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">1 Day</Label>
                      </div>
                      {prices.day.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Prix</Label>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            value={prices.day.price} 
                            onChange={(e) => setPrices({ ...prices, day: { ...prices.day, price: parseFloat(e.target.value) || 0 } })} 
                            className="rounded-md"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Devise</Label>
                          <Select value={prices.day.currency} onValueChange={(value) => setPrices({ ...prices, day: { ...prices.day, currency: value } })}>
                            <SelectTrigger className="w-full rounded-md">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CURRENCIES.map((currency) => (
                                <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>

                    {/* 7 Days */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.week.enabled) {
                          setPrices({ ...prices, week: { ...prices.week, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={() => {
                        if (!prices.week.enabled) {
                          setPrices({ ...prices, week: { ...prices.week, enabled: true } });
                        }
                      }}>
                        <Checkbox 
                          checked={prices.week.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, week: { ...prices.week, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">7 Days</Label>
                      </div>
                      {prices.week.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Prix</Label>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            value={prices.week.price} 
                            onChange={(e) => setPrices({ ...prices, week: { ...prices.week, price: parseFloat(e.target.value) || 0 } })} 
                            className="rounded-md"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Devise</Label>
                          <Select value={prices.week.currency} onValueChange={(value) => setPrices({ ...prices, week: { ...prices.week, currency: value } })}>
                            <SelectTrigger className="w-full rounded-md">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CURRENCIES.map((currency) => (
                                <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>

                    {/* 30 Days */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.month.enabled) {
                          setPrices({ ...prices, month: { ...prices.month, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={() => {
                        if (!prices.month.enabled) {
                          setPrices({ ...prices, month: { ...prices.month, enabled: true } });
                        }
                      }}>
                        <Checkbox 
                          checked={prices.month.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, month: { ...prices.month, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">30 Days</Label>
                      </div>
                      {prices.month.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Prix</Label>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            value={prices.month.price} 
                            onChange={(e) => setPrices({ ...prices, month: { ...prices.month, price: parseFloat(e.target.value) || 0 } })} 
                            className="rounded-md"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Devise</Label>
                          <Select value={prices.month.currency} onValueChange={(value) => setPrices({ ...prices, month: { ...prices.month, currency: value } })}>
                            <SelectTrigger className="w-full rounded-md">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CURRENCIES.map((currency) => (
                                <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>

                    {/* Lifetime */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.lifetime.enabled) {
                          setPrices({ ...prices, lifetime: { ...prices.lifetime, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={() => {
                        if (!prices.lifetime.enabled) {
                          setPrices({ ...prices, lifetime: { ...prices.lifetime, enabled: true } });
                        }
                      }}>
                        <Checkbox 
                          checked={prices.lifetime.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, lifetime: { ...prices.lifetime, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">Lifetime</Label>
                      </div>
                      {prices.lifetime.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Prix</Label>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            value={prices.lifetime.price} 
                            onChange={(e) => setPrices({ ...prices, lifetime: { ...prices.lifetime, price: parseFloat(e.target.value) || 0 } })} 
                            className="rounded-md"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground">Devise</Label>
                          <Select value={prices.lifetime.currency} onValueChange={(value) => setPrices({ ...prices, lifetime: { ...prices.lifetime, currency: value } })}>
                            <SelectTrigger className="w-full rounded-md">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CURRENCIES.map((currency) => (
                                <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <Button onClick={handleAdd} disabled={loading || uploadingImage || csrfLoading || !csrfToken || !cheat.slug?.trim() || !cheat.name?.trim()}>
                {loading || uploadingImage || csrfLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {uploadingImage ? 'Upload...' : 'Ajout...'}
                  </>
                ) : (
                  'Ajouter'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div>
        <Input
          placeholder="Rechercher..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm mb-4"
        />
      </div>

      {loading && !paginatedCheats.length ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Slug</TableHead>
                <TableHead>{t("tableHeaders.name")}</TableHead>
                <TableHead>{t("tableHeaders.game")}</TableHead>
                <TableHead>Prix</TableHead>
                <TableHead>{t("enabled")}</TableHead>
                <TableHead>{t("tableHeaders.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedCheats.map((cheat) => (
                <TableRow key={cheat.id}>
                  <TableCell>{cheat.slug}</TableCell>
                  <TableCell>{cheat.name}</TableCell>
                  <TableCell>{cheat.game || '-'}</TableCell>
                  <TableCell>
                    {cheat.prices && cheat.prices.length > 0 
                      ? `${cheat.prices.length} prix` 
                      : 'Aucun prix'}
                  </TableCell>
                  <TableCell>{cheat.is_active ? "Oui" : "Non"}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(cheat)}>{t("editCheat")}</Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(cheat.id)}>{t("deleteCheat")}</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("editCheat")}</DialogTitle>
                <DialogDescription>{t("description")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="pb-2 block">Slug *</Label>
                  <Input value={cheat.slug} onChange={(e) => setCheat({ ...cheat, slug: e.target.value })} />
                </div>
                <div>
                  <Label className="pb-2 block">{t("name")}</Label>
                  <Input value={cheat.name} onChange={(e) => setCheat({ ...cheat, name: e.target.value })} />
                </div>
                <div>
                  <Label className="pb-2 block">Description</Label>
                  <Textarea value={cheat.description || ''} onChange={(e) => setCheat({ ...cheat, description: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="pb-2 block">{t("tableHeaders.game")}</Label>
                    <Select value={cheat.game || 'none'} onValueChange={(value) => setCheat({ ...cheat, game: value === 'none' ? null : value })}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Sélectionnez un jeu" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun</SelectItem>
                        {games.map((game) => (
                          <SelectItem key={game.id} value={game.title}>
                            {game.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("tableHeaders.platform")}</Label>
                    <Select value={cheat.platform || 'PC'} onValueChange={(value) => setCheat({ ...cheat, platform: value })}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Sélectionnez une plateforme" />
                      </SelectTrigger>
                      <SelectContent>
                        {PLATFORMS.map((platform) => (
                          <SelectItem key={platform} value={platform}>
                            {platform}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label className="pb-2 block">{t("tableHeaders.status")}</Label>
                  <Select value={cheat.status || 'Undetected'} onValueChange={(value) => setCheat({ ...cheat, status: value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Sélectionnez un statut" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="pb-2 block">Image</Label>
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
                      <img src={imagePreview} alt="Aperçu" className="w-32 h-32 object-cover rounded-md border" />
                    </div>
                  )}
                  {cheat.image && !imagePreview && (
                    <div className="mt-2">
                      <p className="text-sm text-muted-foreground">Image actuelle: {cheat.image}</p>
                    </div>
                  )}
                  {imageFile && selectedCheat?.image && (
                    <div className="mt-3 flex items-start space-x-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                      <Checkbox
                        id="confirm-delete-file"
                        checked={confirmDeleteOldFile}
                        onCheckedChange={(checked) => setConfirmDeleteOldFile(!!checked)}
                        className="mt-0.5"
                      />
                      <Label htmlFor="confirm-delete-file" className="text-sm cursor-pointer">
                        {t("deleteOldFile")}
                      </Label>
                    </div>
                  )}
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={cheat.requires_spoofer} onCheckedChange={(checked) => setCheat({ ...cheat, requires_spoofer: !!checked })} />
                    <Label>Requiert spoofer</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={cheat.requires_chat} onCheckedChange={(checked) => setCheat({ ...cheat, requires_chat: !!checked })} />
                    <Label>Requiert chat</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={cheat.is_active} onCheckedChange={(checked) => setCheat({ ...cheat, is_active: !!checked })} />
                    <Label>Actif</Label>
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4 mt-4">
                  <div>
                    <Label className="pb-2 block">Instructions PayPal</Label>
                    <Textarea 
                      value={cheat.paypal || ''} 
                      onChange={(e) => setCheat({ ...cheat, paypal: e.target.value || null })} 
                      placeholder="Texte à afficher dans la popup de paiement pour PayPal"
                      rows={4}
                    />
                  </div>
                  <div>
                    <Label className="pb-2 block">Instructions Revolut</Label>
                    <Textarea 
                      value={cheat.revolut || ''} 
                      onChange={(e) => setCheat({ ...cheat, revolut: e.target.value || null })} 
                      placeholder="Texte à afficher dans la popup de paiement pour Revolut"
                      rows={4}
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t pt-6 mt-6">
                  <div className="space-y-1">
                    <Label className="text-base font-semibold">Prix des abonnements</Label>
                    <p className="text-sm text-muted-foreground">Activez et configurez les prix pour chaque durée</p>
                  </div>
                  
                  <div className="space-y-3">
                    {/* 1 Day */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.day.enabled) {
                          setPrices({ ...prices, day: { ...prices.day, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={prices.day.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, day: { ...prices.day, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">1 Day</Label>
                      </div>
                      {prices.day.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Prix</Label>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              value={prices.day.price} 
                              onChange={(e) => setPrices({ ...prices, day: { ...prices.day, price: parseFloat(e.target.value) || 0 } })} 
                              className="rounded-md"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Devise</Label>
                            <Select value={prices.day.currency} onValueChange={(value) => setPrices({ ...prices, day: { ...prices.day, currency: value } })}>
                              <SelectTrigger className="w-full rounded-md">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CURRENCIES.map((currency) => (
                                  <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 7 Days */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.week.enabled) {
                          setPrices({ ...prices, week: { ...prices.week, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={prices.week.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, week: { ...prices.week, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">7 Days</Label>
                      </div>
                      {prices.week.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Prix</Label>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              value={prices.week.price} 
                              onChange={(e) => setPrices({ ...prices, week: { ...prices.week, price: parseFloat(e.target.value) || 0 } })} 
                              className="rounded-md"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Devise</Label>
                            <Select value={prices.week.currency} onValueChange={(value) => setPrices({ ...prices, week: { ...prices.week, currency: value } })}>
                              <SelectTrigger className="w-full rounded-md">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CURRENCIES.map((currency) => (
                                  <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 30 Days */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.month.enabled) {
                          setPrices({ ...prices, month: { ...prices.month, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={prices.month.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, month: { ...prices.month, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">30 Days</Label>
                      </div>
                      {prices.month.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Prix</Label>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              value={prices.month.price} 
                              onChange={(e) => setPrices({ ...prices, month: { ...prices.month, price: parseFloat(e.target.value) || 0 } })} 
                              className="rounded-md"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Devise</Label>
                            <Select value={prices.month.currency} onValueChange={(value) => setPrices({ ...prices, month: { ...prices.month, currency: value } })}>
                              <SelectTrigger className="w-full rounded-md">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CURRENCIES.map((currency) => (
                                  <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Lifetime */}
                    <div 
                      className="space-y-3 p-4 border rounded-lg bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => {
                        if (!prices.lifetime.enabled) {
                          setPrices({ ...prices, lifetime: { ...prices.lifetime, enabled: true } });
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={prices.lifetime.enabled} 
                          onCheckedChange={(checked) => setPrices({ ...prices, lifetime: { ...prices.lifetime, enabled: !!checked } })} 
                        />
                        <Label className="font-medium text-sm cursor-pointer">Lifetime</Label>
                      </div>
                      {prices.lifetime.enabled && (
                        <div className="grid grid-cols-2 gap-3 pl-7" onClick={(e) => e.stopPropagation()}>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Prix</Label>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              value={prices.lifetime.price} 
                              onChange={(e) => setPrices({ ...prices, lifetime: { ...prices.lifetime, price: parseFloat(e.target.value) || 0 } })} 
                              className="rounded-md"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Devise</Label>
                            <Select value={prices.lifetime.currency} onValueChange={(value) => setPrices({ ...prices, lifetime: { ...prices.lifetime, currency: value } })}>
                              <SelectTrigger className="w-full rounded-md">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CURRENCIES.map((currency) => (
                                  <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleEdit} 
                  disabled={
                    loading || 
                    uploadingImage || 
                    csrfLoading || 
                    !csrfToken || 
                    !cheat.slug?.trim() || 
                    !cheat.name?.trim() ||
                    (imageFile && selectedCheat?.image ? !confirmDeleteOldFile : false)
                  }
                >
                  {loading || uploadingImage || csrfLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {uploadingImage ? 'Upload...' : 'Enregistrement...'}
                    </>
                  ) : (
                    'Enregistrer'
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {filteredCheats.length > itemsPerPage && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                {Array.from({ length: Math.ceil(filteredCheats.length / itemsPerPage) }).map((_, i) => (
                  <PaginationItem key={i}>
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
                    onClick={() => setCurrentPage((p) => Math.min(Math.ceil(filteredCheats.length / itemsPerPage), p + 1))}
                    className={currentPage === Math.ceil(filteredCheats.length / itemsPerPage) ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}
    </div>
  );
};

