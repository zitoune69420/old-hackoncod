"use client";

import React, { useMemo, useState, useCallback, useEffect } from "react";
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

type SortField = "id" | "name" | "mode" | "extension" | "call_of_duty" | "crack" | "client";
type SortOrder = "asc" | "desc";

interface VipClientProps {
  games: string[];
  userRoles: {
    isAdmin: boolean;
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
      console.error('Error reading VIP cheats cache:', error);
      localStorage.removeItem(CACHE_KEY);
    }
    return null;
  }, []);

  const setCachedCheats = useCallback((data: Cheat[]) => {
    try {
      const cacheData = { data, timestamp: Date.now() };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      console.error('Error caching VIP cheats data:', error);
    }
  }, []);

  const clearCache = useCallback(() => {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
      console.error('Error clearing VIP cheats cache:', error);
    }
  }, []);

  return { getCachedCheats, setCachedCheats, clearCache };
}

export function VipClient({ games, userRoles }: VipClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [vipCheats, setVipCheats] = useState<Cheat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const itemsPerPage = 10;
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const { getCachedCheats, setCachedCheats, clearCache } = useVipCheatsCache();

  // Vérifier si l'utilisateur a accès aux cheats VIP
  const hasVipAccess = userRoles.isAdmin || userRoles.isVip || userRoles.isPartner;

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
      console.error('Error loading VIP cheats:', error);
      setVipCheats([]);
      toast.error("Error loading VIP cheats");
    } finally {
      setIsLoading(false);
    }
  }, [hasVipAccess, getCachedCheats, setCachedCheats]);

  useEffect(() => {
    loadVipCheats();
  }, [loadVipCheats]);

  const handleDownloadClick = (cheat: Cheat) => {
    window.open(cheat.link, "_blank", "noopener,noreferrer");
    toast.success("Download started...");
  };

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

  const handleRefresh = () => {
    clearCache();
    loadVipCheats();
    toast.success("Cache cleared and data refreshed");
  };

  // Si l'utilisateur n'a pas accès VIP
  if (!hasVipAccess) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6">
        <div className="flex flex-col items-center justify-center py-12">
          <h1 className="text-2xl font-bold mb-4">VIP Access Required</h1>
          <p className="text-muted-foreground text-center mb-6">
            You must have VIP permissions to access this section.
          </p>
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
            <p className="text-sm">
              <strong>Note :</strong> This section is reserved for VIP members with the appropriate Discord roles.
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
              placeholder="Search VIP cheats..."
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
            Refresh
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
                      ID
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center gap-1">
                      Name
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("call_of_duty")}
                  >
                    <div className="flex items-center gap-1">
                      Game
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("mode")}
                  >
                    <div className="flex items-center gap-1">
                      Mode
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("extension")}
                  >
                    <div className="flex items-center gap-1">
                      Extension
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("crack")}
                  >
                    <div className="flex items-center gap-1">
                      Crack
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer"
                    onClick={() => handleSort("client")}
                  >
                    <div className="flex items-center gap-1">
                      Client
                      <ArrowsUpDownIcon className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead>Download</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedCheats.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-muted-foreground">No VIP cheats found</p>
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
                          Download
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
    </div>
  );
}
