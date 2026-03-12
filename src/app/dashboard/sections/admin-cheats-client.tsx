"use client";

import { useTranslations } from "@/hooks/use-translations";

// Fonctions d'API pour l'administration des cheats
const getAllCheats = async () => {
  const response = await fetch('/api/admin/cheats');
  if (!response.ok) throw new Error('Failed to fetch cheats');
  const data = await response.json();
  return data.cheats;
};

const addCheat = async (cheat: Omit<Cheat, 'id'>, file: File | null, link: string | null, csrfToken: string | null, gameId: string) => {
  const formData = new FormData();
  
  const name = cheat.name ? String(cheat.name).trim() : '';
  const mode = cheat.mode ? String(cheat.mode).trim() : '';
  const extension = cheat.extension ? String(cheat.extension).trim() : '';
  
  if (!name || name.length === 0) {
    throw new Error('Missing required field: name');
  }
  if (!mode || mode.length === 0) {
    throw new Error('Missing required field: mode');
  }
  if (!extension || extension.length === 0) {
    throw new Error('Missing required field: extension');
  }
  
  formData.append('name', name);
  formData.append('mode', mode);
  formData.append('extension', extension);
  formData.append('platform', 'PC');
  formData.append('game_id', gameId);
  formData.append('crack', String(cheat.crack ?? false));
  formData.append('client', cheat.client ? String(cheat.client) : '');
  formData.append('vip', String(cheat.vip ?? false));
  formData.append('semi_vip', String((cheat as any).semi_vip ?? false));
  formData.append('statut', cheat.statut ? String(cheat.statut) : 'Working');
  
  if (file) {
    formData.append('file', file);
  }
  if (link && link.trim()) {
    formData.append('link', link.trim());
  }
  
  const headers: HeadersInit = {};
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  
  const response = await fetch('/api/admin/cheats', {
    method: 'POST',
    headers,
    body: formData
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to add cheat' }));
    throw new Error(errorData.error || 'Failed to add cheat');
  }
  return response.json();
};

const updateCheat = async (id: string, cheat: Omit<Cheat, 'id'>, csrfToken: string | null, gameId: string) => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const cheatToSend = { ...cheat, game_id: gameId };
  const response = await fetch('/api/admin/cheats', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id, ...cheatToSend })
  });
  if (!response.ok) throw new Error('Failed to update cheat');
  return response.json();
};

const deleteCheat = async (id: string, csrfToken: string | null) => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  const response = await fetch(`/api/admin/cheats?id=${id}`, {
    method: 'DELETE',
    headers
  });
  if (!response.ok) throw new Error('Failed to delete cheat');
  return response.json();
};

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { Cheat } from "@/types/cheat";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCsrfToken } from "@/hooks/use-csrf";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";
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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { AdminCheatsHeader } from "@/components/client/blocks/admin-cheats-header";
import { CheatsTable } from "@/components/client/blocks/cheats-table";


interface AdminCheatsClientProps {
  session: any;
}

export const AdminCheatsClient: React.FC<AdminCheatsClientProps> = ({ session }) => {
  const t = useTranslations("adminCheats");
  const { token: csrfToken } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<Cheat>();
  const [cheats, setCheats] = useState<Cheat[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isLoadingAdd, setIsLoadingAdd] = useState(false);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [selectedCheat, setSelectedCheat] = useState<Cheat | null>(null);
  const [isAddCheatOpen, setIsAddCheatOpen] = useState<boolean>(false);
  const [isEditCheatOpen, setIsEditCheatOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<keyof Cheat>("id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [gameTitles, setGameTitles] = useState<Record<string, string>>({});
  const [games, setGames] = useState<Array<{ id: string; title: string }>>([]);

  const [cheat, setCheat] = useState<Omit<Cheat, 'id' | 'created_at' | 'updated_at'>>({
    name: "",
    mode: null,
    extension: null,
    game_id: null,
    platform: null,
    crack: null,
    client: null,
    vip: false,
    semi_vip: false,
    link: null,
    statut: null,
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Fonction pour charger la liste des jeux depuis la DB
  const loadGames = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/games`);
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      const gamesList = (data.games || []).sort((a: { title: string }, b: { title: string }) => 
        a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })
      );
      setGames(gamesList);
      
      // Charger automatiquement tous les titres des jeux dans gameTitles
      const titlesMap: Record<string, string> = {};
      gamesList.forEach((game: { id: string; title: string }) => {
        titlesMap[game.id] = game.title;
      });
      setGameTitles(prev => ({ ...prev, ...titlesMap }));
    } catch (error) {
      // Ignore error
    }
  }, []);

  // Fonction pour récupérer les titres des jeux
  const loadGameTitles = useCallback(async (gameIds: string[]) => {
    if (gameIds.length === 0) return;

    try {
      // Utiliser /api/admin/games pour avoir tous les jeux (même ceux avec displayed: false)
      const response = await fetch(`/api/admin/games`);
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      const games = data.games || [];
      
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

  // Charger les cheats de manière asynchrone
  const loadCheats = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await getAllCheats();
      
      // Charger les données progressivement
      if (response.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = response.slice(0, 5);
        setCheats(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (response.length > 5) {
          const remainingCheats = response.slice(5);
          remainingCheats.forEach((cheat: Cheat, index: number) => {
            setTimeout(() => {
              setCheats(prev => {
                if (prev.find(c => c.id === cheat.id)) return prev;
                return [...prev, cheat];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setCheats([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setCheats([]);
      setIsInitialLoad(false);
      toast.error(t("toasts.errorLoading"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Charger la liste des jeux au montage
  useEffect(() => {
    loadGames();
  }, [loadGames]);

  // Charger les cheats au montage
  useEffect(() => {
    loadCheats();
  }, [loadCheats]);

  // Charger les titres des jeux quand les cheats changent (progressivement)
  useEffect(() => {
    const gameIds = [
      ...new Set(
        (cheats as Cheat[])
          .map((cheat) => cheat.game_id)
          .filter((id): id is string => typeof id === "string" && Boolean(id))
      ),
    ];
    if (gameIds.length > 0) {
      // Charger les titres progressivement
      gameIds.forEach((gameId, index) => {
        setTimeout(() => {
          loadGameTitles([gameId]);
        }, index * 50);
      });
    }
  }, [cheats, loadGameTitles]);

  const handleDelete = (id: string) => {
    const cheatToDelete = cheats.find((cheat) => cheat.id === id);
    if (!cheatToDelete) return;

    deleteWithRollback({
      item: cheatToDelete,
      itemId: id,
      onDelete: async (itemId) => {
        await deleteCheat(itemId as string, csrfToken || null);
        setCheats((prevCheats) => prevCheats.filter((cheat) => cheat.id !== itemId));
      },
      onRestore: (item) => {
        // Restaurer l'élément dans la liste
        setCheats((prevCheats) => {
          const exists = prevCheats.some((cheat) => cheat.id === item.id);
          if (!exists) {
            return [...prevCheats, item].sort((a, b) => a.id.localeCompare(b.id));
          }
          return prevCheats;
        });
      },
      successMessage: t("toasts.cheatDeleted"),
      cancelMessage: "Suppression annulée",
      countdownSeconds: 5,
    });
  };

  const handleClose = () => {
    setIsAddCheatOpen(false);
    setCheat({
      name: "",
      mode: null,
      extension: null,
      game_id: null,
      platform: null,
      crack: null,
      client: null,
      vip: false,
      semi_vip: false,
      link: null,
      statut: null,
    });
    setSelectedFile(null);
  };

  const handleEditClose = () => {
    setIsEditCheatOpen(false);
    setSelectedCheat(null);
  };

  // Fonction pour ouvrir le dialog d'édition
  const handleEditOpen = (cheat: Cheat) => {
    setSelectedCheat(cheat);
    setIsEditCheatOpen(true);
  };

  const addCheatFromPopup = async () => {
    if (session?.user) {
      if (isLoadingAdd) return; // Empêcher les clics multiples
      
      try {
        if (!selectedFile && (!cheat.link || !cheat.link.trim())) {
          toast.error('Veuillez fournir un fichier ou un lien');
          return;
        }

        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }

        setIsLoadingAdd(true);

        // Vérifier les champs requis
        if (!cheat.game_id) {
          toast.error('Veuillez sélectionner un jeu.');
          setIsLoadingAdd(false);
          return;
        }
        
        if (!cheat.name || !cheat.name.trim()) {
          toast.error('Le nom est requis.');
          setIsLoadingAdd(false);
          return;
        }
        
        if (!cheat.mode || !cheat.mode.trim()) {
          toast.error('Le mode est requis.');
          setIsLoadingAdd(false);
          return;
        }
        
        if (!cheat.extension || !cheat.extension.trim()) {
          toast.error('L\'extension est requise.');
          setIsLoadingAdd(false);
          return;
        }

        // Créer un objet cheat sans l'ID pour l'ajout (l'ID sera généré par le backend)
        // Les valeurs sont déjà validées et trimées ci-dessus
        const cheatToAdd: Omit<Cheat, 'id' | 'created_at' | 'updated_at'> = {
          name: cheat.name.trim(),
          mode: cheat.mode.trim(),
          extension: cheat.extension.trim(),
          game_id: cheat.game_id!,
          platform: "PC",
          crack: cheat.crack ?? false,
          client: cheat.client,
          vip: cheat.vip ?? false,
          semi_vip: cheat.semi_vip ?? false,
          link: cheat.link?.trim() || null,
          statut: cheat.statut || "Working",
        };
        
        await addCheat(cheatToAdd as unknown as Cheat, selectedFile, cheat.link?.trim() || null, csrfToken, cheat.game_id!);
        toast.success(t("toasts.cheatAdded"));
        handleClose();
        
        // Recharger la liste complète des cheats
        await loadCheats();
        
        // Recharger les titres des jeux depuis la liste complète des jeux
        // Les titres sont déjà chargés dans loadGames, mais on s'assure qu'ils sont à jour
        if (games.length > 0) {
          const titlesMap: Record<string, string> = {};
          games.forEach((game) => {
            titlesMap[game.id] = game.title;
          });
          setGameTitles(prev => ({ ...prev, ...titlesMap }));
        } else {
          // Si games n'est pas encore chargé, recharger les jeux
          await loadGames();
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : t("toasts.errorAdding");
        toast.error(errorMessage);
      } finally {
        setIsLoadingAdd(false);
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateCheatFromPopup = async () => {
    if (session?.user && selectedCheat) {
      if (isLoadingEdit) return; // Empêcher les clics multiples
      
      try {
        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }

        setIsLoadingEdit(true);

        // Vérifier que game_id est sélectionné
        if (!selectedCheat.game_id) {
          toast.error('Veuillez sélectionner un jeu.');
          setIsLoadingEdit(false);
          return;
        }
        
        await updateCheat(selectedCheat.id, selectedCheat, csrfToken || null, selectedCheat.game_id!);
        toast.success(t("toasts.cheatUpdated"));
        handleEditClose();
        
        // Recharger la liste complète des cheats
        await loadCheats();
        
        // Recharger TOUS les titres des jeux (pas seulement ceux des cheats mis à jour)
        // Utiliser la liste complète des jeux depuis games state
        if (games.length > 0) {
          const allGameIds = games.map(g => g.id);
          // Charger progressivement
          allGameIds.forEach((gameId, index) => {
            setTimeout(() => {
              loadGameTitles([gameId]);
            }, index * 50);
          });
        } else {
          // Si games n'est pas encore chargé, recharger les jeux
          await loadGames();
        }
      } catch (error) {
        toast.error(t("toasts.errorUpdating"));
      } finally {
        setIsLoadingEdit(false);
      }
    } else {
      toast.error(t("toasts.notLoggedIn"));
    }
  };

  const updateCheatPopup = (updates: Partial<Omit<Cheat, 'id'>>) => {
    setCheat((prevCheat) => ({ ...prevCheat, ...updates }));
  };

  const updateSelectedCheat = (updates: Partial<Cheat>) => {
    setSelectedCheat((prevCheat) =>
      prevCheat ? { ...prevCheat, ...updates } : null
    );
  };

  const handleSort = (field: keyof Cheat) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedCheats = useMemo(() => {
    return cheats
      .filter(
        (cheat) =>
          cheat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (cheat.mode && cheat.mode.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (cheat.game_id && cheat.game_id.toLowerCase().includes(searchTerm.toLowerCase()))
      )
      .sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];

        if (typeof aValue === "string" && typeof bValue === "string") {
          return sortDirection === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        if (typeof aValue === "boolean" && typeof bValue === "boolean") {
          return sortDirection === "asc"
            ? aValue === bValue
              ? 0
              : aValue
              ? -1
              : 1
            : aValue === bValue
            ? 0
            : aValue
            ? 1
            : -1;
        }

        return 0;
      });
  }, [cheats, searchTerm, sortField, sortDirection]);

  const paginatedCheats = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedCheats.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedCheats, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedCheats.length / itemsPerPage);

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col">
          <AdminCheatsHeader
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            onAddClick={() => setIsAddCheatOpen(true)}
          />
          
          <Dialog open={isAddCheatOpen} onOpenChange={setIsAddCheatOpen}>
            <DialogTrigger asChild>
              <div></div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] z-[9999]">
              <DialogHeader>
                <DialogTitle>{t("addCheatTitle")}</DialogTitle>
                <DialogDescription>
                  {t("addCheatDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t("form.name")}</Label>
                  <Input
                    id="name"
                    placeholder={t("form.namePlaceholder")}
                    value={cheat.name}
                    onChange={(e) =>
                      updateCheatPopup({ name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mode">{t("form.mode")}</Label>
                  <Select
                    value={cheat.mode ?? undefined}
                    onValueChange={(value) =>
                      updateCheatPopup({ mode: value })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t("form.modePlaceholder")}
                        className="w-full"
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[9999]">
                      <SelectItem value="Zombies">Zombies</SelectItem>
                      <SelectItem value="Multiplayer">
                        Multiplayer
                      </SelectItem>
                      <SelectItem value="Campaign">Campaign</SelectItem>
                      <SelectItem value="Zombies + Multiplayer">
                        Zombies + Multiplayer
                      </SelectItem>
                      <SelectItem value="All Modes">All Modes</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="game">{t("form.game") || "Jeu"}</Label>
                  <Select
                    value={cheat.game_id ?? undefined}
                    onValueChange={(value) =>
                      updateCheatPopup({ game_id: value })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t("form.gamePlaceholder") || "Sélectionner un jeu"}
                        className="w-full"
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[9999]">
                      {games.map((game) => (
                        <SelectItem key={game.id} value={game.id}>
                          {game.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="extension">{t("form.extension")}</Label>
                  <Select
                    value={cheat.extension ?? undefined}
                    onValueChange={(value) =>
                      updateCheatPopup({ extension: value })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t("form.extensionPlaceholder")}
                        className="w-full"
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[9999]">
                      <SelectItem value="DLL">DLL</SelectItem>
                      <SelectItem value="GSC">GSC</SelectItem>
                      <SelectItem value="EXE">EXE</SelectItem>
                      <SelectItem value="ZIP">ZIP</SelectItem>
                      <SelectItem value="RAR">RAR</SelectItem>
                      <SelectItem value="UNKNOWN">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="statut">{t("form.status")}</Label>
                  <Select
                    value={cheat.statut ?? undefined}
                    onValueChange={(value) =>
                      updateCheatPopup({ statut: value })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t("form.statusPlaceholder")}
                        className="w-full"
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[9999]">
                      <SelectItem value="Working">Working</SelectItem>
                      <SelectItem value="Undetected">Undetected</SelectItem>
                      <SelectItem value="Detected">Detected</SelectItem>
                      <SelectItem value="Patched">Patched</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-6 flex-wrap">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="crack"
                      checked={cheat.crack ?? undefined}
                      onCheckedChange={(checked) => {
                        updateCheatPopup({ crack: checked as boolean });
                      }}
                    />
                    <Label htmlFor="crack">{t("form.crack")}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="client"
                      checked={!!cheat.client}
                      onCheckedChange={(checked) => {
                        updateCheatPopup({ client: checked ? 'true' : null });
                      }}
                    />
                    <Label htmlFor="client">{t("form.client")}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="vip"
                      checked={cheat.vip}
                      onCheckedChange={(checked) => {
                        updateCheatPopup({ vip: checked as boolean });
                      }}
                    />
                    <Label htmlFor="vip">{t("form.vip")}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="semi_vip"
                      checked={cheat.semi_vip}
                      onCheckedChange={(checked) => {
                        updateCheatPopup({ semi_vip: checked as boolean });
                      }}
                    />
                    <Label htmlFor="semi_vip">{t("form.semiVip")}</Label>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="file">{t("form.file") || "Fichier du cheat"}</Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".dll,.exe,.zip,.rar"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFile(file);
                        const fileExt = file.name.split('.').pop()?.toUpperCase();
                        if (fileExt && ['DLL', 'EXE', 'ZIP', 'RAR'].includes(fileExt)) {
                          updateCheatPopup({ extension: fileExt });
                        }
                      }
                    }}
                  />
                  {selectedFile && (
                    <p className="text-sm text-muted-foreground">
                      Fichier sélectionné: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-link">{t("form.link") || "Lien (alternative au fichier)"}</Label>
                  <Input
                    id="add-link"
                    placeholder={t("form.linkPlaceholder") || "https://... ou chemin du fichier"}
                    value={cheat.link ?? ''}
                    onChange={(e) => updateCheatPopup({ link: e.target.value || null })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Fournissez un fichier ou un lien (au moins un des deux)
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={handleClose} disabled={isLoadingAdd}>
                  {t("form.cancel")}
                </Button>
                <Button onClick={addCheatFromPopup} disabled={isLoadingAdd}>
                  {isLoadingAdd ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("form.adding") || "Ajout en cours..."}
                    </>
                  ) : (
                    t("form.add")
                  )}
                </Button>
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
                    <TableHead>{t("tableHeaders.mode")}</TableHead>
                    <TableHead>{t("tableHeaders.extension")}</TableHead>
                    <TableHead>{t("tableHeaders.game")}</TableHead>
                    <TableHead>{t("tableHeaders.crack")}</TableHead>
                    <TableHead>{t("tableHeaders.client")}</TableHead>
                    <TableHead>{t("tableHeaders.vip")}</TableHead>
                    <TableHead>{t("tableHeaders.semiVip")}</TableHead>
                    <TableHead>{t("tableHeaders.link")}</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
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
              <CheatsTable
                cheats={paginatedCheats}
                onSort={handleSort}
                sortField={sortField}
                sortDirection={sortDirection}
                onEdit={handleEditOpen}
                onDelete={handleDelete}
                gameTitles={gameTitles}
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
                    
                    {/* Logique de pagination intelligente */}
                    {(() => {
                      const pages = [];
                      const showPages = 5; // Nombre de pages à afficher autour de la page actuelle
                      const halfShow = Math.floor(showPages / 2);
                      
                      let startPage = Math.max(1, currentPage - halfShow);
                      let endPage = Math.min(totalPages, currentPage + halfShow);
                      
                      // Ajuster si on est proche du début ou de la fin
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
                        
                        // Ellipsis si nécessaire
                        if (startPage > 2) {
                          pages.push(
                            <PaginationItem key="ellipsis-start">
                              <span className="px-3 py-2 text-sm text-muted-foreground">...</span>
                            </PaginationItem>
                          );
                        }
                      }
                      
                      // Pages autour de la page actuelle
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
                      
                      // Dernière page
                      if (endPage < totalPages) {
                        // Ellipsis si nécessaire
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
      
      <Dialog open={isEditCheatOpen} onOpenChange={handleEditClose}>
        <DialogContent className="sm:max-w-[425px] z-[9999]">
          <DialogHeader>
            <DialogTitle>{t("editCheatTitle")}</DialogTitle>
            <DialogDescription>{t("editCheatDescription")}</DialogDescription>
          </DialogHeader>
          {selectedCheat && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">{t("form.name")}</Label>
                <Input
                  id="edit-name"
                  placeholder={t("form.namePlaceholder")}
                  value={selectedCheat.name}
                  onChange={(e) =>
                    updateSelectedCheat({ name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-mode">{t("form.mode")}</Label>
                <Select
                  value={selectedCheat.mode ?? undefined}
                  onValueChange={(value) =>
                    updateSelectedCheat({ mode: value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("form.modePlaceholder")} className="w-full" />
                  </SelectTrigger>
                  <SelectContent className="z-[9999]">
                    <SelectItem value="Zombies">Zombies</SelectItem>
                    <SelectItem value="Multiplayer">Multiplayer</SelectItem>
                    <SelectItem value="Campaign">Campaign</SelectItem>
                    <SelectItem value="Zombies + Multiplayer">
                      Zombies + Multiplayer
                    </SelectItem>
                    <SelectItem value="All Modes">All Modes</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-game">{t("form.game") || "Jeu"}</Label>
                <Select
                  value={selectedCheat.game_id ?? undefined}
                  onValueChange={(value) =>
                    updateSelectedCheat({ game_id: value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("form.gamePlaceholder") || "Sélectionner un jeu"} className="w-full" />
                  </SelectTrigger>
                  <SelectContent className="z-[9999]">
                    {games.map((game) => (
                      <SelectItem key={game.id} value={game.id}>
                        {game.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-extension">{t("form.extension")}</Label>
                <Select
                  value={selectedCheat.extension ?? undefined}
                  onValueChange={(value) =>
                    updateSelectedCheat({ extension: value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={t("form.extensionPlaceholder")}
                      className="w-full"
                    />
                  </SelectTrigger>
                  <SelectContent className="z-[9999]">
                    <SelectItem value="DLL">DLL</SelectItem>
                    <SelectItem value="GSC">GSC</SelectItem>
                    <SelectItem value="EXE">EXE</SelectItem>
                    <SelectItem value="ZIP">ZIP</SelectItem>
                    <SelectItem value="RAR">RAR</SelectItem>
                    <SelectItem value="UNKNOWN">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-statut">{t("form.status")}</Label>
                <Select
                  value={selectedCheat.statut ?? undefined}
                  onValueChange={(value) =>
                    updateSelectedCheat({ statut: value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={t("form.statusPlaceholder")}
                      className="w-full"
                    />
                  </SelectTrigger>
                  <SelectContent className="z-[9999]">
                    <SelectItem value="Working">Working</SelectItem>
                    <SelectItem value="Undetected">Undetected</SelectItem>
                    <SelectItem value="Detected">Detected</SelectItem>
                    <SelectItem value="Patched">Patched</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-6 flex-wrap">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="edit-crack"
                    checked={selectedCheat.crack ?? undefined}
                    onCheckedChange={(checked) => {
                      updateSelectedCheat({ crack: checked as boolean });
                    }}
                  />
                  <Label htmlFor="edit-crack">{t("form.crack")}</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="edit-client"
                    checked={!!selectedCheat.client}
                    onCheckedChange={(checked) => {
                      updateSelectedCheat({ client: checked ? 'true' : null });
                    }}
                  />
                  <Label htmlFor="edit-client">{t("form.client")}</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="edit-vip"
                    checked={selectedCheat.vip}
                    onCheckedChange={(checked) => {
                      updateSelectedCheat({ vip: checked as boolean });
                    }}
                  />
                  <Label htmlFor="edit-vip">{t("form.vip")}</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="edit-semi_vip"
                    checked={selectedCheat.semi_vip}
                    onCheckedChange={(checked) => {
                      updateSelectedCheat({ semi_vip: checked as boolean });
                    }}
                  />
                  <Label htmlFor="edit-semi_vip">{t("form.semiVip")}</Label>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-link">{t("form.link")}</Label>
                <Input
                  id="edit-link"
                  placeholder={t("form.linkPlaceholder")}
                  value={selectedCheat.link ?? ''}
                  onChange={(e) =>
                    updateSelectedCheat({ link: e.target.value })
                  }
                />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={handleEditClose} disabled={isLoadingEdit}>
              {t("form.cancel")}
            </Button>
            <Button onClick={updateCheatFromPopup} disabled={isLoadingEdit}>
              {isLoadingEdit ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("form.saving") || "Enregistrement..."}
                </>
              ) : (
                t("form.save")
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};