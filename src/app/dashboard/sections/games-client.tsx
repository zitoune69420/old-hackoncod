"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { 
  Gamepad2, 
  Search, 
  RotateCw, 
  ArrowUpDownIcon,
  Calendar,
  Download,
  Lightbulb
} from "lucide-react";
import { toast } from "sonner";
import { SuggestDialog } from "@/components/client/forms/suggest-dialog";
import { LoginDialog } from "@/components/client/forms/login-dialog";
import { useTranslations } from "@/hooks/use-translations";

import { Game } from "@/types/game";

interface GamesClientProps {
  userRoles: {
    isAdmin: boolean;
    isVip: boolean;
    isPartner: boolean;
  };
  session: any;
}

type SortField = "id" | "title" | "updated_at";
type SortOrder = "asc" | "desc";

// Composant Search and Filters
export function SearchAndFilters({ 
  searchQuery, 
  onSearchChange, 
  onRefresh 
}: { 
  searchQuery: string; 
  onSearchChange: (query: string) => void; 
  onRefresh: () => void; 
}) {
  const t = useTranslations("games");
  
  return (
    <div className="flex gap-3 w-1/2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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
export function GamesPagination({ 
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
function useGamesCache() {
  const CACHE_KEY = 'hackoncod_games_cache';
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  const getCachedData = useCallback(() => {
    if (typeof window === 'undefined') return null;
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION) {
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

  const setCachedData = useCallback((data: Game[]) => {
    if (typeof window === 'undefined') return;
    try {
      const cacheData = { data, timestamp: Date.now() };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
    }
  }, []);

  const clearCache = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
    }
  }, []);

  return { getCachedData, setCachedData, clearCache };
}

// Hook pour le debounce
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

export function GamesClient({ userRoles, session }: GamesClientProps) {
  const t = useTranslations("games");
  const [allGames, setAllGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isFromCache, setIsFromCache] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showSuggestDialog, setShowSuggestDialog] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  // Sons pour les toasts et clics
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

    audios.forEach((audio) => {
      if (audio) audio.volume = 0.7;
    });

    return () => {
      audios.forEach((audio) => {
        if (audio) audio.pause();
      });
    };
  }, []);

  const playSound = useCallback((type: "success" | "error" | "warning" | "click") => {
    const audio =
      type === "success"
        ? successSoundRef.current
        : type === "error"
          ? errorSoundRef.current
          : type === "warning"
            ? warningSoundRef.current
            : clickSoundRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }, []);

  const { getCachedData, setCachedData, clearCache } = useGamesCache();
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const loadGames = useCallback(async () => {
    try {
      setIsLoading(true);
      setIsInitialLoad(true);
      
      // Vérifier le cache d'abord
      const cachedData = getCachedData();
      if (cachedData && cachedData.length > 0) {
        // Afficher les premières données immédiatement depuis le cache
        const firstBatch = cachedData.slice(0, 5);
        setAllGames(firstBatch);
        setIsFromCache(true);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement depuis le cache
        if (cachedData.length > 5) {
          const remainingGames = cachedData.slice(5);
          remainingGames.forEach((game: Game, index: number) => {
            setTimeout(() => {
              setAllGames(prev => {
                // Éviter les doublons
                if (prev.find(g => g.id === game.id)) return prev;
                return [...prev, game];
              });
            }, (index + 1) * 30); // Délai progressif de 30ms par élément
          });
        }
        setIsLoading(false);
        return;
      }

      // Si pas de cache, faire l'appel API
      const response = await fetch('/api/games', { 
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch games: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.games && Array.isArray(data.games)) {
        // Charger les données progressivement
        if (data.games.length > 0) {
          // Afficher les premières données immédiatement
          const firstBatch = data.games.slice(0, 5);
          setAllGames(firstBatch);
          setIsInitialLoad(false);
          
          // Charger le reste progressivement
          if (data.games.length > 5) {
            const remainingGames = data.games.slice(5);
            remainingGames.forEach((game: Game, index: number) => {
              setTimeout(() => {
                setAllGames(prev => {
                  // Éviter les doublons
                  if (prev.find(g => g.id === game.id)) return prev;
                  return [...prev, game];
                });
              }, (index + 1) * 30); // Délai progressif de 30ms par élément
            });
          }
        } else {
          setAllGames([]);
          setIsInitialLoad(false);
        }
        
        setCachedData(data.games);
        setIsFromCache(false);
        const gamesLoadedText = t("toasts.gamesLoaded");
        toast.success(`${data.games.length} ${gamesLoadedText}`);
        playSound("success");
      } else {
        setAllGames([]);
        setIsInitialLoad(false);
        toast.error(t("toasts.noGamesData"));
        playSound("error");
      }
    } catch (error) {
      toast.error(t("toasts.errorLoading"));
      playSound("error");
      setAllGames([]);
      setIsInitialLoad(false);
    } finally {
      setIsLoading(false);
    }
  }, [getCachedData, setCachedData, t, playSound]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const processedGames = useMemo(() => {
    let filtered = allGames;

    // Filtrage par recherche
    if (debouncedSearchQuery) {
      filtered = allGames.filter((game: Game) =>
        game.title.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        (game.description && game.description.toLowerCase().includes(debouncedSearchQuery.toLowerCase()))
      );
    }

    filtered.sort((a, b) => {
      let aValue: string | number = a[sortField];
      let bValue: string | number = b[sortField];

      if (sortField === "updated_at") {
        aValue = new Date(aValue as string).getTime();
        bValue = new Date(bValue as string).getTime();
      }

      if (aValue < bValue) return sortOrder === "asc" ? -1 : 1;
      if (aValue > bValue) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginated = filtered.slice(startIndex, endIndex);

    return {
      filtered,
      paginated,
      total: filtered.length,
      totalPages: Math.ceil(filtered.length / itemsPerPage)
    };
  }, [allGames, debouncedSearchQuery, sortField, sortOrder, currentPage, itemsPerPage]);

  const handleSort = (field: SortField) => {
    playSound("click");
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setCurrentPage(1);
  };


  const handleRefresh = useCallback(() => {
    clearCache();
    setAllGames([]);
    setCurrentPage(1);
    setIsFromCache(false);
    setIsInitialLoad(true);
    loadGames();
    toast.success(t("toasts.cacheCleared"));
    playSound("success");
  }, [clearCache, loadGames, t, playSound]);

  const handleSuggestClick = () => {
    if (!session?.user) {
      setShowLoginDialog(true);
    } else {
      setShowSuggestDialog(true);
    }
  };

  const handleSubmitSuggestion = async (suggestion: string, game?: string) => {
    try {
      const response = await fetch('/api/games/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ suggestion }),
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

  // Afficher la structure statique immédiatement, même pendant le chargement
  const showSkeletons = isLoading && isInitialLoad;

  return (
    <div className="space-y-6">
      {/* Structure statique affichée immédiatement */}
      <div className="flex items-center gap-3">
        <SearchAndFilters 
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
          {t("suggestGame")}
        </Button>
      </div>

      <SuggestDialog
        open={showSuggestDialog}
        onOpenChange={setShowSuggestDialog}
        type="game"
        onSubmit={handleSubmitSuggestion}
        onPlayClick={() => playSound("click")}
      />

      <LoginDialog
        open={showLoginDialog}
        onOpenChange={setShowLoginDialog}
      />

      {/* Tableau avec en-têtes statiques - affiché immédiatement */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <div
                onClick={() => handleSort("title")}
                className="flex items-center gap-1 cursor-pointer hover:text-primary"
              >
                {t("tableHeaders.title")}
                <ArrowUpDownIcon className="h-4 w-4" />
              </div>
            </TableHead>
            <TableHead>
              <div
                className="flex items-center gap-1 cursor-pointer hover:text-primary"
              >
                {t("tableHeaders.description")}
                <ArrowUpDownIcon className="h-4 w-4" />
              </div>
            </TableHead>
            <TableHead className="px-20">{t("tableHeaders.action")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {showSkeletons ? (
            // Skeletons pendant le chargement initial
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                <TableCell>
                  <div className="flex gap-2 justify-center">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : processedGames.paginated.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center py-8">
                <div className="flex flex-col items-center gap-2">
                  <Gamepad2 className="h-8 w-8 text-muted-foreground" />
                  <p className="text-muted-foreground">{t("noGamesFound")}</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            // Données chargées progressivement
            processedGames.paginated.map((game) => (
              <TableRow key={game.id}>
                <TableCell className="font-medium">{game.title}</TableCell>
                <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                  {game.description || '-'}
                </TableCell>
                <TableCell className="justify-center">
                  <div className="flex gap-2 justify-center">
                    {game.steam && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          playSound("click");
                          window.open(game.steam ?? '', '_blank');
                        }}
                        className="flex items-center gap-2"
                      >
                        <Download className="h-4 w-4" />
                        {t("steam")}
                      </Button>
                    )}
                    {game.link && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          playSound("click");
                          window.open(game.link ?? '', '_blank');
                        }}
                        className="flex items-center gap-2"
                      >
                        <Download className="h-4 w-4" />
                        {t("download")}
                      </Button>
                    )}
                    {game.client && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          playSound("click");
                          window.open(game.client ?? '', '_blank');
                        }}
                        className="flex items-center gap-2"
                      >
                        <Download className="h-4 w-4" />
                        {t("client")}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    
      {/* Pagination - affichée seulement si nécessaire */}
      {!showSkeletons && processedGames.total > 0 && (
        <GamesPagination 
          currentPage={currentPage}
          totalPages={processedGames.totalPages}
          onPageChange={(page) => {
            playSound("click");
            setCurrentPage(page);
          }}
        />
      )}
    </div>
  );
}
