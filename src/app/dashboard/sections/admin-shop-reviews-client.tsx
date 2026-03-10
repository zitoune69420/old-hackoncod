"use client";

import React, { useState, useMemo, useEffect } from "react";
import { ShopReview, ShopCheat, ShopService, ShopAccount } from "@/types/shop";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslations } from "@/hooks/use-translations";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { AdminShopReviewsHeader } from "@/components/client/blocks/admin-shop-reviews-header";
import { ShopReviewsTable } from "@/components/client/blocks/shop-reviews-table";
import { StarIcon } from "@heroicons/react/24/outline";
import { useCsrfToken } from "@/hooks/use-csrf";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";

// Fonctions d'API pour l'administration des shop reviews
const getAllShopReviews = async () => {
  const response = await fetch('/api/admin/shop/reviews');
  if (!response.ok) throw new Error('Failed to fetch reviews');
  const data = await response.json();
  return data.reviews;
};

const updateShopReview = async (id: string, review: Partial<ShopReview>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/shop/reviews', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id, ...review })
  });
  if (!response.ok) throw new Error('Failed to update review');
  return response.json();
};

const deleteShopReview = async (id: string, csrfToken: string | null) => {
  const headers: HeadersInit = {};
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch(`/api/admin/shop/reviews?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) throw new Error('Failed to delete review');
  return response.json();
};

const createShopReview = async (review: Omit<ShopReview, 'id' | 'created_at'>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/shop/reviews', {
    method: 'POST',
    headers,
    body: JSON.stringify(review)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create review');
  }
  return response.json();
};

const fetchShopProducts = async () => {
  const [accountsRes, cheatsRes, servicesRes] = await Promise.all([
    fetch('/api/admin/shop/accounts'),
    fetch('/api/admin/shop/cheats'),
    fetch('/api/admin/shop/services'),
  ]);
  const accounts: ShopAccount[] = accountsRes.ok ? (await accountsRes.json()).accounts ?? [] : [];
  const cheats: ShopCheat[] = cheatsRes.ok ? (await cheatsRes.json()).cheats ?? [] : [];
  const services: ShopService[] = servicesRes.ok ? (await servicesRes.json()).services ?? [] : [];
  return { accounts, cheats, services };
};

type SortField = "id" | "user_id" | "product_type" | "product_id" | "rating" | "comment" | "is_visible" | "created_at";
type SortOrder = "asc" | "desc";

interface AdminShopReviewsClientProps {
  session: any;
  initialReviews: ShopReview[];
}

export const AdminShopReviewsClient: React.FC<AdminShopReviewsClientProps> = ({ session, initialReviews }) => {
  const t = useTranslations("adminShop.reviews");
  const { token: csrfToken } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<ShopReview>();
  const [reviews, setReviews] = useState<ShopReview[]>(initialReviews);
  const [loading, setLoading] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ShopReview | null>(null);
  const [newReview, setNewReview] = useState<Omit<ShopReview, 'id' | 'created_at'>>({
    product_type: 'cheat',
    product_id: '',
    user_id: null,
    rating: 5,
    comment: null,
    is_visible: true,
    image: null,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [addImageFile, setAddImageFile] = useState<File | null>(null);
  const [addImagePreview, setAddImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [creatingReview, setCreatingReview] = useState(false);
  const [shopAccounts, setShopAccounts] = useState<ShopAccount[]>([]);
  const [shopCheats, setShopCheats] = useState<ShopCheat[]>([]);
  const [shopServices, setShopServices] = useState<ShopService[]>([]);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchShopProducts().then(({ accounts, cheats, services }) => {
      setShopAccounts(accounts);
      setShopCheats(cheats);
      setShopServices(services);
    });
  }, []);

  const productOptionsByType = useMemo(() => ({
    account: shopAccounts.map((a) => ({ value: a.id, label: a.name || a.slug || a.id })),
    cheat: shopCheats.map((c) => ({ value: c.id, label: c.name || c.slug || c.id })),
    service: shopServices.map((s) => ({ value: s.id, label: s.name || s.slug || s.id })),
  }), [shopAccounts, shopCheats, shopServices]);

  const handleCreate = async () => {
    if (!newReview.product_id?.trim()) {
      toast.error(t("form.productIdRequired"));
      return;
    }
    if (!csrfToken) {
      toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
      return;
    }
    setCreatingReview(true);
    try {
      let imagePath: string | null = newReview.image;
      if (addImageFile) {
        const formData = new FormData();
        formData.append('file', addImageFile);
        const uploadResponse = await fetch('/api/admin/shop/reviews/image', {
          method: 'POST',
          headers: { 'x-csrf-token': csrfToken },
          body: formData,
        });
        if (!uploadResponse.ok) {
          const err = await uploadResponse.json().catch(() => ({ error: 'Upload failed' }));
          throw new Error(err.error || 'Échec de l\'upload de l\'image');
        }
        const uploadData = await uploadResponse.json();
        imagePath = uploadData.imagePath ?? null;
      }
      await createShopReview({ ...newReview, image: imagePath }, csrfToken);
      toast.success(t("toasts.reviewAdded"));
      setIsAddOpen(false);
      setNewReview({
        product_type: 'cheat',
        product_id: '',
        user_id: null,
        rating: 5,
        comment: null,
        is_visible: true,
        image: null,
      });
      setAddImageFile(null);
      setAddImagePreview(null);
      const list = await getAllShopReviews();
      setReviews(list);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("toasts.errorAdding"));
    } finally {
      setCreatingReview(false);
    }
  };

  const handleUpdate = async () => {
    if (!selectedReview || !session?.user) return;

    try {
      if (!csrfToken) {
        toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
        return;
      }

      setUploadingImage(true);

      // Upload de l'image si un fichier est sélectionné
      let imagePath = selectedReview.image;
      if (imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const uploadResponse = await fetch('/api/admin/shop/reviews/image', {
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
      }

      setUploadingImage(false);

      await updateShopReview(selectedReview.id, { ...selectedReview, image: imagePath }, csrfToken);
      toast.success(t("toasts.reviewUpdated"));
      setIsEditOpen(false);
      setImageFile(null);
      setImagePreview(null);
      const response = await getAllShopReviews();
      setReviews(response);
    } catch (error) {
      setUploadingImage(false);
      toast.error(error instanceof Error ? error.message : t("toasts.errorUpdating"));
    }
  };

  const handleDelete = (id: string) => {
    if (!session?.user) return;
    
    const reviewToDelete = reviews.find((review) => review.id === id);
    if (!reviewToDelete) return;

    if (!csrfToken) {
      toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
      return;
    }

    deleteWithRollback({
      item: reviewToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteShopReview(itemId as string, csrfToken);
        setReviews((prevReviews) => prevReviews.filter((review) => review.id !== itemId));
      },
      onRestore: (item) => {
        setReviews((prevReviews) => {
          const exists = prevReviews.some((review) => review.id === item.id);
          if (!exists) {
            return [...prevReviews, item].sort((a, b) => a.id.localeCompare(b.id));
          }
          return prevReviews;
        });
      },
      successMessage: t("toasts.reviewDeleted"),
      cancelMessage: "Suppression annulée",
      countdownSeconds: 5,
    });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const filteredReviews = useMemo(() => {
    return reviews.filter(
      (review) =>
        review.user_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        review.comment?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        review.product_type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        review.product_id?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [reviews, searchQuery]);

  const sortedReviews = useMemo(() => {
    return [...filteredReviews].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "id":
          comparison = a.id.localeCompare(b.id);
          break;
        case "user_id":
          comparison = a.user_id?.localeCompare(b.user_id || "") || 0;
          break;
        case "product_type":
          comparison = a.product_type.localeCompare(b.product_type);
          break;
        case "product_id":
          comparison = a.product_id.localeCompare(b.product_id);
          break;
        case "comment":
          comparison = (a.comment || "").localeCompare(b.comment || "");
          break;
        case "rating":
          comparison = a.rating - b.rating;
          break;
        case "is_visible":
          comparison = (a.is_visible ? 1 : 0) - (b.is_visible ? 1 : 0);
          break;
        case "created_at":
          comparison =
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime();
          break;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredReviews, sortField, sortOrder]);

  const totalPages = Math.ceil(sortedReviews.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentReviews = sortedReviews.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col">
          <AdminShopReviewsHeader
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onAddReview={() => setIsAddOpen(true)}
          />
          {loading ? (
            <div className="mt-4">
              <Skeleton className="h-8 w-full mb-4" />
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full mb-2" />
              ))}
            </div>
          ) : (
            <div className="mt-6">
              <ShopReviewsTable
                reviews={currentReviews}
                onSort={handleSort}
                sortField={sortField}
                sortOrder={sortOrder}
                onEdit={(review) => {
                  setSelectedReview(review);
                  setImageFile(null);
                  setImagePreview(null);
                  setIsEditOpen(true);
                }}
                onDelete={handleDelete}
              />

              {totalPages > 1 && (
                <div className="mt-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() =>
                            handlePageChange(Math.max(1, currentPage - 1))
                          }
                          className={
                            currentPage === 1
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                      {(() => {
                        const pages = [];
                        const showPages = 5;
                        const halfShow = Math.floor(showPages / 2);
                        
                        let startPage = Math.max(1, currentPage - halfShow);
                        let endPage = Math.min(totalPages, currentPage + halfShow);
                        
                        if (currentPage <= halfShow) {
                          endPage = Math.min(totalPages, showPages);
                        }
                        if (currentPage > totalPages - halfShow) {
                          startPage = Math.max(1, totalPages - showPages + 1);
                        }
                        
                        if (startPage > 1) {
                          pages.push(
                            <PaginationItem key={1}>
                              <PaginationLink
                                onClick={() => handlePageChange(1)}
                                isActive={currentPage === 1}
                              >
                                1
                              </PaginationLink>
                            </PaginationItem>
                          );
                          
                          if (startPage > 2) {
                            pages.push(
                              <PaginationItem key="ellipsis-start">
                                <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
                              </PaginationItem>
                            );
                          }
                        }
                        
                        for (let i = startPage; i <= endPage; i++) {
                          pages.push(
                            <PaginationItem key={i}>
                              <PaginationLink
                                onClick={() => handlePageChange(i)}
                                isActive={currentPage === i}
                              >
                                {i}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        }
                        
                        if (endPage < totalPages) {
                          if (endPage < totalPages - 1) {
                            pages.push(
                              <PaginationItem key="ellipsis-end">
                                <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
                              </PaginationItem>
                            );
                          }
                          
                          pages.push(
                            <PaginationItem key={totalPages}>
                              <PaginationLink
                                onClick={() => handlePageChange(totalPages)}
                                isActive={currentPage === totalPages}
                              >
                                {totalPages}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        }
                        
                        return pages;
                      })()}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() =>
                            handlePageChange(
                              Math.min(totalPages, currentPage + 1)
                            )
                          }
                          className={
                            currentPage === totalPages
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t("editReviewTitle")}</DialogTitle>
            <DialogDescription>{t("editReviewDescription")}</DialogDescription>
          </DialogHeader>
          {selectedReview && (
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="user_id">{t("form.userId")}</Label>
                <Input
                  id="user_id"
                  value={selectedReview.user_id || ""}
                  onChange={(e) =>
                    setSelectedReview({
                      ...selectedReview,
                      user_id: e.target.value,
                    })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product_type">{t("form.productType")}</Label>
                <Select
                  value={selectedReview.product_type}
                  onValueChange={(value) =>
                    setSelectedReview({
                      ...selectedReview,
                      product_type: value,
                      product_id: value === selectedReview.product_type ? selectedReview.product_id : "",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cheat">{t("form.cheat")}</SelectItem>
                    <SelectItem value="service">{t("form.service")}</SelectItem>
                    <SelectItem value="account">{t("form.account")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product_id">{t("form.productId")}</Label>
                <Select
                  value={selectedReview.product_id || "__none__"}
                  onValueChange={(value) =>
                    setSelectedReview({
                      ...selectedReview,
                      product_id: value === "__none__" ? "" : value,
                    })
                  }
                >
                  <SelectTrigger id="product_id">
                    <SelectValue placeholder={t("form.selectProduct")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t("form.selectProduct")}</SelectItem>
                    {(productOptionsByType[selectedReview.product_type as keyof typeof productOptionsByType] ?? []).map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="comment">{t("form.comment")}</Label>
                <Textarea
                  id="comment"
                  value={selectedReview.comment || ""}
                  onChange={(e) =>
                    setSelectedReview({
                      ...selectedReview,
                      comment: e.target.value,
                    })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("form.rating")}</Label>
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <button
                      key={index}
                      onClick={() =>
                        setSelectedReview({
                          ...selectedReview,
                          rating: index + 1,
                        })
                      }
                      className="focus:outline-none"
                    >
                      <StarIcon
                        className={`size-6 ${
                          index < selectedReview.rating
                            ? "text-primary fill-primary"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={selectedReview.is_visible}
                    onCheckedChange={(checked) =>
                      setSelectedReview({
                        ...selectedReview,
                        is_visible: checked,
                      })
                    }
                  />
                  <Label htmlFor="is_visible">{t("form.isVisible")}</Label>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="image">{t("form.imageLabel")}</Label>
                <Input
                  id="image"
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
                    <img src={imagePreview} alt={t("form.imagePreview")} className="w-full max-w-xs h-auto object-cover rounded-md border" />
                  </div>
                )}
                {selectedReview.image && !imagePreview && (
                  <div className="mt-2">
                    <p className="text-sm text-muted-foreground">{t("form.currentImage")}: {selectedReview.image}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => {
              setIsEditOpen(false);
              setImageFile(null);
              setImagePreview(null);
            }}>
              {t("form.cancel")}
            </Button>
            <Button onClick={handleUpdate} disabled={uploadingImage}>
              {uploadingImage ? t("form.uploading") : t("form.save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Ajouter un avis */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t("addReviewTitle")}</DialogTitle>
            <DialogDescription>{t("addReviewDescription")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="add_user_id">{t("form.userId")}</Label>
              <Input
                id="add_user_id"
                value={newReview.user_id || ""}
                onChange={(e) =>
                  setNewReview({ ...newReview, user_id: e.target.value || null })
                }
                placeholder="ID Discord (optionnel)"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="add_product_type">{t("form.productType")}</Label>
              <Select
                value={newReview.product_type}
                onValueChange={(value) =>
                  setNewReview({ ...newReview, product_type: value, product_id: "" })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cheat">{t("form.cheat")}</SelectItem>
                  <SelectItem value="service">{t("form.service")}</SelectItem>
                  <SelectItem value="account">{t("form.account")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="add_product_id">{t("form.productId")}</Label>
              <Select
                value={newReview.product_id || "__none__"}
                onValueChange={(value) =>
                  setNewReview({ ...newReview, product_id: value === "__none__" ? "" : value })
                }
              >
                <SelectTrigger id="add_product_id">
                  <SelectValue placeholder={t("form.selectProduct")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t("form.selectProduct")}</SelectItem>
                  {(productOptionsByType[newReview.product_type as keyof typeof productOptionsByType] ?? []).map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="add_comment">{t("form.comment")}</Label>
              <Textarea
                id="add_comment"
                value={newReview.comment || ""}
                onChange={(e) =>
                  setNewReview({ ...newReview, comment: e.target.value || null })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("form.rating")}</Label>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() =>
                      setNewReview({ ...newReview, rating: index + 1 })
                    }
                    className="focus:outline-none"
                  >
                    <StarIcon
                      className={`size-6 ${
                        index < newReview.rating
                          ? "text-primary fill-primary"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <div className="flex items-center space-x-2">
                <Switch
                  checked={newReview.is_visible}
                  onCheckedChange={(checked) =>
                    setNewReview({ ...newReview, is_visible: checked })
                  }
                />
                <Label>{t("form.isVisible")}</Label>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="add_image">{t("form.imageLabel")}</Label>
              <Input
                id="add_image"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setAddImageFile(file);
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setAddImagePreview(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="cursor-pointer"
              />
              {addImagePreview && (
                <div className="mt-2">
                  <img src={addImagePreview} alt={t("form.imagePreview")} className="w-full max-w-xs h-auto object-cover rounded-md border" />
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setIsAddOpen(false);
                setAddImageFile(null);
                setAddImagePreview(null);
              }}
            >
              {t("form.cancel")}
            </Button>
            <Button onClick={handleCreate} disabled={creatingReview || !newReview.product_id?.trim()}>
              {creatingReview ? t("form.uploading") : t("form.add")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
