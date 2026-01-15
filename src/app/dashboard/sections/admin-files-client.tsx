"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { FileRecord } from "@/types/file";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { AdminFilesHeader } from "@/components/server/blocks/admin-files-header";
import { FilesTable } from "@/components/server/blocks/files-table";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";

// Fonctions d'API pour l'administration des files
const getAllFiles = async () => {
  const response = await fetch('/api/admin/files');
  if (!response.ok) throw new Error('Failed to fetch files');
  const data = await response.json();
  return data.files;
};

const deleteFile = async (id: string) => {
  const response = await fetch(`/api/admin/files?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Failed to delete file');
  return response.json();
};

const downloadFile = async (id: string) => {
  const response = await fetch(`/api/admin/files/${id}/download`);
  if (!response.ok) throw new Error('Failed to download file');
  return response.blob();
};

const copyFileLink = async (id: string) => {
  const response = await fetch(`/api/admin/files/${id}`);
  if (!response.ok) throw new Error('Failed to get file link');
  const data = await response.json();
  return data.url as string;
};

const uploadFile = async (file: globalThis.File) => {
  const formData = new FormData();
  formData.append("file", file as unknown as Blob);
  
  const response = await fetch('/api/admin/files', {
    method: 'POST',
    body: formData
  });
  if (!response.ok) throw new Error('Failed to upload file');
  return response.json();
};

interface AdminFilesClientProps {
  session: any;
}

export const AdminFilesClient: React.FC<AdminFilesClientProps> = ({ session }) => {
  const t = useTranslations("adminFiles");
  const { deleteWithRollback } = useDeleteWithRollback<FileRecord>();
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<keyof FileRecord>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const itemsPerPage = 10;

  // Charger les files de manière asynchrone
  const loadFiles = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await getAllFiles();
      
      // Charger les données progressivement
      if (response.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = response.slice(0, 5);
        setFiles(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (response.length > 5) {
          const remainingFiles = response.slice(5);
          remainingFiles.forEach((file: FileRecord, index: number) => {
            setTimeout(() => {
              setFiles(prev => {
                if (prev.find(f => f.id === file.id)) return prev;
                return [...prev, file];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setFiles([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setFiles([]);
      setIsInitialLoad(false);
      toast.error(t("toasts.errorLoading"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Charger les files au montage
  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleSort = (field: keyof FileRecord) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleDelete = (id: string) => {
    const fileToDelete = files.find((file) => file.id === id);
    if (!fileToDelete) return;

    deleteWithRollback({
      item: fileToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteFile(itemId as string);
        setFiles((prevFiles) => prevFiles.filter((file) => file.id !== itemId));
      },
      onRestore: (item) => {
        setFiles((prevFiles) => {
          const exists = prevFiles.some((file) => file.id === item.id);
          if (!exists) {
            return [...prevFiles, item].sort((a, b) => a.id.localeCompare(b.id));
          }
          return prevFiles;
        });
      },
      successMessage: t("toasts.fileDeleted"),
      cancelMessage: "Suppression annulée",
      countdownSeconds: 5,
    });
  };

  const handleDownload = async (file: FileRecord) => {
    try {
      const blob = await downloadFile(file.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast.error(t("toasts.errorDownloading"));
    }
  };

  const handleCopyLink = async (file: FileRecord) => {
    try {
      const url = await copyFileLink(file.id);
      await navigator.clipboard.writeText(url);
      toast.success(t("toasts.linkCopied"));
    } catch (error) {
      toast.error(t("toasts.errorCopyingLink"));
    }
  };

  const handleUpload = async (file: globalThis.File) => {
    try {
      await uploadFile(file);
      toast.success(t("toasts.fileUploaded"));
      setIsUploadOpen(false);
      await loadFiles();
    } catch (error) {
      toast.error(t("toasts.errorUploading"));
    }
  };

  const filteredAndSortedFiles = useMemo(() => {
    return files
      .filter(
        (file) =>
          file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          file.type.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];

        if (typeof aValue === "string" && typeof bValue === "string") {
          return sortDirection === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        if (typeof aValue === "number" && typeof bValue === "number") {
          return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
        }

        return 0;
      });
  }, [files, searchTerm, sortField, sortDirection]);

  const totalPages = Math.ceil(filteredAndSortedFiles.length / itemsPerPage);
  const paginatedFiles = filteredAndSortedFiles.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col">
          <AdminFilesHeader
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            onUploadClick={() => setIsUploadOpen(true)}
          />
          
          <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
            <DialogTrigger asChild>
              <div></div>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("uploadFileTitle")}</DialogTitle>
              </DialogHeader>
              <div className="mt-4">
                <Input
                  type="file"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      await handleUpload(file);
                    }
                  }}
                />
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
                    <TableHead>{t("tableHeaders.name")}</TableHead>
                    <TableHead>{t("tableHeaders.type")}</TableHead>
                    <TableHead>{t("tableHeaders.size")}</TableHead>
                    <TableHead>{t("tableHeaders.dateOfCreation")}</TableHead>
                    <TableHead>{t("tableHeaders.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Skeleton className="h-8 w-8" />
                          <Skeleton className="h-8 w-8" />
                          <Skeleton className="h-8 w-8" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="mt-6">
              <FilesTable
                files={paginatedFiles}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
                onDownload={handleDownload}
                onCopyLink={handleCopyLink}
                onDelete={handleDelete}
              />

              {!isInitialLoad && totalPages > 1 && (
                <div className="mt-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() =>
                            setCurrentPage(Math.max(1, currentPage - 1))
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
                        const showPages = 5; // Number of pages to display around the current page
                        const halfShow = Math.floor(showPages / 2);
                        
                        let startPage = Math.max(1, currentPage - halfShow);
                        let endPage = Math.min(totalPages, currentPage + halfShow);
                        
                        // Adjust if we are close to the beginning or end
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
                                onClick={() => setCurrentPage(1)}
                                isActive={currentPage === 1}
                              >
                                1
                              </PaginationLink>
                            </PaginationItem>
                          );
                          
                          // Ellipsis if necessary
                          if (startPage > 2) {
                            pages.push(
                              <PaginationItem key="ellipsis-start">
                                <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
                              </PaginationItem>
                            );
                          }
                        }
                        
                        // Pages around the current page
                        for (let i = startPage; i <= endPage; i++) {
                          pages.push(
                            <PaginationItem key={i}>
                              <PaginationLink
                                onClick={() => setCurrentPage(i)}
                                isActive={currentPage === i}
                              >
                                {i}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        }
                        
                        // Last page
                        if (endPage < totalPages) {
                          // Ellipsis if necessary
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
                                onClick={() => setCurrentPage(totalPages)}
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
                            setCurrentPage(Math.min(totalPages, currentPage + 1))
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
    </>
  );
};
