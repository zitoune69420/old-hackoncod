"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { ShopService } from "@/types/shop";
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
const DELIVERY_TYPES = ['Instant', 'Automatique', 'Manuel', 'Sur rendez-vous'];
const PLATFORMS = ['PC', 'Xbox', 'PlayStation', 'Nintendo Switch', 'Mobile'];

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
const addShopService = async (service: Omit<ShopService, 'id' | 'created_at' | 'updated_at'>, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch('/api/admin/shop/services', {
    method: 'POST',
    headers,
    body: JSON.stringify(service)
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to add service' }));
    throw new Error(errorData.error || 'Failed to add service');
  }
  return response.json();
};

const updateShopService = async (id: string, service: Partial<ShopService>, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch('/api/admin/shop/services', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id, ...service })
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to update service' }));
    throw new Error(errorData.error || 'Failed to update service');
  }
  return response.json();
};

const deleteShopService = async (id: string, csrfToken: string) => {
  if (!csrfToken) {
    throw new Error('CSRF token is required');
  }
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken
  };
  const response = await fetch(`/api/admin/shop/services?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to delete service' }));
    throw new Error(errorData.error || 'Failed to delete service');
  }
  return response.json();
};

interface AdminShopServicesClientProps {
  session: any;
}

// Fonction pour récupérer tous les services
const getAllShopServices = async () => {
  const response = await fetch('/api/admin/shop/services');
  if (!response.ok) throw new Error('Failed to fetch services');
  const data = await response.json();
  return data.services || [];
};

export const AdminShopServicesClient: React.FC<AdminShopServicesClientProps> = ({ session }) => {
  const { token: csrfToken, loading: csrfLoading } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<ShopService>();
  const t = useTranslations("adminShop.services");
  const [services, setServices] = useState<ShopService[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ShopService | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [games, setGames] = useState<{ id: string; title: string }[]>([]);
  const itemsPerPage = 10;

  // Charger les services de manière asynchrone
  const loadServices = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await getAllShopServices();
      
      // Charger les données progressivement
      if (response.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = response.slice(0, 5);
        setServices(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (response.length > 5) {
          const remainingServices = response.slice(5);
          remainingServices.forEach((service: ShopService, index: number) => {
            setTimeout(() => {
              setServices(prev => {
                if (prev.find(s => s.id === service.id)) return prev;
                return [...prev, service];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setServices([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setServices([]);
      setIsInitialLoad(false);
      toast.error(t("errorLoading") || "Erreur lors du chargement des services");
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Charger les services au montage
  useEffect(() => {
    loadServices();
  }, [loadServices]);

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

  const [service, setService] = useState<Omit<ShopService, 'id' | 'created_at' | 'updated_at'>>({
    slug: '',
    name: '',
    description: null,
    image: null,
    platform: 'PC',
    game: null,
    is_active: true,
    delivery_type: null,
    estimated_delivery_minutes: null,
    requires_chat: false,
    revolut: null,
    paypal: null,
    created_by: null,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteOldFile, setConfirmDeleteOldFile] = useState(false);

  // État pour gérer les prix personnalisés
  const [customPrices, setCustomPrices] = useState<Array<{ id?: string; label: string; price: number; currency: string }>>([]);

  const filteredServices = useMemo(() => {
    return services.filter(service =>
      service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.slug.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [services, searchTerm]);

  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredServices.slice(start, start + itemsPerPage);
  }, [filteredServices, currentPage]);

  const handleDelete = (id: string) => {
    const serviceToDelete = services.find((s) => s.id === id);
    if (!serviceToDelete) return;
    
    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }

    deleteWithRollback({
      item: serviceToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteShopService(itemId as string, csrfToken);
        setServices((prev) => prev.filter((s) => s.id !== itemId));
      },
      onRestore: (item) => {
        setServices((prev) => {
          const exists = prev.some((s) => s.id === item.id);
          if (!exists) return [...prev, item];
          return prev;
        });
      },
      successMessage: t("serviceDeleted") || "Service supprimé",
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
      let imagePath = service.image;
      if (imageFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/services/image', {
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
      const slug = service.slug || service.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      
      const response = await fetch('/api/admin/shop/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken
        },
        body: JSON.stringify({ ...service, slug, image: imagePath })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to add service' }));
        throw new Error(errorData.error || 'Failed to add service');
      }

      const { id: serviceId } = await response.json();

      // Créer les prix personnalisés si présents
      if (customPrices.length > 0) {
        const validPrices = customPrices.filter(p => p.label.trim() && p.price > 0);
        if (validPrices.length > 0) {
          const pricesResponse = await fetch('/api/admin/shop/services/prices', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-csrf-token': csrfToken
            },
            body: JSON.stringify({
              serviceId,
              prices: validPrices.map(({ id, ...p }) => p)
            })
          });

          if (!pricesResponse.ok) {
            const errorData = await pricesResponse.json().catch(() => ({ error: 'Failed to add prices' }));
            throw new Error(errorData.error || 'Failed to add prices');
          }
        }
      }

      toast.success(t("serviceAdded") || "Service ajouté");
      setIsAddOpen(false);
      setService({
        slug: '',
        name: '',
        description: null,
        image: null,
        platform: 'PC',
        game: null,
        is_active: true,
        delivery_type: null,
        estimated_delivery_minutes: null,
        requires_chat: false,
        revolut: null,
        paypal: null,
        created_by: null,
      });
      setImageFile(null);
      setImagePreview(null);
      setCustomPrices([]);
      // Recharger la liste
      await loadServices();
    } catch (error: any) {
      toast.error(error.message || t("errorAdding") || "Erreur lors de l'ajout");
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedService) return;
    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }
    
    // Vérifier la confirmation si on modifie un fichier existant
    if (imageFile && selectedService.image && !confirmDeleteOldFile) {
      toast.error("Veuillez confirmer la suppression de l'ancien fichier");
      return;
    }
    
    try {
      setLoading(true);
      
      // Sauvegarder l'ancien chemin de l'image avant modification
      const oldImagePath = selectedService.image;
      
      // Upload de l'image si un nouveau fichier est sélectionné
      let imagePath = service.image;
      if (imageFile) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/services/image', {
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
      const slug = service.slug || service.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      
      await updateShopService(selectedService.id, { ...service, slug, image: imagePath }, csrfToken);

      // Mettre à jour les prix personnalisés
      const validPrices = customPrices.filter(p => p.label.trim() && p.price > 0);
      if (validPrices.length > 0 || customPrices.length > 0) {
        const pricesResponse = await fetch('/api/admin/shop/services/prices', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': csrfToken
          },
          body: JSON.stringify({
            serviceId: selectedService.id,
            prices: validPrices
          })
        });

        if (!pricesResponse.ok) {
          const errorData = await pricesResponse.json().catch(() => ({ error: 'Failed to update prices' }));
          throw new Error(errorData.error || 'Failed to update prices');
        }
      }

      // Supprimer l'ancien fichier si un nouveau fichier a été uploadé et qu'il y avait un ancien fichier
      if (imageFile && oldImagePath && oldImagePath !== imagePath) {
        try {
          const deleteResponse = await fetch(`/api/admin/shop/services/image?path=${encodeURIComponent(oldImagePath)}`, {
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

      toast.success(t("serviceUpdated") || "Service modifié");
      setIsEditOpen(false);
      setSelectedService(null);
      setImageFile(null);
      setImagePreview(null);
      setConfirmDeleteOldFile(false);
      setCustomPrices([]);
      // Recharger la liste
      await loadServices();
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la modification");
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const openEdit = async (service: ShopService) => {
    setSelectedService(service);
    setService({
      slug: service.slug,
      name: service.name,
      description: service.description,
      image: service.image,
      platform: service.platform || 'PC',
      game: service.game,
      is_active: service.is_active,
      delivery_type: service.delivery_type,
      estimated_delivery_minutes: service.estimated_delivery_minutes,
      requires_chat: service.requires_chat,
      revolut: service.revolut,
      paypal: service.paypal,
      created_by: service.created_by,
    });
    
    // Charger les prix existants
    try {
      const pricesResponse = await fetch(`/api/admin/shop/services/prices?serviceId=${service.id}`);
      if (pricesResponse.ok) {
        const pricesData = await pricesResponse.json();
        if (pricesData.prices && Array.isArray(pricesData.prices)) {
          setCustomPrices(pricesData.prices.map((p: any) => ({
            id: p.id,
            label: p.label,
            price: p.price,
            currency: p.currency || 'EUR'
          })));
        } else {
          setCustomPrices([]);
        }
      } else {
        setCustomPrices([]);
      }
    } catch (error) {
      console.error('Error loading prices:', error);
      setCustomPrices([]);
    }
    
    // Réinitialiser l'image
    setImageFile(null);
    setImagePreview(null);
    setConfirmDeleteOldFile(false);
    
    setIsEditOpen(true);
  };

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage);

  return (
    <>
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
      <div className="flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold">Gestion des Services</h1>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un service
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Ajouter un service</DialogTitle>
                <DialogDescription>
                  Remplissez les informations pour créer un nouveau service
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="pb-2 block">Slug *</Label>
                  <Input value={service.slug} onChange={(e) => setService({ ...service, slug: e.target.value })} />
                </div>
                <div>
                  <Label className="pb-2 block">Nom</Label>
                  <Input value={service.name} onChange={(e) => setService({ ...service, name: e.target.value })} />
                </div>
                <div>
                  <Label className="pb-2 block">Description</Label>
                  <Textarea value={service.description || ''} onChange={(e) => setService({ ...service, description: e.target.value || null })} />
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
                  {service.image && !imagePreview && (
                    <div className="mt-2">
                      <p className="text-sm text-muted-foreground">Image actuelle: {service.image}</p>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="pb-2 block">Jeu (optionnel)</Label>
                    <Select
                      value={service.game || 'none'}
                      onValueChange={(value) => setService({ ...service, game: value === 'none' ? null : value })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Sélectionnez un jeu" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun jeu</SelectItem>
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
                    <Select
                      value={service.platform || 'PC'}
                      onValueChange={(value) => setService({ ...service, platform: value })}
                    >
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
                  <Label className="pb-2 block">Type de livraison</Label>
                    <Select
                      value={service.delivery_type || 'none'}
                      onValueChange={(value) => setService({ ...service, delivery_type: value === 'none' ? null : value })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Sélectionner un type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun</SelectItem>
                        {DELIVERY_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                </div>
                <div>
                  <Label className="pb-2 block">Délai estimé (minutes)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={service.estimated_delivery_minutes || ''}
                    onChange={(e) => setService({ ...service, estimated_delivery_minutes: e.target.value ? parseInt(e.target.value) : null })}
                    placeholder="Ex: 30"
                  />
                </div>
                
                <div className="space-y-4 border-t pt-6 mt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base font-semibold">Prix personnalisés</Label>
                      <p className="text-sm text-muted-foreground">Ajoutez autant de prix que vous souhaitez</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCustomPrices([...customPrices, { label: '', price: 0, currency: 'EUR' }])}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Ajouter un prix
                    </Button>
                  </div>
                  
                  {customPrices.length > 0 && (
                    <div className="space-y-3">
                      {customPrices.map((price, index) => (
                        <div key={index} className="grid grid-cols-12 gap-3 p-4 border rounded-lg">
                            <div className="col-span-4">
                              <Label className="text-xs text-muted-foreground mb-1">Titre</Label>
                              <Input
                                value={price.label}
                                onChange={(e) => {
                                  const newPrices = [...customPrices];
                                  newPrices[index].label = e.target.value;
                                  setCustomPrices(newPrices);
                                }}
                                placeholder="Ex: Prix de base"
                              />
                            </div>
                            <div className="col-span-3">
                              <Label className="text-xs text-muted-foreground mb-1">Prix</Label>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={price.price}
                                onChange={(e) => {
                                  const newPrices = [...customPrices];
                                  newPrices[index].price = parseFloat(e.target.value) || 0;
                                  setCustomPrices(newPrices);
                                }}
                              />
                            </div>
                            <div className="col-span-3">
                              <Label className="text-xs text-muted-foreground mb-1">Devise</Label>
                              <Select
                                value={price.currency}
                                onValueChange={(value) => {
                                  const newPrices = [...customPrices];
                                  newPrices[index].currency = value;
                                  setCustomPrices(newPrices);
                                }}
                              >
                                <SelectTrigger>
                                  <SelectValue />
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
                          <div className="col-span-2 flex items-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const newPrices = customPrices.filter((_, i) => i !== index);
                                setCustomPrices(newPrices);
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={service.requires_chat} onCheckedChange={(checked) => setService({ ...service, requires_chat: !!checked })} />
                    <Label>{t("requiresChat")}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox checked={service.is_active} onCheckedChange={(checked) => setService({ ...service, is_active: !!checked })} />
                    <Label>{t("activeLabel")}</Label>
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4 mt-4">
                  <div>
                    <Label className="pb-2 block">{t("paypalInstructions")}</Label>
                    <Textarea 
                      value={service.paypal || ''} 
                      onChange={(e) => setService({ ...service, paypal: e.target.value || null })} 
                      placeholder={t("paypalInstructionsPlaceholder")}
                      rows={4}
                    />
                  </div>
                  <div>
                    <Label className="pb-2 block">{t("revolutInstructions")}</Label>
                    <Textarea 
                      value={service.revolut || ''} 
                      onChange={(e) => setService({ ...service, revolut: e.target.value || null })} 
                      placeholder={t("revolutInstructionsPlaceholder")}
                      rows={4}
                    />
                  </div>
                </div>

                <Button onClick={handleAdd} disabled={loading || uploadingImage || csrfLoading || !csrfToken || !service.slug?.trim() || !service.name?.trim()}>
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

      </div>

      <div>
        <Input
          placeholder="Rechercher..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm mb-4"
        />
      </div>

      {/* Tableau avec en-têtes statiques - affiché immédiatement */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Slug</TableHead>
            <TableHead>Nom</TableHead>
            <TableHead>Prix personnalisés</TableHead>
            <TableHead>Type livraison</TableHead>
            <TableHead>Délai</TableHead>
            <TableHead>{t("tableHeaders.active")}</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && isInitialLoad ? (
            // Skeletons pendant le chargement initial
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={`skeleton-${index}`}>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : paginatedServices.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                Aucun service trouvé
              </TableCell>
            </TableRow>
          ) : (
            paginatedServices.map((service) => (
                <TableRow key={service.id}>
                  <TableCell>{service.slug}</TableCell>
                  <TableCell>{service.name}</TableCell>
                  <TableCell>{service.prices && service.prices.length > 0 ? `${service.prices.length} prix` : 'Aucun prix'}</TableCell>
                  <TableCell>{service.delivery_type || '-'}</TableCell>
                  <TableCell>{service.estimated_delivery_minutes ? `${service.estimated_delivery_minutes} min` : '-'}</TableCell>
                  <TableCell>{service.is_active ? "Oui" : "Non"}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(service)}>Modifier</Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(service.id)}>Supprimer</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
          )}
        </TableBody>
      </Table>

      {!isInitialLoad && totalPages > 1 && (
        <Pagination className="mt-4">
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
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Modifier le service</DialogTitle>
            <DialogDescription>
              Modifiez les informations du service
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="pb-2 block">Slug *</Label>
              <Input value={service.slug} onChange={(e) => setService({ ...service, slug: e.target.value })} />
            </div>
            <div>
              <Label className="pb-2 block">Nom</Label>
              <Input value={service.name} onChange={(e) => setService({ ...service, name: e.target.value })} />
            </div>
            <div>
              <Label className="pb-2 block">Description</Label>
              <Textarea value={service.description || ''} onChange={(e) => setService({ ...service, description: e.target.value || null })} />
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
                  <img src={imagePreview as string} alt="Aperçu" className="w-32 h-32 object-cover rounded-md border" />
                </div>
              )}
              {service.image && !imagePreview && (
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground">Image actuelle: {service.image}</p>
                </div>
              )}
              {imageFile && selectedService?.image && (
                <div className="mt-3 flex items-start space-x-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                  <Checkbox
                    id="confirm-delete-file"
                    checked={confirmDeleteOldFile}
                    onCheckedChange={(checked) => setConfirmDeleteOldFile(!!checked)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="confirm-delete-file" className="text-sm cursor-pointer">
                    Confirmer la suppression de l&apos;ancien fichier
                  </Label>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="pb-2 block">Jeu (optionnel)</Label>
              <Select
                value={service.game || 'none'}
                onValueChange={(value) => setService({ ...service, game: value === 'none' ? null : value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionnez un jeu" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucun jeu</SelectItem>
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
              <Select
                value={service.platform || 'PC'}
                onValueChange={(value) => setService({ ...service, platform: value })}
              >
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
              <Label className="pb-2 block">Type de livraison</Label>
              <Select
                value={service.delivery_type || 'none'}
                onValueChange={(value) => setService({ ...service, delivery_type: value === 'none' ? null : value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucun</SelectItem>
                  {DELIVERY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="pb-2 block">Délai estimé (minutes)</Label>
              <Input
                type="number"
                min="0"
                value={service.estimated_delivery_minutes || ''}
                onChange={(e) => setService({ ...service, estimated_delivery_minutes: e.target.value ? parseInt(e.target.value) : null })}
                placeholder="Ex: 30"
              />
            </div>
            
            <div className="space-y-4 border-t pt-6 mt-6">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base font-semibold">Prix personnalisés</Label>
                <p className="text-sm text-muted-foreground">Ajoutez autant de prix que vous souhaitez</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCustomPrices([...customPrices, { label: '', price: 0, currency: 'EUR' }])}
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un prix
              </Button>
            </div>
            
            {customPrices.length > 0 && (
              <div className="space-y-3">
                {customPrices.map((price, index) => (
                  <div key={price.id || index} className="grid grid-cols-12 gap-3 p-4 border rounded-lg">
                    <div className="col-span-4">
                      <Label className="text-xs text-muted-foreground">Titre</Label>
                      <Input
                        value={price.label}
                        onChange={(e) => {
                          const newPrices = [...customPrices];
                          newPrices[index].label = e.target.value;
                          setCustomPrices(newPrices);
                        }}
                        placeholder="Ex: Prix de base"
                      />
                    </div>
                    <div className="col-span-3">
                      <Label className="text-xs text-muted-foreground">Prix</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={price.price}
                        onChange={(e) => {
                          const newPrices = [...customPrices];
                          newPrices[index].price = parseFloat(e.target.value) || 0;
                          setCustomPrices(newPrices);
                        }}
                      />
                    </div>
                    <div className="col-span-3">
                      <Label className="text-xs text-muted-foreground">Devise</Label>
                      <Select
                        value={price.currency}
                        onValueChange={(value) => {
                          const newPrices = [...customPrices];
                          newPrices[index].currency = value;
                          setCustomPrices(newPrices);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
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
                    <div className="col-span-2 flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const newPrices = customPrices.filter((_, i) => i !== index);
                          setCustomPrices(newPrices);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>
            
            <div className="flex gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox checked={service.requires_chat} onCheckedChange={(checked) => setService({ ...service, requires_chat: !!checked })} />
                <Label>Requiert chat</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox checked={service.is_active} onCheckedChange={(checked) => setService({ ...service, is_active: !!checked })} />
                <Label>Actif</Label>
              </div>
            </div>

            <div className="space-y-4 border-t pt-4 mt-4">
              <div>
                <Label className="pb-2 block">Instructions PayPal</Label>
                <Textarea 
                  value={service.paypal || ''} 
                  onChange={(e) => setService({ ...service, paypal: e.target.value || null })} 
                  placeholder="Texte à afficher dans la popup de paiement pour PayPal"
                  rows={4}
                />
              </div>
              <div>
                <Label className="pb-2 block">Instructions Revolut</Label>
                <Textarea 
                  value={service.revolut || ''} 
                  onChange={(e) => setService({ ...service, revolut: e.target.value || null })} 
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
                !service.slug?.trim() || 
                !service.name?.trim() ||
                (imageFile && selectedService?.image ? !confirmDeleteOldFile : false)
              }
            >
              {loading || uploadingImage || csrfLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {uploadingImage ? 'Upload...' : 'Enregistrement...'}
                </>
              ) : (
                'Modifier'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      </>
  );
};
