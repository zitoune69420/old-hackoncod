"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { Game } from "@/types/game";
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
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { AdminGamesHeader } from "@/components/server/blocks/admin-games-header";
import { GamesTable } from "@/components/server/blocks/games-table";
import { useCsrfToken } from "@/hooks/use-csrf";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";

// Fonctions d'API pour l'administration des games
const getAllGames = async () => {
  const response = await fetch('/api/admin/games');
  if (!response.ok) throw new Error('Failed to fetch games');
  const data = await response.json();
  return data.games;
};

const addGame = async (game: Omit<Game, 'id' | 'created_at' | 'updated_at'>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/games', {
    method: 'POST',
    headers,
    body: JSON.stringify(game)
  });
  if (!response.ok) throw new Error('Failed to add game');
  return response.json();
};

const updateGame = async (id: number, game: Omit<Game, 'id' | 'created_at' | 'updated_at'>, csrfToken: string | null) => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch('/api/admin/games', {
    method: 'PUT',
    headers,
    body: JSON.stringify({ id, ...game })
  });
  if (!response.ok) throw new Error('Failed to update game');
  return response.json();
};

const deleteGame = async (id: string, csrfToken: string | null) => {
  const headers: HeadersInit = {};
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch(`/api/admin/games?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) throw new Error('Failed to delete game');
  return response.json();
};

interface AdminGamesClientProps {
  session: any;
}

export const AdminGamesClient: React.FC<AdminGamesClientProps> = ({ session }) => {
  const t = useTranslations("adminGames");
  const { token: csrfToken } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<Game>();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [isAddGameOpen, setIsAddGameOpen] = useState<boolean>(false);
  const [isEditGameOpen, setIsEditGameOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<keyof Game>("id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [game, setGame] = useState<Omit<Game, 'id' | 'created_at' | 'updated_at'>>({
    title: "",
    description: "",
    image: "",
    steam: null,
    link: null,
    client: null,
    displayed: true,
  });

  // Charger les games de manière asynchrone
  const loadGames = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await getAllGames();
      
      // Charger les données progressivement
      if (response.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = response.slice(0, 5);
        setGames(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (response.length > 5) {
          const remainingGames = response.slice(5);
          remainingGames.forEach((game: Game, index: number) => {
            setTimeout(() => {
              setGames(prev => {
                if (prev.find(g => g.id === game.id)) return prev;
                return [...prev, game];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setGames([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setGames([]);
      setIsInitialLoad(false);
      toast.error(t("toasts.errorLoading"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Charger les games au montage
  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const handleDelete = (id: string) => {
    const gameToDelete = games.find((game) => game.id === id);
    if (!gameToDelete) return;

    deleteWithRollback({
      item: gameToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteGame(itemId as string, csrfToken || null);
        setGames((prevGames) => prevGames.filter((game) => game.id !== itemId));
      },
      onRestore: (item) => {
        setGames((prevGames) => {
          const exists = prevGames.some((game) => game.id === item.id);
          if (!exists) {
            return [...prevGames, item].sort((a, b) => a.id.localeCompare(b.id));
          }
          return prevGames;
        });
      },
      successMessage: t("toasts.gameDeleted"),
      cancelMessage: "Suppression annulée",
      countdownSeconds: 5,
    });
  };

  const handleClose = () => {
    setIsAddGameOpen(false);
    setGame({
      title: "",
      description: "",
      image: "",
      steam: null,
      link: null,
      client: null,
      displayed: true,
    });
  };

  const handleEditClose = () => {
    setIsEditGameOpen(false);
    setSelectedGame(null);
  };

  const handleEditOpen = (game: Game) => {
    setSelectedGame(game);
    setIsEditGameOpen(true);
  };

  const addGameFromPopup = async () => {
    if (session?.user) {
      try {
        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }
        await addGame(game, csrfToken);
        toast.success(t("toasts.gameAdded"));
        handleClose();
        await loadGames();
      } catch (error) {
        toast.error(t("toasts.errorAdding"));
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateGameFromPopup = async () => {
    if (session?.user && selectedGame) {
      try {
        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }
        await updateGame(Number(selectedGame.id), selectedGame, csrfToken);
        toast.success(t("toasts.gameUpdated"));
        handleEditClose();
        await loadGames();
      } catch (error) {
        toast.error(t("toasts.errorUpdating"));
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateGamePopup = (updates: Partial<Omit<Game, 'id' | 'created_at' | 'updated_at'>>) => {
    setGame((prevGame) => ({ ...prevGame, ...updates }));
  };

  const updateSelectedGame = (updates: Partial<Game>) => {
    setSelectedGame((prevGame) =>
      prevGame ? { ...prevGame, ...updates } : null
    );
  };

  const handleSort = (field: keyof Game) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedGames = useMemo(() => {
    return games
      .filter(
        (game) =>
          game.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          game.description?.toLowerCase().includes(searchTerm.toLowerCase())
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
  }, [games, searchTerm, sortField, sortDirection]);

  const paginatedGames = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedGames.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedGames, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedGames.length / itemsPerPage);

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col">
          <AdminGamesHeader
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            onAddClick={() => setIsAddGameOpen(true)}
          />
          <Dialog open={isAddGameOpen} onOpenChange={setIsAddGameOpen}>
            <DialogTrigger asChild>
              <div></div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] z-[9999]">
              <DialogHeader>
                <DialogTitle>{t("addGameTitle")}</DialogTitle>
                <DialogDescription>
                  {t("addGameDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">{t("form.title")}</Label>
                  <Input
                    id="title"
                    placeholder={t("form.titlePlaceholder")}
                    value={game.title}
                    onChange={(e) =>
                      updateGamePopup({ title: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">{t("form.description")}</Label>
                  <Textarea
                    id="description"
                    placeholder={t("form.descriptionPlaceholder")}
                    value={game.description}
                    onChange={(e) =>
                      updateGamePopup({ description: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="img">{t("form.image")}</Label>
                  <Input
                    id="img"
                    placeholder={t("form.imagePlaceholder")}
                    value={game.image}
                    onChange={(e) =>
                      updateGamePopup({ image: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="steam_link">{t("form.steamLink")}</Label>
                  <Input
                    id="steam_link"
                    placeholder={t("form.steamLinkPlaceholder")}
                    value={game.steam ?? ''}
                    onChange={(e) =>
                      updateGamePopup({ steam: e.target.value || null })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="download_link">{t("form.downloadLink")}</Label>
                  <Input
                    id="download_link"
                    placeholder={t("form.downloadLinkPlaceholder")}
                    value={game.link ?? ''}
                    onChange={(e) =>
                      updateGamePopup({ link: e.target.value || null })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="client_link">{t("form.clientLink")}</Label>
                  <Input
                    id="client_link"
                    placeholder={t("form.clientLinkPlaceholder")}
                    value={game.client ?? ''}
                    onChange={(e) =>
                      updateGamePopup({ client: e.target.value || null })
                    }
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="displayed"
                    checked={game.displayed ?? false}
                    onCheckedChange={(checked) => {
                      const newValue = checked === true;
                      updateGamePopup({ displayed: newValue });
                    }}
                  />
                  <Label htmlFor="displayed" className="cursor-pointer">
                    {t("form.displayed")}
                  </Label>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={handleClose}>
                  {t("form.cancel")}
                </Button>
                <Button onClick={addGameFromPopup}>{t("form.add")}</Button>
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
                    <TableHead>{t("tableHeaders.image")}</TableHead>
                    <TableHead>{t("tableHeaders.displayed")}</TableHead>
                    <TableHead>{t("tableHeaders.steamLink")}</TableHead>
                    <TableHead>{t("tableHeaders.downloadLink")}</TableHead>
                    <TableHead>{t("tableHeaders.clientLink")}</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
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
              <GamesTable
                games={paginatedGames}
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

      <Dialog open={isEditGameOpen} onOpenChange={handleEditClose}>
        <DialogContent className="sm:max-w-[425px] z-[9999]">
          <DialogHeader>
            <DialogTitle>{t("editGameTitle")}</DialogTitle>
            <DialogDescription>{t("editGameDescription")}</DialogDescription>
          </DialogHeader>
          {selectedGame && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">{t("form.title")}</Label>
                <Input
                  id="edit-title"
                  placeholder={t("form.titlePlaceholder")}
                  value={selectedGame.title}
                  onChange={(e) =>
                    updateSelectedGame({ title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">{t("form.description")}</Label>
                <Textarea
                  id="edit-description"
                  placeholder={t("form.descriptionPlaceholder")}
                  value={selectedGame.description}
                  onChange={(e) =>
                    updateSelectedGame({ description: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-img">{t("form.image")}</Label>
                <Input
                  id="edit-img"
                  placeholder={t("form.imagePlaceholder")}
                  value={selectedGame.image}
                  onChange={(e) => updateSelectedGame({ image: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-steam_link">{t("form.steamLink")}</Label>
                <Input
                  id="edit-steam_link"
                  placeholder={t("form.steamLinkPlaceholder")}
                  value={selectedGame.steam ?? ''}
                  onChange={(e) =>
                    updateSelectedGame({ steam: e.target.value || null })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-download_link">{t("form.downloadLink")}</Label>
                <Input
                  id="edit-download_link"
                  placeholder={t("form.downloadLinkPlaceholder")}
                  value={selectedGame.link ?? ''}
                  onChange={(e) =>
                    updateSelectedGame({ link: e.target.value || null })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-client_link">{t("form.clientLink")}</Label>
                <Input
                  id="edit-client_link"
                  placeholder={t("form.clientLinkPlaceholder")}
                  value={selectedGame.client ?? ''}
                  onChange={(e) =>
                    updateSelectedGame({ client: e.target.value || null })
                  }
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-displayed"
                  checked={selectedGame.displayed ?? false}
                  onCheckedChange={(checked) => {
                    const newValue = checked === true;
                    updateSelectedGame({ displayed: newValue });
                  }}
                />
                <Label htmlFor="edit-displayed" className="cursor-pointer">
                  {t("form.displayed")}
                </Label>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={handleEditClose}>
              {t("form.cancel")}
            </Button>
            <Button onClick={updateGameFromPopup}>{t("form.save")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
