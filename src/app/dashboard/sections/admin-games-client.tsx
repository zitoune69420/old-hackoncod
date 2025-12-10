"use client";

import React, { useState, useMemo } from "react";
import { Game } from "@/types/game";
import { Skeleton } from "@/components/ui/skeleton";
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

// Fonctions d'API pour l'administration des games
const getAllGames = async () => {
  const response = await fetch('/api/admin/games');
  if (!response.ok) throw new Error('Failed to fetch games');
  const data = await response.json();
  return data.games;
};

const addGame = async (game: Omit<Game, 'id' | 'created_at' | 'updated_at'>) => {
  const response = await fetch('/api/admin/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(game)
  });
  if (!response.ok) throw new Error('Failed to add game');
  return response.json();
};

const updateGame = async (id: number, game: Omit<Game, 'id' | 'created_at' | 'updated_at'>) => {
  const response = await fetch('/api/admin/games', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...game })
  });
  if (!response.ok) throw new Error('Failed to update game');
  return response.json();
};

const deleteGame = async (id: number) => {
  const response = await fetch(`/api/admin/games?id=${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Failed to delete game');
  return response.json();
};

interface AdminGamesClientProps {
  session: any;
  initialGames: Game[];
}

export const AdminGamesClient: React.FC<AdminGamesClientProps> = ({ session, initialGames }) => {
  const t = useTranslations("adminGames");
  const [games, setGames] = useState<Game[]>(initialGames);
  const [loading, setLoading] = useState(false);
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
    img: "",
    steam_link: "",
    download_link: "",
    client_link: "",
  });

  const handleDelete = async (id: number) => {
    try {
      await deleteGame(id);
      setGames(games.filter((game) => Number(game.id) !== id));
      toast.success(t("toasts.gameDeleted"));
    } catch (error) {
      toast.error(t("toasts.errorDeleting"));
    }
  };

  const handleClose = () => {
    setIsAddGameOpen(false);
    setGame({
      title: "",
      description: "",
      img: "",
      steam_link: "",
      download_link: "",
      client_link: "",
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
        await addGame(game);
        toast.success(t("toasts.gameAdded"));
        handleClose();
        const response = await getAllGames();
        setGames(response);
      } catch (error) {
        console.error("Error adding game:", error);
        toast.error(t("toasts.errorAdding"));
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateGameFromPopup = async () => {
    if (session?.user && selectedGame) {
      try {
        await updateGame(Number(selectedGame.id), selectedGame);
        toast.success(t("toasts.gameUpdated"));
        handleEditClose();
        const response = await getAllGames();
        setGames(response);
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
                    value={game.img}
                    onChange={(e) =>
                      updateGamePopup({ img: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="steam_link">{t("form.steamLink")}</Label>
                  <Input
                    id="steam_link"
                    placeholder={t("form.steamLinkPlaceholder")}
                    value={game.steam_link}
                    onChange={(e) =>
                      updateGamePopup({ steam_link: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="download_link">{t("form.downloadLink")}</Label>
                  <Input
                    id="download_link"
                    placeholder={t("form.downloadLinkPlaceholder")}
                    value={game.download_link}
                    onChange={(e) =>
                      updateGamePopup({ download_link: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="client_link">{t("form.clientLink")}</Label>
                  <Input
                    id="client_link"
                    placeholder={t("form.clientLinkPlaceholder")}
                    value={game.client_link}
                    onChange={(e) =>
                      updateGamePopup({ client_link: e.target.value })
                    }
                  />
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
                  <Skeleton className="h-4 w-[80%]" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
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
                  value={selectedGame.img}
                  onChange={(e) => updateSelectedGame({ img: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-steam_link">{t("form.steamLink")}</Label>
                <Input
                  id="edit-steam_link"
                  placeholder={t("form.steamLinkPlaceholder")}
                  value={selectedGame.steam_link}
                  onChange={(e) =>
                    updateSelectedGame({ steam_link: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-download_link">{t("form.downloadLink")}</Label>
                <Input
                  id="edit-download_link"
                  placeholder={t("form.downloadLinkPlaceholder")}
                  value={selectedGame.download_link}
                  onChange={(e) =>
                    updateSelectedGame({ download_link: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-client_link">{t("form.clientLink")}</Label>
                <Input
                  id="edit-client_link"
                  placeholder={t("form.clientLinkPlaceholder")}
                  value={selectedGame.client_link}
                  onChange={(e) =>
                    updateSelectedGame({ client_link: e.target.value })
                  }
                />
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
