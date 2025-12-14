"use client";

import React, { useMemo, useState, useCallback, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Cheat } from "@/types/cheat";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import {
  ArrowsUpDownIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { RotateCw } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from "sonner";
import { VipClientProps, SortField, SortOrder } from "@/types/vip";
import { useTranslations } from "@/hooks/use-translations";

// Hook personnalisé pour le debounce
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Hook personnalisé pour le cache
function useVipCheatsCache() {
  const CACHE_KEY = 'hackoncod_vip_cheats_cache';
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  const getCachedCheats = useCallback(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const now = Date.now();
        if (now - timestamp < CACHE_DURATION) {
          return data;
        } else {
          localStorage.removeItem(CACHE_KEY);
        }
      }
    } catch (error) {
      console.error("Error");
      localStorage.removeItem(CACHE_KEY);
    }
    return null;
  }, []);

  const setCachedCheats = useCallback((data: Cheat[]) => {
    try {
      const cacheData = { data, timestamp: Date.now() };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      console.error("Error");
    }
  }, []);

  const clearCache = useCallback(() => {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
      console.error("Error");
    }
  }, []);

  return { getCachedCheats, setCachedCheats, clearCache };
}

// Interface pour les fichiers de la table SQL
interface FileFromDB {
  id: number;
  name: string;
  link: string;
  extension: string;
  date_creation: string;
}

export function VipClient({ userRoles }: VipClientProps) {
  const t = useTranslations("vip");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [vipCheats, setVipCheats] = useState<Cheat[]>([]);
  const [files, setFiles] = useState<FileFromDB[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  
  const itemsPerPage = 10;
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const { getCachedCheats, setCachedCheats, clearCache } = useVipCheatsCache();

  // Vérifier si l'utilisateur a accès aux cheats VIP
  const hasVipAccess = userRoles.isAdmin || userRoles.isVip || userRoles.isPartner;

  // Créer le client Supabase côté client lors de l'ouverture de la page
  const supabase = useMemo(() => {
    return createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_KEY!
    );
  }, []);

  // Fonction pour charger les fichiers depuis la table SQL
  const loadFiles = useCallback(async () => {
    if (!hasVipAccess) {
      setFiles([]);
      return;
    }

    setIsLoadingFiles(true);
    try {
      const { data, error } = await supabase
        .from("files")
        .select("*")
        .order("date_creation", { ascending: false });

      if (error) {
        console.error("Erreur lors de la récupération des fichiers:", error);
        toast.error("Erreur lors du chargement des fichiers");
        setFiles([]);
        return;
      }

      setFiles(data || []);
    } catch (error) {
      console.error("Erreur lors du chargement des fichiers:", error);
      toast.error("Erreur lors du chargement des fichiers");
      setFiles([]);
    } finally {
      setIsLoadingFiles(false);
    }
  }, [hasVipAccess, supabase]);

  const loadVipCheats = useCallback(async () => {
    if (!hasVipAccess) {
      setVipCheats([]);
      return;
    }

    // Check cache first
    const cachedData = getCachedCheats();
    if (cachedData) {
      setVipCheats(cachedData);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/cheats/vip');
      if (!response.ok) {
        throw new Error('Failed to fetch VIP cheats');
      }
      const data = await response.json();
      setVipCheats(data.cheats || []);
      setCachedCheats(data.cheats || []);
    } catch (error) {
      console.error("Error");
      setVipCheats([]);
      toast.error(t("toasts.errorLoading"));
    } finally {
      setIsLoading(false);
    }
  }, [hasVipAccess, getCachedCheats, setCachedCheats, t]);

  useEffect(() => {
    loadVipCheats();
    loadFiles();
  }, [loadVipCheats, loadFiles]);

  const handleDownloadClick = useCallback(async (cheat: Cheat) => {
    // Fonction utilitaire pour extraire l'ID de fichier depuis le lien
    const getFileIdFromLink = (link: string): string | null => {
      try {
        const parsed = new URL(link);
        const segments = parsed.pathname.split('/').filter(Boolean);
        return segments[segments.length - 1] || null;
      } catch {
        if (link.includes('/')) {
          const segments = link.split('/').filter(Boolean);
          return segments[segments.length - 1] || null;
        }
        return link || null;
      }
    };

    // Si c'est déjà une URL Supabase, on l'utilise directement
    if (cheat.link.startsWith('http://') || cheat.link.startsWith('https://')) {
      if (cheat.link.includes('supabase.co') || cheat.link.includes('supabase')) {
        window.open(cheat.link, "_blank", "noopener,noreferrer");
        toast.success(t("toasts.downloadStarted"));
        return;
      }
      
      // Si c'est une URL avec /uploads/, on essaie de la résoudre via Supabase VIP
      if (cheat.link.includes('/uploads/')) {
        const fileId = getFileIdFromLink(cheat.link);
        if (fileId) {
          try {
            const response = await fetch(`/api/cheats/vip/download?id=${encodeURIComponent(fileId)}`);
            if (response.ok) {
              const data = await response.json();
              if (data.url) {
                window.open(data.url, "_blank", "noopener,noreferrer");
                toast.success(t("toasts.downloadStarted"));
                return;
              }
            }
          } catch (error) {
            console.warn('Error resolving VIP file:', error);
          }
        }
      }
      
      // Sinon URL externe normale
      window.open(cheat.link, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      return;
    }

    const fileId = getFileIdFromLink(cheat.link);

    if (!fileId) {
      window.open(cheat.link, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      return;
    }

    try {
      const response = await fetch(`/api/cheats/vip/download?id=${encodeURIComponent(fileId)}`);
      if (!response.ok) {
        throw new Error('Failed to generate VIP download URL');
      }

      const data = await response.json();
      const finalUrl = data.url || cheat.link;

      window.open(finalUrl, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
    } catch (error) {
      console.error("Error downloading VIP cheat:", error);
      toast.error(t("toasts.errorLoading"));
    }
  }, [t]);

  const handleSort = (field: SortField) => {
    if (field === sortField) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const filteredAndSortedCheats = useMemo(() => {
    if (!Array.isArray(vipCheats)) {
      return [];
    }
    
    return vipCheats
      .filter(
        (cheat: Cheat) =>
          cheat.name
            .toLowerCase()
            .includes(debouncedSearchQuery.toLowerCase()) ||
          cheat.mode.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
      )
      .sort((a: Cheat, b: Cheat) => {
        const aValue = a[sortField];
        const bValue = b[sortField];

        if (typeof aValue === "string" && typeof bValue === "string") {
          return sortOrder === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        return 0;
      });
  }, [vipCheats, debouncedSearchQuery, sortField, sortOrder]);

  const paginatedCheats = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedCheats.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedCheats, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedCheats.length / itemsPerPage);

  const handleRefresh = useCallback(() => {
    clearCache();
    loadVipCheats();
    loadFiles();
    toast.success(t("toasts.cacheCleared"));
  }, [clearCache, loadVipCheats, loadFiles, t]);

  // Fonction pour télécharger un fichier
  const handleFileDownload = useCallback(async (file: FileFromDB) => {
    try {
      console.log('📥 [VIP Client] Téléchargement fichier:', file.name);
      console.log('🔗 [VIP Client] Lien:', file.link);
      
      // Utiliser l'API pour générer un lien signé avec durée courte
      const response = await fetch(`/api/files/vip/download?link=${encodeURIComponent(file.link)}`);
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("Accès VIP requis");
        } else {
          toast.error("Erreur lors du téléchargement");
        }
        console.error('❌ [VIP Client] Erreur API:', response.status, response.statusText);
        return;
      }

      const data = await response.json();
      if (data.url) {
        console.log('✅ [VIP Client] Lien signé généré, ouverture...');
        window.open(data.url, "_blank", "noopener,noreferrer");
        toast.success(t("toasts.downloadStarted"));
      } else {
        console.error('❌ [VIP Client] Pas d\'URL dans la réponse');
        toast.error("Erreur lors du téléchargement");
      }
    } catch (error) {
      console.error("💥 [VIP Client] Erreur lors du téléchargement:", error);
      toast.error("Erreur lors du téléchargement");
    }
  }, [t]);

  // Si l'utilisateur n'a pas accès VIP
  if (!hasVipAccess) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
        <div className="flex flex-col items-center justify-center py-12">
          <h1 className="text-2xl font-bold mb-4">{t("accessRequired")}</h1>
          <p className="text-muted-foreground text-center mb-6">
            {t("accessRequiredDescription")}
          </p>
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
            <p className="text-sm">
              <strong>{t("accessRequiredNote")}</strong>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex gap-3">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 w-[200px]"
            />
          </div>
          <Button
            variant="outline"
            onClick={handleRefresh}
            className="flex items-center gap-2"
          >
            <RotateCw className="h-4 w-4" />
            {t("refresh")}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("id")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.id")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.name")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("call_of_duty")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.game")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("mode")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.mode")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("extension")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.extension")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("crack")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.crack")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("client")}
                  >
                    <div className="flex items-center gap-1">
                      {t("tableHeaders.client")}
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead>{t("tableHeaders.download")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedCheats.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-muted-foreground">{t("noCheatsFound")}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedCheats.map((cheat: Cheat) => (
                    <TableRow key={cheat.id}>
                      <TableCell>{cheat.id}</TableCell>
                      <TableCell>{cheat.name}</TableCell>
                      <TableCell>{cheat.call_of_duty}</TableCell>
                      <TableCell>{cheat.mode}</TableCell>
                      <TableCell>{cheat.extension}</TableCell>
                      <TableCell>
                        {cheat.crack ? (
                          <CheckIcon className="h-4 w-4 text-green-400" />
                        ) : (
                          <XMarkIcon className="h-4 w-4 text-red-400" />
                        )}
                      </TableCell>
                      <TableCell>
                        {cheat.client ? (
                          <CheckIcon className="h-4 w-4 text-green-400" />
                        ) : (
                          <XMarkIcon className="h-4 w-4 text-red-400" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadClick(cheat)}
                          className="flex items-center gap-2"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4" />
                          {t("download")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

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
                        : "cursor-pointer"
                    }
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
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(prev + 1, totalPages)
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
          )}
        </>
      )}

      {/* Section des fichiers */}
      <div className="space-y-4 mt-8">
        <h2 className="text-2xl font-bold">Fichiers disponibles</h2>
        {isLoadingFiles ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <Skeleton className="h-12 w-12" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-[250px]" />
                  <Skeleton className="h-4 w-[200px]" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Lien</TableHead>
                  <TableHead>Extension</TableHead>
                  <TableHead>Date de création</TableHead>
                  <TableHead>Télécharger</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {files.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-muted-foreground">Aucun fichier disponible</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  files.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell>{file.id}</TableCell>
                      <TableCell>{file.name}</TableCell>
                      <TableCell className="max-w-xs truncate">{file.link}</TableCell>
                      <TableCell>{file.extension}</TableCell>
                      <TableCell>
                        {new Date(file.date_creation).toLocaleDateString("fr-FR")}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleFileDownload(file)}
                          className="flex items-center gap-2"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4" />
                          Télécharger
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
