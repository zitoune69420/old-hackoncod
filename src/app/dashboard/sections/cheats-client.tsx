"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead,
  TableCaption,
} from "@/components/ui/table";
import {
  CheckIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  ArrowsUpDownIcon,
  ArrowDownTrayIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { RotateCw, Gamepad2, Filter, Download, Lightbulb } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { SuggestDialog } from "@/components/client/forms/suggest-dialog";
import { LoginDialog } from "@/components/client/forms/login-dialog";
import { Cheat } from "@/types/cheat";
import { useTranslations } from "@/hooks/use-translations";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type SortField = "id" | "name" | "mode" | "extension";
type SortOrder = "asc" | "desc";

interface CheatsClientProps {
  games: string[];
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
  session: any;
}

// Les raisons de report seront traduites dans le composant
const REPORT_REASONS_KEYS = [
  "maliciousFile",
  "outdated",
  "scam",
  "wrongDescription",
  "other",
];

// Composant Search and Filters
export function SearchAndFilters({ 
  games,
  selectedGame,
  onGameChange,
  searchQuery, 
  onSearchChange, 
  onRefresh 
}: { 
  games: string[];
  selectedGame: string;
  onGameChange: (game: string) => void;
  searchQuery: string; 
  onSearchChange: (query: string) => void; 
  onRefresh: () => void; 
}) {
  const t = useTranslations("cheats");
  
  return (
    <div className="flex gap-3 w-1/2">
      <Select onValueChange={onGameChange} value={selectedGame}>
        <SelectTrigger className="w-[280px]">
          <SelectValue placeholder={t("selectGame")} />
        </SelectTrigger>
        <SelectContent position="popper" className="z-50">
          {games.map((game) => (
            <SelectItem key={game} value={game}>
              {game}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      <div className="relative flex-1">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={t("searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>
      
      <Button
        variant="outline"
        onClick={onRefresh}
        className="flex items-center gap-2"
      >
        <RotateCw className="h-4 w-4" />
        {t("refresh")}
      </Button>
    </div>
  );
}


// Composant Pagination
export function CheatsPagination({ 
  currentPage, 
  totalPages, 
  onPageChange 
}: { 
  currentPage: number; 
  totalPages: number; 
  onPageChange: (page: number) => void; 
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-4">
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className={
                currentPage === 1
                  ? "pointer-events-none opacity-50"
                  : "cursor-pointer"
              }
            />
          </PaginationItem>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <PaginationItem key={page}>
              <PaginationLink
                onClick={() => onPageChange(page)}
                isActive={currentPage === page}
                className="cursor-pointer"
              >
                {page}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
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
  );
}

// Hook personnalisé pour le cache
function useCheatsCache() {
  const CACHE_KEY = 'hackoncod_cheats_cache';
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  const getCachedCheats = useCallback((game: string) => {
    try {
      const cached = localStorage.getItem(`${CACHE_KEY}_${game}`);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const now = Date.now();
        if (now - timestamp < CACHE_DURATION) {
          return data;
        } else {
          localStorage.removeItem(`${CACHE_KEY}_${game}`);
        }
      }
    } catch (error) {
      localStorage.removeItem(`${CACHE_KEY}_${game}`);
    }
    return null;
  }, []);

  const setCachedCheats = useCallback((game: string, data: Cheat[]) => {
    try {
      const cacheData = { data, timestamp: Date.now() };
      localStorage.setItem(`${CACHE_KEY}_${game}`, JSON.stringify(cacheData));
    } catch (error) {
    }
  }, []);

  const clearCache = useCallback(() => {
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith(CACHE_KEY)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
    }
  }, []);

  return { getCachedCheats, setCachedCheats, clearCache };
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

// Composant principal
export default function CheatsClient({ games, userRoles, session }: CheatsClientProps) {
  const t = useTranslations("cheats");
  const tReport = useTranslations("cheats.reportDialog");
  const [selectedGame, setSelectedGame] = useState<string>("Call of Duty: Black Ops 3");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [allCheats, setAllCheats] = useState<Cheat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [showSuggestDialog, setShowSuggestDialog] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportCheat, setReportCheat] = useState<Cheat | null>(null);
  const [reportReason, setReportReason] = useState<string>("");
  const [reportComment, setReportComment] = useState<string>("");
  const [isReporting, setIsReporting] = useState(false);

  // Sons pour les toasts et clics
  const successSoundRef = useRef<HTMLAudioElement | null>(null);
  const errorSoundRef = useRef<HTMLAudioElement | null>(null);
  const warningSoundRef = useRef<HTMLAudioElement | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Précharger les sons (fichiers dans public/audio)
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

    audios.forEach((audio) => {
      if (audio) {
        audio.volume = 0.7;
      }
    });

    return () => {
      audios.forEach((audio) => {
        if (audio) {
          audio.pause();
        }
      });
    };
  }, []);

  const playSound = useCallback((type: "success" | "error" | "warning" | "click") => {
    let audio: HTMLAudioElement | null = null;

    if (type === "success") {
      audio = successSoundRef.current;
    } else if (type === "error") {
      audio = errorSoundRef.current;
    } else if (type === "warning") {
      audio = warningSoundRef.current;
    } else if (type === "click") {
      audio = clickSoundRef.current;
    }

    if (!audio) return;

    try {
      audio.currentTime = 0;
      audio.play().catch(() => {
        // Ignorer les erreurs de lecture (ex: autoplay bloqué)
      });
    } catch {
      // Sécurité supplémentaire
    }
  }, []);

  const itemsPerPage = 10;
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const { getCachedCheats, setCachedCheats, clearCache } = useCheatsCache();

  const loadCheats = useCallback(async (game: string) => {
    if (!game) {
      setAllCheats([]);
      setIsInitialLoad(false);
      return;
    }

    // Check cache first
    const cachedData = getCachedCheats(game);
    if (cachedData) {
      // Afficher les premières données immédiatement depuis le cache
      const firstBatch = cachedData.slice(0, 5);
      setAllCheats(firstBatch);
      setIsInitialLoad(false);
      
      // Charger le reste progressivement depuis le cache
      if (cachedData.length > 5) {
        const remainingCheats = cachedData.slice(5);
        remainingCheats.forEach((cheat: Cheat, index: number) => {
          setTimeout(() => {
            setAllCheats(prev => {
              // Éviter les doublons
              if (prev.find(c => c.id === cheat.id)) return prev;
              return [...prev, cheat];
            });
          }, (index + 1) * 30); // Délai progressif de 30ms par élément
        });
      }
      return;
    }

    setIsLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await fetch(`/api/cheats?game=${encodeURIComponent(game)}`);
      if (!response.ok) {
        throw new Error('Failed to fetch cheats');
      }
      const data = await response.json();
      
      // Charger les données progressivement
      if (data.cheats && data.cheats.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = data.cheats.slice(0, 5);
        setAllCheats(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (data.cheats.length > 5) {
          const remainingCheats = data.cheats.slice(5);
          remainingCheats.forEach((cheat: Cheat, index: number) => {
            setTimeout(() => {
              setAllCheats(prev => {
                // Éviter les doublons
                if (prev.find(c => c.id === cheat.id)) return prev;
                return [...prev, cheat];
              });
            }, (index + 1) * 30); // Délai progressif de 30ms par élément
          });
        }
      } else {
        setAllCheats([]);
        setIsInitialLoad(false);
      }
      
      setCachedCheats(game, data.cheats);
    } catch (error) {
      setAllCheats([]);
      setIsInitialLoad(false);
      toast.error("Error loading cheats");
      playSound("error");
    } finally {
      setIsLoading(false);
    }
  }, [getCachedCheats, setCachedCheats, playSound]);

  // Initialiser le jeu sélectionné à "bo3" si disponible
  useEffect(() => {
    if (games.length > 0 && selectedGame === "bo3" && games.includes("bo3")) {
      // "bo3" est déjà sélectionné et existe dans la liste, rien à faire
      return;
    } else if (games.length > 0 && games.includes("bo3")) {
      // "bo3" existe dans la liste mais n'est pas sélectionné, le sélectionner
      setSelectedGame("bo3");
    }
  }, [games]);

  useEffect(() => {
    // Réinitialiser l'état lors du changement de jeu
    setAllCheats([]);
    setCurrentPage(1);
    setIsInitialLoad(true);
    loadCheats(selectedGame);
  }, [selectedGame, loadCheats]);

  const handleDownloadClick = useCallback(async (cheat: Cheat) => {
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

    if (!cheat.link) {
      toast.error(t("toasts.noLinkAvailable"));
      playSound("error");
      return;
    }

    let finalUrl = cheat.link;
    
    // Si le lien est déjà une URL Supabase, on l'utilise directement
    if (cheat.link.startsWith('http://') || cheat.link.startsWith('https://')) {
      if (cheat.link.includes('supabase.co') || cheat.link.includes('supabase')) {
        // C'est déjà une URL Supabase, on l'utilise directement
        window.open(finalUrl, "_blank", "noopener,noreferrer");
        toast.success(t("toasts.downloadStarted"));
        playSound("success");
        return;
      }
      
      // Si c'est une URL qui contient /uploads/, on essaie de la résoudre via Supabase
      if (cheat.link.includes('/uploads/')) {
        const fileId = getFileIdFromLink(cheat.link);
        if (fileId) {
          try {
            const response = await fetch(`/api/files/download?id=${encodeURIComponent(fileId)}`);
            if (response.ok) {
              const data = await response.json();
              if (data.url) {
                finalUrl = data.url;
                window.open(finalUrl, "_blank", "noopener,noreferrer");
                toast.success(t("toasts.downloadStarted"));
                playSound("success");
                return;
              }
            } else {
              const errorData = await response.json().catch(() => null);
              // Si ça échoue, on essaie quand même avec le lien original
            }
          } catch (error) {
            // Si ça échoue, on essaie quand même avec le lien original
          }
        }
      }
      
      // Sinon c'est une URL externe normale, on l'utilise directement
      window.open(finalUrl, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      playSound("success");
      return;
    }

    // Sinon (lien relatif comme /uploads/file.zip), on essaie d'extraire le nom de fichier et de le résoudre via Supabase
    const fileId = getFileIdFromLink(cheat.link);

    if (fileId) {
      try {
        const response = await fetch(`/api/files/download?id=${encodeURIComponent(fileId)}`);
        if (response.ok) {
          const data = await response.json();
          if (data.url) {
            finalUrl = data.url;
          }
        } else {
          // Si l'API retourne une erreur, on log pour debug mais on continue avec le lien original
          const errorData = await response.json().catch(() => null);
        }
      } catch (error) {
        // On continue avec le lien original
      }
    }

    window.open(finalUrl, "_blank", "noopener,noreferrer");
    toast.success(t("toasts.downloadStarted"));
    playSound("success");
  }, [t, playSound]);

  const handleSort = (field: SortField) => {
    if (field === sortField) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const processedCheats = useMemo(() => {
    const accessibleCheats = allCheats.filter((cheat: Cheat) => !cheat.vip);

    const filtered = accessibleCheats.filter((cheat: Cheat) =>
      cheat.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
      (cheat.mode && cheat.mode.toLowerCase().includes(debouncedSearchQuery.toLowerCase()))
    );

    const sorted = filtered.sort((a: Cheat, b: Cheat) => {
      const aValue = a[sortField];
      const bValue = b[sortField];

      if (typeof aValue === "string" && typeof bValue === "string") {
        return sortOrder === "asc"
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      return 0;
    });

    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginated = sorted.slice(startIndex, startIndex + itemsPerPage);

    return { paginated, total: sorted.length };
  }, [allCheats, debouncedSearchQuery, sortField, sortOrder, currentPage, userRoles]);

  const totalPages = Math.ceil(processedCheats.total / itemsPerPage);

  const handleRefresh = useCallback(() => {
    clearCache();
    if (selectedGame) {
      loadCheats(selectedGame);
    }
    toast.success(t("toasts.cacheCleared"));
    playSound("success");
  }, [clearCache, selectedGame, loadCheats, t, playSound]);

  const handleSuggestClick = () => {
    if (!session?.user) {
      setShowLoginDialog(true);
    } else {
      setShowSuggestDialog(true);
    }
  };

  const handleSubmitSuggestion = async (suggestion: string, game?: string, requestGameAddition?: boolean) => {
    try {
      const response = await fetch('/api/cheats/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ suggestion, game, requestGameAddition }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || t("toasts.suggestionError"));
      }
      toast.success(t("toasts.suggestionSubmitted"));
      playSound("success");
    } catch (error) {
      toast.error(t("toasts.suggestionError"));
      playSound("error");
      throw error;
    }
  };

  const handleReportClick = (cheat: Cheat) => {
    if (!session?.user) {
      setShowLoginDialog(true);
      return;
    }
    setReportCheat(cheat);
    setReportReason("");
    setReportComment("");
    setShowReportDialog(true);
  };

  const handleSubmitReport = async () => {
    // Vérifier que l'utilisateur est connecté
    if (!session?.user) {
      setShowReportDialog(false);
      setShowLoginDialog(true);
      return;
    }

    if (!reportCheat) return;
    if (!reportReason) {
      toast.error(tReport("errorSelectReason"));
      playSound("error");
      return;
    }

    setIsReporting(true);
    try {
      const response = await fetch("/api/cheats/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cheatId: reportCheat.id,
          cheatName: reportCheat.name,
          game: selectedGame, // Le game est maintenant passé via selectedGame
          reason: reportReason,
          comment: reportComment,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        
        // Si erreur d'authentification, afficher le popup de login
        if (response.status === 401) {
          setShowReportDialog(false);
          setShowLoginDialog(true);
          toast.error(tReport("errorLogin"));
          playSound("error");
          return;
        }
        
        throw new Error(error?.error || "Failed to send report");
      }

      toast.success(tReport("success"));
      setShowReportDialog(false);
      setReportCheat(null);
      setReportReason("");
      setReportComment("");
    } catch (error) {
      toast.error(tReport("error"));
      playSound("error");
    } finally {
      setIsReporting(false);
    }
  };

  // Afficher la structure statique immédiatement, même pendant le chargement
  const showSkeletons = isLoading && isInitialLoad;

  return (
    <div className="space-y-6">
      {/* Structure statique affichée immédiatement */}
      <div className="flex items-center gap-3">
        <SearchAndFilters 
          games={games}
          selectedGame={selectedGame}
          onGameChange={(game) => {
            playSound("click");
            setSelectedGame(game);
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRefresh={() => {
            playSound("click");
            handleRefresh();
          }}
        />
        <Button
          variant="outline"
          onClick={() => {
            playSound("click");
            handleSuggestClick();
          }}
          className="flex items-center gap-2 whitespace-nowrap"
        >
          <Lightbulb className="h-4 w-4" />
          {t("suggestCheat")}
        </Button>
      </div>

      <SuggestDialog
        open={showSuggestDialog}
        onOpenChange={setShowSuggestDialog}
        type="cheat"
        onSubmit={handleSubmitSuggestion}
        games={games}
        onPlayClick={() => playSound("click")}
      />

      <LoginDialog
        open={showLoginDialog}
        onOpenChange={setShowLoginDialog}
      />

      <Dialog
        open={showReportDialog}
        onOpenChange={(open) => {
          if (!isReporting) {
            // Vérifier que l'utilisateur est toujours connecté avant d'ouvrir le dialog
            if (open && !session?.user) {
              setShowLoginDialog(true);
              return;
            }
            setShowReportDialog(open);
            if (!open) {
              setReportCheat(null);
              setReportReason("");
              setReportComment("");
            }
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{tReport("title")}</DialogTitle>
            <DialogDescription>
              {tReport("description")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="reason">{tReport("reasonLabel")}</Label>
              <Select
                value={reportReason}
                onValueChange={(v) => {
                  playSound("click");
                  setReportReason(v);
                }}
                disabled={isReporting}
              >
                <SelectTrigger id="reason">
                  <SelectValue placeholder={tReport("reasonPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_REASONS_KEYS.map((reasonKey) => (
                    <SelectItem key={reasonKey} value={reasonKey}>
                      {tReport(`reasons.${reasonKey}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="comment">{tReport("commentLabel")}</Label>
              <Textarea
                id="comment"
                value={reportComment}
                onChange={(e) => setReportComment(e.target.value)}
                placeholder={tReport("commentPlaceholder")}
                rows={4}
                disabled={isReporting}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                playSound("click");
                if (!isReporting) {
                  setShowReportDialog(false);
                  setReportCheat(null);
                  setReportReason("");
                  setReportComment("");
                }
              }}
              disabled={isReporting}
            >
              {tReport("cancel")}
            </Button>
            <Button
              onClick={() => {
                playSound("click");
                handleSubmitReport();
              }}
              disabled={!reportReason || isReporting}
            >
              {isReporting ? tReport("sending") : tReport("send")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Tableau avec en-têtes statiques - affiché immédiatement */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <div
                onClick={() => {
                  playSound("click");
                  handleSort("name");
                }}
                className="flex items-center gap-1 cursor-pointer hover:text-primary"
              >
                {t("tableHeaders.name")}
                <ArrowsUpDownIcon className="h-4 w-4" />
              </div>
            </TableHead>
            <TableHead>
              <div
                onClick={() => {
                  playSound("click");
                  handleSort("mode");
                }}
                className="flex items-center gap-1 cursor-pointer hover:text-primary"
              >
                {t("tableHeaders.mode")}
                <ArrowsUpDownIcon className="h-4 w-4" />
              </div>
            </TableHead>
            <TableHead>
              <div
                onClick={() => {
                  playSound("click");
                  handleSort("extension");
                }}
                className="flex items-center gap-1 cursor-pointer hover:text-primary"
              >
                {t("tableHeaders.extension")}
                <ArrowsUpDownIcon className="h-4 w-4" />
              </div>
            </TableHead>
            <TableHead>{t("tableHeaders.crack")}</TableHead>
            <TableHead>{t("tableHeaders.client")}</TableHead>
            <TableHead className="text-end">{t("tableHeaders.action")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {showSkeletons ? (
            // Skeletons pendant le chargement initial
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : processedCheats.paginated.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8">
                <div className="flex flex-col items-center gap-2">
                  <Gamepad2 className="h-8 w-8 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    {selectedGame ? t("noCheatsFound") : t("selectGameToViewCheats") || "Sélectionnez un jeu pour voir les cheats"}
                  </p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            // Données chargées progressivement
            processedCheats.paginated.map((cheat) => (
              <TableRow key={cheat.id}>
                <TableCell className="font-medium">{cheat.name}</TableCell>
                <TableCell>
                  <Badge variant="outline">{cheat.mode}</Badge>
                </TableCell>
                <TableCell className="font-mono text-sm">{cheat.extension}</TableCell>
                <TableCell>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        {cheat.crack ? (
                          <CheckIcon className="h-4 w-4 text-green-500" />
                        ) : (
                          <XMarkIcon className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{cheat.crack ? t("tableValues.yes") : t("tableValues.no")}</p>
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        {cheat.client ? (
                          <CheckIcon className="h-4 w-4 text-green-500" />
                        ) : (
                          <XMarkIcon className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{cheat.client ? t("tableValues.yes") : t("tableValues.no")}</p>
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2 justify-end">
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        playSound("click");
                        handleReportClick(cheat);
                      }}
                      className="flex items-center gap-2"
                    >
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {t("report")}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      
      {/* Pagination - affichée seulement si nécessaire */}
      {!showSkeletons && processedCheats.total > 0 && (
        <CheatsPagination 
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => {
            playSound("click");
            setCurrentPage(page);
          }}
        />
      )}
    </div>
  );
}
