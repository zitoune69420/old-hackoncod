"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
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
      console.error('Error reading games cache:', error);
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
      console.error('Error caching games data:', error);
    }
  }, []);

  const clearCache = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
      console.error('Error clearing games cache:', error);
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
  const [isFromCache, setIsFromCache] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showSuggestDialog, setShowSuggestDialog] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  const { getCachedData, setCachedData, clearCache } = useGamesCache();
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const loadGames = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Vérifier le cache d'abord
      const cachedData = getCachedData();
      if (cachedData && cachedData.length > 0) {
        setAllGames(cachedData);
        setIsFromCache(true);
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
        setAllGames(data.games);
        setCachedData(data.games);
        setIsFromCache(false);
        const gamesLoadedText = t("toasts.gamesLoaded");
        toast.success(`${data.games.length} ${gamesLoadedText}`);
      } else {
        console.error('Invalid API response format:', data);
        setAllGames([]);
        toast.error(t("toasts.noGamesData"));
      }
    } catch (error) {
      console.error('Error loading games:', error);
      toast.error(t("toasts.errorLoading"));
      setAllGames([]);
    } finally {
      setIsLoading(false);
    }
  }, [getCachedData, setCachedData, t]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const processedGames = useMemo(() => {
    let filtered = allGames;

    // Filtrage par recherche
    if (debouncedSearchQuery) {
      filtered = allGames.filter((game: Game) =>
        game.title.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        game.description.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
      );
    }

    filtered.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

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
    setIsFromCache(false);
    loadGames();
  }, [clearCache, loadGames]);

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
    } catch (error) {
      toast.error(t("toasts.suggestionError"));
      throw error;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SearchAndFilters 
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRefresh={handleRefresh}
        />
        
        <Table>
          <TableHeader>
          <TableRow>
            <TableHead>{t("tableHeaders.id")}</TableHead>
            <TableHead>{t("tableHeaders.title")}</TableHead>
            <TableHead>{t("tableHeaders.description")}</TableHead>
            <TableHead>{t("tableHeaders.action")}</TableHead>
          </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                <TableCell><Skeleton className="h-8 w-24" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center gap-3">
          <SearchAndFilters 
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onRefresh={handleRefresh}
          />
          <Button
            variant="outline"
            onClick={handleSuggestClick}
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
        />

        <LoginDialog
          open={showLoginDialog}
          onOpenChange={setShowLoginDialog}
        />

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <div
                    onClick={() => handleSort("id")}
                    className="flex items-center gap-1 cursor-pointer hover:text-primary"
                  >
                    {t("tableHeaders.id")}
                    <ArrowUpDownIcon className="h-4 w-4" />
                  </div>
                </TableHead>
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
              {processedGames.paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex flex-col items-center gap-2">
                      <Gamepad2 className="h-8 w-8 text-muted-foreground" />
                      <p className="text-muted-foreground">{t("noGamesFound")}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                processedGames.paginated.map((game) => (
                  <TableRow key={game.id}>
                    <TableCell className="font-mono">{game.id}</TableCell>
                    <TableCell className="font-medium">{game.title}</TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                      {game.description}
                    </TableCell>
                    <TableCell className="justify-center">
                      <div className="flex gap-2 justify-center">
                        {game.steam_link && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(game.steam_link, '_blank')}
                            className="flex items-center gap-2"
                          >
                            <Download className="h-4 w-4" />
                            {t("steam")}
                          </Button>
                        )}
                        {game.download_link && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(game.download_link, '_blank')}
                            className="flex items-center gap-2"
                          >
                            <Download className="h-4 w-4" />
                            {t("download")}
                          </Button>
                        )}
                        {game.client_link && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(game.client_link, '_blank')}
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
        
        <GamesPagination 
          currentPage={currentPage}
          totalPages={processedGames.totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
  );
}
