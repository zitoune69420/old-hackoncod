"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

const REPORT_REASONS = [
  "Malicious file / virus",
  "Outdated / not working",
  "Scam / paywall",
  "Wrong description / game",
  "Other",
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
      console.error("Error");
      localStorage.removeItem(`${CACHE_KEY}_${game}`);
    }
    return null;
  }, []);

  const setCachedCheats = useCallback((game: string, data: Cheat[]) => {
    try {
      const cacheData = { data, timestamp: Date.now() };
      localStorage.setItem(`${CACHE_KEY}_${game}`, JSON.stringify(cacheData));
    } catch (error) {
      console.error("Error");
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
      console.error("Error");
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
  const [selectedGame, setSelectedGame] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [allCheats, setAllCheats] = useState<Cheat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestDialog, setShowSuggestDialog] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportCheat, setReportCheat] = useState<Cheat | null>(null);
  const [reportReason, setReportReason] = useState<string>("");
  const [reportComment, setReportComment] = useState<string>("");
  const [isReporting, setIsReporting] = useState(false);
  
  const itemsPerPage = 10;
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const { getCachedCheats, setCachedCheats, clearCache } = useCheatsCache();

  const loadCheats = useCallback(async (game: string) => {
    if (!game) {
      setAllCheats([]);
      return;
    }

    // Check cache first
    const cachedData = getCachedCheats(game);
    if (cachedData) {
      setAllCheats(cachedData);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/cheats?game=${encodeURIComponent(game)}`);
      if (!response.ok) {
        throw new Error('Failed to fetch cheats');
      }
      const data = await response.json();
      setAllCheats(data.cheats);
      setCachedCheats(game, data.cheats);
    } catch (error) {
      console.error("Error");
      setAllCheats([]);
      toast.error("Error loading cheats");
    } finally {
      setIsLoading(false);
    }
  }, [getCachedCheats, setCachedCheats]);

  useEffect(() => {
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

    let finalUrl = cheat.link;
    
    // Si le lien est déjà une URL Supabase, on l'utilise directement
    if (cheat.link.startsWith('http://') || cheat.link.startsWith('https://')) {
      if (cheat.link.includes('supabase.co') || cheat.link.includes('supabase')) {
        // C'est déjà une URL Supabase, on l'utilise directement
        window.open(finalUrl, "_blank", "noopener,noreferrer");
        toast.success(t("toasts.downloadStarted"));
        return;
      }
      
      // Si c'est une URL qui contient /uploads/, on essaie de la résoudre via Supabase
      if (cheat.link.includes('/uploads/')) {
        const fileId = getFileIdFromLink(cheat.link);
        console.log('Download attempt (URL with /uploads/):', { originalLink: cheat.link, extractedFileId: fileId });
        
        if (fileId) {
          try {
            const response = await fetch(`/api/files/download?id=${encodeURIComponent(fileId)}`);
            if (response.ok) {
              const data = await response.json();
              if (data.url) {
                finalUrl = data.url;
                console.log('Supabase URL resolved:', finalUrl);
                window.open(finalUrl, "_blank", "noopener,noreferrer");
                toast.success(t("toasts.downloadStarted"));
                return;
              }
            } else {
              const errorData = await response.json().catch(() => null);
              console.warn(`Failed to resolve Supabase URL for file "${fileId}":`, errorData?.error || response.statusText, errorData);
              // Si ça échoue, on essaie quand même avec le lien original
            }
          } catch (error) {
            console.warn(`Error fetching Supabase URL for file "${fileId}":`, error);
            // Si ça échoue, on essaie quand même avec le lien original
          }
        }
      }
      
      // Sinon c'est une URL externe normale, on l'utilise directement
      window.open(finalUrl, "_blank", "noopener,noreferrer");
      toast.success(t("toasts.downloadStarted"));
      return;
    }

    // Sinon (lien relatif comme /uploads/file.zip), on essaie d'extraire le nom de fichier et de le résoudre via Supabase
    const fileId = getFileIdFromLink(cheat.link);
    console.log('Download attempt:', { originalLink: cheat.link, extractedFileId: fileId });

    if (fileId) {
      try {
        const response = await fetch(`/api/files/download?id=${encodeURIComponent(fileId)}`);
        if (response.ok) {
          const data = await response.json();
          if (data.url) {
            finalUrl = data.url;
            console.log('Supabase URL resolved:', finalUrl);
          }
        } else {
          // Si l'API retourne une erreur, on log pour debug mais on continue avec le lien original
          const errorData = await response.json().catch(() => null);
          console.warn(`Failed to resolve Supabase URL for file "${fileId}":`, errorData?.error || response.statusText, errorData);
        }
      } catch (error) {
        console.warn(`Error fetching Supabase URL for file "${fileId}":`, error);
        // On continue avec le lien original
      }
    }

    window.open(finalUrl, "_blank", "noopener,noreferrer");
    toast.success(t("toasts.downloadStarted"));
  }, [t]);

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
      cheat.mode.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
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
  }, [clearCache, selectedGame, loadCheats, t]);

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
    } catch (error) {
      toast.error(t("toasts.suggestionError"));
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
    if (!reportCheat) return;
    if (!reportReason) {
      toast.error("Please select a reason");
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
          game: reportCheat.call_of_duty || selectedGame,
          reason: reportReason,
          comment: reportComment,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || "Failed to send report");
      }

      toast.success("Report sent successfully");
      setShowReportDialog(false);
      setReportCheat(null);
      setReportReason("");
      setReportComment("");
    } catch (error) {
      console.error("Error sending report:", error);
      toast.error("Error sending report");
    } finally {
      setIsReporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SearchAndFilters 
          games={games}
          selectedGame={selectedGame}
          onGameChange={setSelectedGame}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRefresh={handleRefresh}
        />
        
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("tableHeaders.id")}</TableHead>
                  <TableHead>{t("tableHeaders.name")}</TableHead>
                  <TableHead>{t("tableHeaders.mode")}</TableHead>
                  <TableHead>{t("tableHeaders.extension")}</TableHead>
                  <TableHead>{t("tableHeaders.crack")}</TableHead>
                  <TableHead>{t("tableHeaders.client")}</TableHead>
                  <TableHead className="text-right">{t("tableHeaders.action")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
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
          games={games}
          selectedGame={selectedGame}
          onGameChange={setSelectedGame}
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
          {t("suggestCheat")}
        </Button>
      </div>

      <SuggestDialog
        open={showSuggestDialog}
        onOpenChange={setShowSuggestDialog}
        type="cheat"
        onSubmit={handleSubmitSuggestion}
        games={games}
      />

      <LoginDialog
        open={showLoginDialog}
        onOpenChange={setShowLoginDialog}
      />

      <Dialog
        open={showReportDialog}
        onOpenChange={(open) => {
          if (!isReporting) {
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
            <DialogTitle>Report a cheat</DialogTitle>
            <DialogDescription>
              Select a reason and optionally add details. Your report will be reviewed by the staff.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="reason">Reason</Label>
              <Select
                value={reportReason}
                onValueChange={setReportReason}
                disabled={isReporting}
              >
                <SelectTrigger id="reason">
                  <SelectValue placeholder="Select a reason..." />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_REASONS.map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {reason}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="comment">Additional details (optional)</Label>
              <Textarea
                id="comment"
                value={reportComment}
                onChange={(e) => setReportComment(e.target.value)}
                placeholder="Describe the issue in more detail..."
                rows={4}
                disabled={isReporting}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                if (!isReporting) {
                  setShowReportDialog(false);
                  setReportCheat(null);
                  setReportReason("");
                  setReportComment("");
                }
              }}
              disabled={isReporting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitReport}
              disabled={!reportReason || isReporting}
            >
              {isReporting ? "Sending..." : "Send report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <div
                    onClick={() => handleSort("id")}
                    className="flex items-center gap-1 cursor-pointer hover:text-primary"
                  >
                    {t("tableHeaders.id")}
                    <ArrowsUpDownIcon className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead>
                  <div
                    onClick={() => handleSort("name")}
                    className="flex items-center gap-1 cursor-pointer hover:text-primary"
                  >
                    {t("tableHeaders.name")}
                    <ArrowsUpDownIcon className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead>
                  <div
                    onClick={() => handleSort("mode")}
                    className="flex items-center gap-1 cursor-pointer hover:text-primary"
                  >
                    {t("tableHeaders.mode")}
                    <ArrowsUpDownIcon className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead>
                  <div
                    onClick={() => handleSort("extension")}
                    className="flex items-center gap-1 cursor-pointer hover:text-primary"
                  >
                    {t("tableHeaders.extension")}
                    <ArrowsUpDownIcon className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead>{t("tableHeaders.crack")}</TableHead>
                <TableHead>{t("tableHeaders.client")}</TableHead>
                <TableHead>{t("tableHeaders.action")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {processedCheats.paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="flex flex-col items-center gap-2">
                      <Gamepad2 className="h-8 w-8 text-muted-foreground" />
                      <p className="text-muted-foreground">{t("noCheatsFound")}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                processedCheats.paginated.map((cheat) => (
                  <TableRow key={cheat.id}>
                    <TableCell className="font-mono">{cheat.id}</TableCell>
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
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadClick(cheat)}
                            className="flex items-center gap-2"
                          >
                            <ArrowDownTrayIcon className="h-4 w-4" />
                            Download
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReportClick(cheat)}
                            className="flex items-center gap-2"
                          >
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            Report
                          </Button>
                        </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        
        <CheatsPagination 
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
  );
}
