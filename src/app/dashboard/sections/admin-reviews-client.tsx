"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { Review } from "@/types/review";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { toast } from "sonner";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { AdminReviewsHeader } from "@/components/client/blocks/admin-reviews-header";
import { ReviewsTable } from "@/components/client/blocks/reviews-table";
import { StarIcon } from "@heroicons/react/24/outline";
import { useCsrfToken } from "@/hooks/use-csrf";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";

// Fonctions d'API pour l'administration des reviews
const getAllReviews = async () => {
  const response = await fetch('/api/admin/reviews');
  if (!response.ok) throw new Error('Failed to fetch reviews');
  const data = await response.json();
  return data.reviews;
};

const updateReview = async (id: string, review: Omit<Review, 'id' | 'created_at' | 'updated_at'>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/reviews', {
    method: 'PUT',
    headers,
    body: JSON.stringify({ id, ...review })
  });
  if (!response.ok) throw new Error('Failed to update review');
  return response.json();
};

const deleteReview = async (id: string, csrfToken: string | null) => {
  const headers: HeadersInit = {};
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch(`/api/admin/reviews?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) throw new Error('Failed to delete review');
  return response.json();
};

type SortField = "id" | "user_id" | "message" | "note" | "created_at";
type SortOrder = "asc" | "desc";

interface AdminReviewsClientProps {
  session: any;
}

export const AdminReviewsClient: React.FC<AdminReviewsClientProps> = ({ session }) => {
  const t = useTranslations("adminReviews");
  const { token: csrfToken } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<Review>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const itemsPerPage = 10;

  // Charger les reviews de manière asynchrone
  const loadReviews = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await getAllReviews();
      
      // Charger les données progressivement
      if (response.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = response.slice(0, 5);
        setReviews(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (response.length > 5) {
          const remainingReviews = response.slice(5);
          remainingReviews.forEach((review: Review, index: number) => {
            setTimeout(() => {
              setReviews(prev => {
                if (prev.find(r => r.id === review.id)) return prev;
                return [...prev, review];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setReviews([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setReviews([]);
      setIsInitialLoad(false);
      toast.error(t("toasts.errorLoading"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Charger les reviews au montage
  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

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
        
        const uploadResponse = await fetch('/api/admin/reviews/image', {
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

      await updateReview(selectedReview.id, { ...selectedReview, image: imagePath }, csrfToken);
      toast.success(t("toasts.reviewUpdated"));
      setIsEditOpen(false);
      setImageFile(null);
      setImagePreview(null);
      await loadReviews();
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
        await deleteReview(itemId as string, csrfToken);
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
        review.message.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [reviews, searchQuery]);

  const sortedReviews = useMemo(() => {
    return [...filteredReviews].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "id":
          comparison = (a.id as string).localeCompare(b.id as string);
          break;
        case "user_id":
          comparison = a.user_id?.localeCompare(b.user_id || "") || 0;
          break;
        case "message":
          comparison = a.message.localeCompare(b.message);
          break;
        case "note":
          comparison = a.note - (b.note as number);
          break;
        case "created_at":
          comparison =
            new Date(a.created_at as string).getTime() -
            new Date(b.created_at as string).getTime();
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
          <AdminReviewsHeader
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
          {/* Tableau avec en-têtes statiques - affiché immédiatement */}
          {loading && isInitialLoad ? (
            <div className="mt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("tableHeaders.id")}</TableHead>
                    <TableHead>{t("tableHeaders.username")}</TableHead>
                    <TableHead>{t("tableHeaders.message")}</TableHead>
                    <TableHead>{t("tableHeaders.image")}</TableHead>
                    <TableHead>{t("tableHeaders.rating")}</TableHead>
                    <TableHead>{t("tableHeaders.date")}</TableHead>
                    <TableHead>{t("tableHeaders.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Skeleton className="h-8 w-16" />
                          <Skeleton className="h-8 w-16" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="mt-6">
              <ReviewsTable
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

              {!isInitialLoad && totalPages > 1 && (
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
                      {/* Logique de pagination intelligente */}
                      {(() => {
                        const pages = [];
                        const showPages = 5; // Nombre de pages à afficher autour de la page actuelle
                        const halfShow = Math.floor(showPages / 2);
                        
                        let startPage = Math.max(1, currentPage - halfShow);
                        let endPage = Math.min(totalPages, currentPage + halfShow);
                        
                        // Ajuster si on est proche du début ou de la fin
                        if (currentPage <= halfShow) {
                          endPage = Math.min(totalPages, showPages);
                        }
                        if (currentPage > totalPages - halfShow) {
                          startPage = Math.max(1, totalPages - showPages + 1);
                        }
                        
                        // Page 1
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
                          
                          // Ellipsis si nécessaire
                          if (startPage > 2) {
                            pages.push(
                              <PaginationItem key="ellipsis-start">
                                <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
                              </PaginationItem>
                            );
                          }
                        }
                        
                        // Pages autour de la page actuelle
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
                        
                        // Dernière page
                        if (endPage < totalPages) {
                          // Ellipsis si nécessaire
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
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t("editReviewTitle")}</DialogTitle>
            <DialogDescription>{t("editReviewDescription")}</DialogDescription>
          </DialogHeader>
          {selectedReview && (
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="user_name">{t("form.username")}</Label>
                <Input
                  id="user_name"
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
                <Label htmlFor="message">{t("form.message")}</Label>
                <Textarea
                  id="message"
                  value={selectedReview.message}
                  onChange={(e) =>
                    setSelectedReview({
                      ...selectedReview,
                      message: e.target.value,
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
                          note: index + 1,
                        })
                      }
                      className="focus:outline-none"
                    >
                      <StarIcon
                        className={`size-6 ${
                          index < selectedReview.note
                            ? "text-primary fill-primary"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  ))}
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
    </>
  );
};
