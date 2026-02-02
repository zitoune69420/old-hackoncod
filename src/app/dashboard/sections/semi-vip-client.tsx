"use client";

import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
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
import { useTranslations } from "@/hooks/use-translations";

type SortField = "name" | "game_id" | "mode" | "extension" | "crack" | "client";
type SortOrder = "asc" | "desc";

interface SemiVipClientProps {
  userRoles: {
    isAdmin: boolean;
    isSemiVip: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
}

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
function useSemiVipCheatsCache() {
  const CACHE_KEY = 'hackoncod_semi_vip_cheats_cache';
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
      localStorage.removeItem(CACHE_KEY);
    }
    return null;
  }, []);

  const setCachedCheats = useCallback((data: Cheat[]) => {
    try {
      const cacheData = { data, timestamp: Date.now() };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      // Ignore error
    }
  }, []);

  const clearCache = useCallback(() => {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
      // Ignore error
    }
  }, []);

  return { getCachedCheats, setCachedCheats, clearCache };
}

export function SemiVipClient({ userRoles }: SemiVipClientProps) {
  const t = useTranslations("semiVip");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [semiVipCheats, setSemiVipCheats] = useState<Cheat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [gameTitles, setGameTitles] = useState<Record<string, string>>({});
  
  const itemsPerPage = 10;
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const { getCachedCheats, setCachedCheats, clearCache } = useSemiVipCheatsCache();

  const successSoundRef = useRef<HTMLAudioElement | null>(null);
  const errorSoundRef = useRef<HTMLAudioElement | null>(null);
  const warningSoundRef = useRef<HTMLAudioElement | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    successSoundRef.current = new Audio("/audio/success_sound.mp3");
    errorSoundRef.current = new Audio("/audio/fail_warning.mp3");
    warningSoundRef.current = new Audio("/audio/warning_sound.mp3");
    clickSoundRef.current = new Audio("/audio/click_button.mp3");
    const audios = [
      successSoundRef.current,
      errorSoundRef.current,
      warningSoundRef.current,
      clickSoundRef.current,
    ];
    audios.forEach((a) => { if (a) a.volume = 0.7; });
    return () => audios.forEach((a) => { if (a) a.pause(); });
  }, []);

  const playSound = useCallback((type: "success" | "error" | "warning" | "click") => {
    const audio =
      type === "success" ? successSoundRef.current
      : type === "error" ? errorSoundRef.current
      : type === "warning" ? warningSoundRef.current
      : clickSoundRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }, []);

  // Vérifier si l'utilisateur a accès aux cheats Semi-VIP
  const hasSemiVipAccess = userRoles.isAdmin || userRoles.isSemiVip || userRoles.isVip || userRoles.isPartner;

  // Fonction pour récupérer les titres des jeux
  const loadGameTitles = useCallback(async (gameIds: string[]) => {
    if (gameIds.length === 0) return;

    try {
      // Utiliser /api/games/all pour récupérer tous les jeux (même ceux avec displayed: false)
      // Cette route est accessible uniquement aux utilisateurs VIP/Admin/Partner
      const response = await fetch(`/api/games/all?limit=1000`);
      if (!response.ok) {
        // Si l'API all n'est pas accessible, fallback sur /api/games
        const fallbackResponse = await fetch(`/api/games?limit=1000`);
        if (!fallbackResponse.ok) {
          return;
        }
        const fallbackData = await fallbackResponse.json();
        const games = fallbackData.games || [];
        
        const titlesMap: Record<string, string> = {};
        games.forEach((game: { id: string; title: string }) => {
          if (gameIds.includes(game.id)) {
            titlesMap[game.id] = game.title;
          }
        });
        
        setGameTitles(prev => ({ ...prev, ...titlesMap }));
        return;
      }
      
      const data = await response.json();
      const games = data.games || [];
      
      // Créer un mapping game_id -> title
      const titlesMap: Record<string, string> = {};
      games.forEach((game: { id: string; title: string }) => {
        if (gameIds.includes(game.id)) {
          titlesMap[game.id] = game.title;
        }
      });
      
      setGameTitles(prev => ({ ...prev, ...titlesMap }));
    } catch (error) {
      // Ignore error
    }
  }, []);

  const loadSemiVipCheats = useCallback(async () => {
    if (!hasSemiVipAccess) {
      setSemiVipCheats([]);
      setIsInitialLoad(false);
      return;
    }

    // Check cache first
    const cachedData = getCachedCheats();
    if (cachedData) {
      // Afficher les premières données immédiatement depuis le cache
      const firstBatch = cachedData.slice(0, 5);
      setSemiVipCheats(firstBatch);
      setIsInitialLoad(false);
      
      // Charger le reste progressivement depuis le cache
      if (cachedData.length > 5) {
        const remainingCheats = cachedData.slice(5);
        remainingCheats.forEach((cheat: Cheat, index: number) => {
          setTimeout(() => {
            setSemiVipCheats(prev => {
              if (prev.find(c => c.id === cheat.id)) return prev;
              return [...prev, cheat];
            });
          }, (index + 1) * 30);
        });
      }
      
      // Charger les titres des jeux progressivement
      const gameIds = [
        ...new Set(
          (cachedData as Cheat[])
            .map((cheat) => cheat.game_id)
            .filter((id): id is string => typeof id === "string" && Boolean(id))
        ),
      ];
      loadGameTitles(gameIds);
      return;
    }

    setIsLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await fetch('/api/cheats/semi-vip');
      if (!response.ok) {
        throw new Error('Failed to fetch Semi-VIP cheats');
      }
      const data = await response.json();
      const cheats = data.cheats || [];
      
      // Charger les données progressivement
      if (cheats.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = cheats.slice(0, 5);
        setSemiVipCheats(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (cheats.length > 5) {
          const remainingCheats = cheats.slice(5);
          remainingCheats.forEach((cheat: Cheat, index: number) => {
            setTimeout(() => {
              setSemiVipCheats(prev => {
                if (prev.find(c => c.id === cheat.id)) return prev;
                return [...prev, cheat];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setSemiVipCheats([]);
        setIsInitialLoad(false);
      }
      
      setCachedCheats(cheats);
      
      // Charger les titres des jeux progressivement
      const gameIds = [
        ...new Set(
          (cheats as Cheat[])
            .map((cheat) => cheat.game_id)
            .filter((id): id is string => typeof id === "string" && Boolean(id))
        ),
      ];
      loadGameTitles(gameIds);
    } catch (error) {
      setSemiVipCheats([]);
      setIsInitialLoad(false);
      toast.error(t("toasts.errorLoading"));
      playSound("error");
    } finally {
      setIsLoading(false);
    }
  }, [hasSemiVipAccess, getCachedCheats, setCachedCheats, t, loadGameTitles, playSound]);

  useEffect(() => {
    loadSemiVipCheats();
  }, [loadSemiVipCheats]);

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
    if (cheat.link && (cheat.link.startsWith('http://') || cheat.link.startsWith('https://'))) {
      if (cheat.link.includes('supabase.co') || cheat.link.includes('supabase')) {
        window.open(cheat.link, "_blank", "noopener,noreferrer");
        toast.success(t("toasts.downloadStarted"));
        playSound("success");
        return;
      }
      
      // Si c'est une URL avec /uploads/, on essaie de la résoudre via Supabase Semi-VIP
      if (cheat.link.includes('/uploads/')) {
        const fileId = getFileIdFromLink(cheat.link);
        if (fileId) {
          try {
            const response = await fetch(`/api/cheats/semi-vip/download?id=${encodeURIComponent(fileId)}`);
            if (response.ok) {
              const data = await response.json();
              if (data.url) {
                window.open(data.url, "_blank", "noopener,noreferrer");
                toast.success(t("toasts.downloadStarted"));
                playSound("success");
                return;
              }
            }
          } catch (error) {
            // Ignore error
          }
        }
      }
      
      // Sinon URL externe normale
      window.open(cheat.link, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      playSound("success");
      return;
    }

    const fileId = cheat.link ? getFileIdFromLink(cheat.link) : null;

    if (!fileId) {
      window.open(cheat.link || '', "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      playSound("success");
      return;
    }

    try {
      const response = await fetch(`/api/cheats/semi-vip/download?id=${encodeURIComponent(fileId)}`);
      if (!response.ok) {
        throw new Error('Failed to generate Semi-VIP download URL');
      }

      const data = await response.json();
      const finalUrl = data.url || cheat.link;

      window.open(finalUrl, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      playSound("success");
    } catch (error) {
      toast.error(t("toasts.errorLoading"));
      playSound("error");
    }
  }, [t, playSound]);

  const handleSort = (field: SortField) => {
    playSound("click");
    if (field === sortField) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const filteredAndSortedCheats = useMemo(() => {
    if (!Array.isArray(semiVipCheats)) {
      return [];
    }
    
    return semiVipCheats
      .filter(
        (cheat: Cheat) =>
          cheat.name
            .toLowerCase()
            .includes(debouncedSearchQuery.toLowerCase()) ||
          cheat.mode?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) || false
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
  }, [semiVipCheats, debouncedSearchQuery, sortField, sortOrder]);

  const paginatedCheats = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedCheats.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedCheats, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedCheats.length / itemsPerPage);

  const handleRefresh = useCallback(() => {
    playSound("click");
    clearCache();
    setSemiVipCheats([]);
    setCurrentPage(1);
    setIsInitialLoad(true);
    loadSemiVipCheats();
    toast.success(t("toasts.cacheCleared"));
    playSound("success");
  }, [clearCache, loadSemiVipCheats, t, playSound]);

  // Afficher la structure statique immédiatement, même pendant le chargement
  const showSkeletons = isLoading && isInitialLoad;

  // Si l'utilisateur n'a pas accès Semi-VIP
  if (!hasSemiVipAccess) {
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
      {/* Structure statique affichée immédiatement */}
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

      {/* Tableau avec en-têtes statiques - affiché immédiatement */}
      <div className="rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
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
                onClick={() => handleSort("game_id")}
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
            {showSkeletons ? (
              // Skeletons pendant le chargement initial
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                </TableRow>
              ))
            ) : paginatedCheats.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-muted-foreground">{t("noCheatsFound")}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              // Données chargées progressivement
              paginatedCheats.map((cheat: Cheat) => (
                <TableRow key={cheat.id}>
                  <TableCell>{cheat.name}</TableCell>
                  <TableCell>
                    {cheat.game_id ? (
                      gameTitles[cheat.game_id] ? (
                        gameTitles[cheat.game_id]
                      ) : (
                        <span className="text-muted-foreground">{cheat.game_id}</span>
                      )
                    ) : (
                      'N/A'
                    )}
                  </TableCell>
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
                      onClick={() => {
                        playSound("click");
                        handleDownloadClick(cheat);
                      }}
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

      {/* Pagination - affichée seulement si nécessaire */}
      {!showSkeletons && totalPages > 1 && (
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => {
                  playSound("click");
                  setCurrentPage((prev) => Math.max(prev - 1, 1));
                }}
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
                  onClick={() => {
                    playSound("click");
                    setCurrentPage(i + 1);
                  }}
                  isActive={currentPage === i + 1}
                  className="cursor-pointer"
                >
                  {i + 1}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() => {
                  playSound("click");
                  setCurrentPage((prev) =>
                    Math.min(prev + 1, totalPages)
                  );
                }}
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
    </div>
  );
}

