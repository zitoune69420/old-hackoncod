"use client";

import React, { useState, useMemo } from "react";
import { Video } from "@/types/video";
import { Skeleton } from "@/components/ui/skeleton";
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
import { AdminVideosHeader } from "@/components/server/blocks/admin-videos-header";
import { VideosTable } from "@/components/server/blocks/videos-table";

// Fonctions d'API pour l'administration des videos
const getVideos = async () => {
  const response = await fetch('/api/admin/videos');
  if (!response.ok) throw new Error('Failed to fetch videos');
  const data = await response.json();
  return data.videos;
};

const addVideo = async (video: Omit<Video, 'id' | 'created_at' | 'updated_at'>) => {
  const response = await fetch('/api/admin/videos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(video)
  });
  if (!response.ok) throw new Error('Failed to add video');
  return response.json();
};

const updateVideo = async (id: number, video: Omit<Video, 'id' | 'created_at' | 'updated_at'>) => {
  const response = await fetch('/api/admin/videos', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...video })
  });
  if (!response.ok) throw new Error('Failed to update video');
  return response.json();
};

const deleteVideo = async (id: number) => {
  const response = await fetch(`/api/admin/videos?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Failed to delete video');
  return response.json();
};

interface AdminVideosClientProps {
  session: any;
  initialVideos: Video[];
}

export const AdminVideosClient: React.FC<AdminVideosClientProps> = ({ session, initialVideos }) => {
  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [loading, setLoading] = useState(false);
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
    img: "",
    link: "",
  });

  const handleDelete = async (id: number) => {
    try {
      await deleteVideo(id);
      setVideos(videos.filter((video) => Number(video.id) !== id));
      toast.success("Video deleted successfully");
    } catch (error) {
      toast.error("Error deleting video");
    }
  };

  const handleClose = () => {
    setIsAddVideoOpen(false);
    setVideo({
      title: "",
      description: "",
      img: "",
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
        await addVideo(video);
        toast.success("Video added successfully");
        handleClose();
        const response = await getVideos();
        setVideos(response);
      } catch (error) {
        console.error("Error adding video:", error);
        toast.error("Error adding video");
      }
    } else {
      toast.error("You are not logged in");
    }
  };

  const updateVideoFromPopup = async () => {
    if (session?.user && selectedVideo) {
      try {
        await updateVideo(Number(selectedVideo.id), selectedVideo);
        toast.success("Video updated successfully");
        handleEditClose();
        const response = await getVideos();
        setVideos(response);
      } catch (error) {
        toast.error("Error updating video");
      }
    } else {
      toast.error("You are not logged in");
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
                <DialogTitle>Add Video</DialogTitle>
                <DialogDescription>
                  Add a new video to the list.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    placeholder="Enter title"
                    value={video.title}
                    onChange={(e) =>
                      updateVideoPopup({ title: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Enter description"
                    value={video.description}
                    onChange={(e) =>
                      updateVideoPopup({ description: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="thumbnail">Thumbnail</Label>
                  <Input
                    id="thumbnail"
                    placeholder="Enter thumbnail URL"
                    value={video.img}
                    onChange={(e) =>
                      updateVideoPopup({ img: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="video_url">Video URL</Label>
                  <Input
                    id="video_url"
                    placeholder="Enter video URL"
                    value={video.link}
                    onChange={(e) =>
                      updateVideoPopup({ link: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button onClick={addVideoFromPopup}>Add</Button>
              </div>
            </DialogContent>
          </Dialog>
          {loading ? (
            <div className="mt-6 space-y-4">
              {[...Array(5)].map((_, index) => (
                <div key={index} className="flex gap-4 items-center">
                  <Skeleton className="h-4 w-[20%]" />
                  <Skeleton className="h-4 w-[140%]" />
                  <Skeleton className="h-4 w-[140%]" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[80%]" />
                </div>
              ))}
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
              {totalPages > 1 && (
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
            <DialogTitle>Edit Video</DialogTitle>
            <DialogDescription>Edit video information.</DialogDescription>
          </DialogHeader>
          {selectedVideo && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  placeholder="Enter title"
                  value={selectedVideo.title}
                  onChange={(e) =>
                    updateSelectedVideo({ title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  placeholder="Enter description"
                  value={selectedVideo.description}
                  onChange={(e) =>
                    updateSelectedVideo({ description: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-thumbnail">Thumbnail</Label>
                <Input
                  id="edit-thumbnail"
                  placeholder="Enter thumbnail URL"
                  value={selectedVideo.img}
                  onChange={(e) => updateSelectedVideo({ img: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-video_url">Video URL</Label>
                <Input
                  id="edit-video_url"
                  placeholder="Enter video URL"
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
              Cancel
            </Button>
            <Button onClick={updateVideoFromPopup}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
