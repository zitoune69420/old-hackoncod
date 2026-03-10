"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { Video } from "@/types/video";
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
  DialogTrigger,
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
import { AdminVideosHeader } from "@/components/client/blocks/admin-videos-header";
import { VideosTable } from "@/components/client/blocks/videos-table";
import { useCsrfToken } from "@/hooks/use-csrf";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";

// Fonctions d'API pour l'administration des videos
const getVideos = async () => {
  const response = await fetch('/api/admin/videos');
  if (!response.ok) throw new Error('Failed to fetch videos');
  const data = await response.json();
  return data.videos;
};

const addVideo = async (video: Omit<Video, 'id' | 'created_at' | 'updated_at'>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/videos', {
    method: 'POST',
    headers,
    body: JSON.stringify(video)
  });
  if (!response.ok) throw new Error('Failed to add video');
  return response.json();
};

const updateVideo = async (id: number, video: Omit<Video, 'id' | 'created_at' | 'updated_at'>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/videos', {
    method: 'PUT',
    headers,
    body: JSON.stringify({ id, ...video })
  });
  if (!response.ok) throw new Error('Failed to update video');
  return response.json();
};

const deleteVideo = async (id: number, csrfToken: string | null) => {
  const headers: HeadersInit = {};
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch(`/api/admin/videos?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) throw new Error('Failed to delete video');
  return response.json();
};

interface AdminVideosClientProps {
  session: any;
}

export const AdminVideosClient: React.FC<AdminVideosClientProps> = ({ session }) => {
  const t = useTranslations("adminVideos");
  const { token: csrfToken } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<Video>();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [isAddVideoOpen, setIsAddVideoOpen] = useState<boolean>(false);
  const [isEditVideoOpen, setIsEditVideoOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<keyof Video>("id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [video, setVideo] = useState<Omit<Video, 'id' | 'created_at' | 'updated_at'>>({
    title: "",
    description: "",
    image: "",
    link: "",
  });

  // Charger les videos de manière asynchrone
  const loadVideos = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await getVideos();
      
      // Charger les données progressivement
      if (response.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = response.slice(0, 5);
        setVideos(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (response.length > 5) {
          const remainingVideos = response.slice(5);
          remainingVideos.forEach((video: Video, index: number) => {
            setTimeout(() => {
              setVideos(prev => {
                if (prev.find(v => v.id === video.id)) return prev;
                return [...prev, video];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setVideos([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setVideos([]);
      setIsInitialLoad(false);
      toast.error(t("toasts.errorLoading"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Charger les videos au montage
  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const handleDelete = (id: number) => {
    const videoToDelete = videos.find((video) => Number(video.id) === id);
    if (!videoToDelete) return;

    if (!csrfToken) {
      toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
      return;
    }

    deleteWithRollback({
      item: videoToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteVideo(itemId as number, csrfToken);
        setVideos((prevVideos) => prevVideos.filter((video) => Number(video.id) !== itemId));
      },
      onRestore: (item) => {
        setVideos((prevVideos) => {
          const exists = prevVideos.some((video) => Number(video.id) === Number(item.id));
          if (!exists) {
            return [...prevVideos, item].sort((a, b) => Number(a.id) - Number(b.id));
          }
          return prevVideos;
        });
      },
      successMessage: t("toasts.videoDeleted"),
      cancelMessage: "Suppression annulée",
      countdownSeconds: 5,
    });
  };

  const handleClose = () => {
    setIsAddVideoOpen(false);
    setVideo({
      title: "",
      description: "",
      image: "",
      link: "",
    });
  };

  const handleEditClose = () => {
    setIsEditVideoOpen(false);
    setSelectedVideo(null);
  };

  const handleEditOpen = (video: Video) => {
    setSelectedVideo(video);
    setIsEditVideoOpen(true);
  };

  const addVideoFromPopup = async () => {
    if (session?.user) {
      try {
        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }
        await addVideo(video, csrfToken);
        toast.success(t("toasts.videoAdded"));
        handleClose();
        await loadVideos();
      } catch (error) {
        toast.error(t("toasts.errorAdding"));
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateVideoFromPopup = async () => {
    if (session?.user && selectedVideo) {
      try {
        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }
        await updateVideo(Number(selectedVideo.id), selectedVideo, csrfToken);
        toast.success(t("toasts.videoUpdated"));
        handleEditClose();
        await loadVideos();
      } catch (error) {
        toast.error(t("toasts.errorUpdating"));
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateVideoPopup = (updates: Partial<Omit<Video, 'id' | 'created_at' | 'updated_at'>>) => {
    setVideo((prevVideo) => ({ ...prevVideo, ...updates }));
  };

  const updateSelectedVideo = (updates: Partial<Video>) => {
    setSelectedVideo((prevVideo) =>
      prevVideo ? { ...prevVideo, ...updates } : null
    );
  };

  const handleSort = (field: keyof Video) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedVideos = useMemo(() => {
    return videos
      .filter(
        (video) =>
          video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          video.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          video.link?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];

        if (typeof aValue === "string" && typeof bValue === "string") {
          return sortDirection === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        return 0;
      });
  }, [videos, searchTerm, sortField, sortDirection]);

  const paginatedVideos = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedVideos.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedVideos, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedVideos.length / itemsPerPage);

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col">
          <AdminVideosHeader
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            onAddClick={() => setIsAddVideoOpen(true)}
          />
          <Dialog open={isAddVideoOpen} onOpenChange={setIsAddVideoOpen}>
            <DialogTrigger asChild>
              <div></div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] z-[9999]">
              <DialogHeader>
                <DialogTitle>{t("addVideoTitle")}</DialogTitle>
                <DialogDescription>
                  {t("addVideoDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">{t("form.title")}</Label>
                  <Input
                    id="title"
                    placeholder={t("form.titlePlaceholder")}
                    value={video.title}
                    onChange={(e) =>
                      updateVideoPopup({ title: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">{t("form.description")}</Label>
                  <Textarea
                    id="description"
                    placeholder={t("form.descriptionPlaceholder")}
                    value={video.description || ""}
                    onChange={(e) =>
                      updateVideoPopup({ description: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="thumbnail">{t("form.thumbnail")}</Label>
                  <Input
                    id="thumbnail"
                    placeholder={t("form.thumbnailPlaceholder")}
                    value={video.image || ""}
                    onChange={(e) =>
                      updateVideoPopup({ image: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="video_url">{t("form.videoUrl")}</Label>
                  <Input
                    id="video_url"
                    placeholder={t("form.videoUrlPlaceholder")}
                    value={video.link}
                    onChange={(e) =>
                      updateVideoPopup({ link: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={handleClose}>
                  {t("form.cancel")}
                </Button>
                <Button onClick={addVideoFromPopup}>{t("form.add")}</Button>
              </div>
            </DialogContent>
          </Dialog>
          {/* Tableau avec en-têtes statiques - affiché immédiatement */}
          {loading && isInitialLoad ? (
            <div className="mt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("tableHeaders.id")}</TableHead>
                    <TableHead>{t("tableHeaders.title")}</TableHead>
                    <TableHead>{t("tableHeaders.description")}</TableHead>
                    <TableHead>{t("tableHeaders.thumbnail")}</TableHead>
                    <TableHead>{t("tableHeaders.videoUrl")}</TableHead>
                    <TableHead>{t("tableHeaders.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-4 w-4" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <>
              <VideosTable
                videos={paginatedVideos}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
                onEdit={handleEditOpen}
                onDelete={handleDelete}
              />
              {!isInitialLoad && totalPages > 1 && (
                <Pagination className="mt-4">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(prev - 1, 1))
                        }
                        className={
                          currentPage === 1
                            ? "pointer-events-none opacity-50"
                            : ""
                        }
                      />
                    </PaginationItem>
                    {[...Array(totalPages)].map((_, index) => (
                      <PaginationItem key={index + 1}>
                        <PaginationLink
                          onClick={() => setCurrentPage(index + 1)}
                          isActive={currentPage === index + 1}
                        >
                          {index + 1}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(prev + 1, totalPages)
                          )
                        }
                        className={
                          currentPage === totalPages
                            ? "pointer-events-none opacity-50"
                            : ""
                        }
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </>
          )}
        </div>
      </div>

      <Dialog open={isEditVideoOpen} onOpenChange={handleEditClose}>
        <DialogContent className="sm:max-w-[425px] z-[9999]">
          <DialogHeader>
            <DialogTitle>{t("editVideoTitle")}</DialogTitle>
            <DialogDescription>{t("editVideoDescription")}</DialogDescription>
          </DialogHeader>
          {selectedVideo && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">{t("form.title")}</Label>
                <Input
                  id="edit-title"
                  placeholder={t("form.titlePlaceholder")}
                  value={selectedVideo.title}
                  onChange={(e) =>
                    updateSelectedVideo({ title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">{t("form.description")}</Label>
                <Textarea
                  id="edit-description"
                  placeholder={t("form.descriptionPlaceholder")}
                  value={selectedVideo.description || ""}
                  onChange={(e) =>
                    updateSelectedVideo({ description: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-thumbnail">{t("form.thumbnail")}</Label>
                <Input
                  id="edit-thumbnail"
                  placeholder={t("form.thumbnailPlaceholder")}
                  value={selectedVideo.image || ""}
                  onChange={(e) => updateSelectedVideo({ image: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-video_url">{t("form.videoUrl")}</Label>
                <Input
                  id="edit-video_url"
                  placeholder={t("form.videoUrlPlaceholder")}
                  value={selectedVideo.link}
                  onChange={(e) =>
                    updateSelectedVideo({ link: e.target.value })
                  }
                />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={handleEditClose}>
              {t("form.cancel")}
            </Button>
            <Button onClick={updateVideoFromPopup}>{t("form.save")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
