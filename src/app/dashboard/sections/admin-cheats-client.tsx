"use client";

import { useTranslations } from "@/hooks/use-translations";

// Fonctions d'API pour l'administration des cheats
const getAllCheats = async () => {
  const response = await fetch('/api/admin/cheats');
  if (!response.ok) throw new Error('Failed to fetch cheats');
  const data = await response.json();
  return data.cheats;
};

const addCheat = async (cheat: Omit<Cheat, 'id'>, file: File | null, csrfToken: string | null) => {
  const formData = new FormData();
  
  // Ajouter les champs du cheat
  formData.append('name', cheat.name);
  formData.append('mode', cheat.mode || '');
  formData.append('extension', cheat.extension || '');
  formData.append('platform', 'PC');
  // Envoyer call_of_duty (titre du jeu) - l'API le convertira en game_id
  formData.append('call_of_duty', (cheat as any).call_of_duty || '');
  formData.append('crack', String(cheat.crack));
  formData.append('client', cheat.client || '');
  formData.append('vip', String(cheat.vip));
  formData.append('statut', cheat.statut || 'Working');
  
  // Ajouter le fichier si présent
  if (file) {
    formData.append('file', file);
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
  if (!response.ok) throw new Error('Failed to add cheat');
  return response.json();
};

const updateCheat = async (id: string, cheat: Omit<Cheat, 'id'>, csrfToken: string | null) => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  // Convertir le cheat pour envoyer call_of_duty si nécessaire (pour compatibilité)
  const cheatToSend = { ...cheat } as any;
  if (cheatToSend.game_id && !cheatToSend.call_of_duty) {
    // Si on a game_id mais pas call_of_duty, on garde game_id
    // Sinon, on envoie call_of_duty pour que l'API le convertisse
  }
  const response = await fetch('/api/admin/cheats', {
    method: 'PUT',
    headers,
    body: JSON.stringify({ id, ...cheatToSend, call_of_duty: (cheat as any).call_of_duty })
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

import React, { useState, useMemo } from "react";
import { Cheat } from "@/types/cheat";
import { Skeleton } from "@/components/ui/skeleton";
import { useCsrfToken } from "@/hooks/use-csrf";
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
import { AdminCheatsHeader } from "@/components/server/blocks/admin-cheats-header";
import { CheatsTable } from "@/components/server/blocks/cheats-table";

// Liste des jeux COD prédéfinis
const predefinedCODGames = [
  "Call of Duty: Advanced Warfare",
  "Call of Duty: Black Ops",
  "Call of Duty: Black Ops 2",
  "Call of Duty: Black Ops 3",
  "Call of Duty: Black Ops 4",
  "Call of Duty: Black Ops Cold War",
  "Call of Duty: Ghosts",
  "Call of Duty: Infinite Warfare",
  "Call of Duty 4: Modern Warfare",
  "Call of Duty: Modern Warfare 2",
  "Call of Duty: Modern Warfare 3",
  "Call of Duty: World at War",
  "Call of Duty: World War 2"
];

interface AdminCheatsClientProps {
  session: any;
  initialCheats: Cheat[];
}

export const AdminCheatsClient: React.FC<AdminCheatsClientProps> = ({ session, initialCheats }) => {
  const t = useTranslations("adminCheats");
  const { token: csrfToken } = useCsrfToken();
  const [cheats, setCheats] = useState<Cheat[]>(initialCheats);
  const [loading, setLoading] = useState(false);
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

  // État pour gérer l'input personnalisé dans l'édition
  const [editCustomGame, setEditCustomGame] = useState("");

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

  // Fonction pour vérifier si un jeu est prédéfini
  const isGamePredefined = (gameName: string) => {
    return predefinedCODGames.includes(gameName);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCheat(id, csrfToken || null);
      setCheats(cheats.filter((cheat) => cheat.id !== id));
      toast.success(t("toasts.cheatDeleted"));
    } catch (error) {
      toast.error(t("toasts.errorDeleting"));
    }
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
    setEditCustomGame("");
  };

  // Fonction pour ouvrir le dialog d'édition avec la logique "Other"
  const handleEditOpen = (cheat: Cheat) => {
    setSelectedCheat(cheat);
    
    // Si le jeu n'est pas dans la liste prédéfinie, on met "Other" et on remplit l'input
    const cheatWithCallOfDuty = cheat as any;
    if (!isGamePredefined(cheatWithCallOfDuty.call_of_duty)) {
      setEditCustomGame(cheatWithCallOfDuty.call_of_duty);
      setSelectedCheat({...cheat, call_of_duty: "Other"} as any);
    } else {
      setEditCustomGame("");
    }
    
    setIsEditCheatOpen(true);
  };

  const addCheatFromPopup = async () => {
    if (session?.user) {
      if (isLoadingAdd) return; // Empêcher les clics multiples
      
      try {
        if (!selectedFile) {
          toast.error('Veuillez sélectionner un fichier');
          return;
        }

        if (!csrfToken) {
          toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
          return;
        }

        setIsLoadingAdd(true);

        // Créer un objet cheat sans l'ID pour l'ajout (l'ID sera généré par le backend)
        const cheatWithCallOfDuty = cheat as any;
        const cheatToAdd = {
          name: cheat.name,
          call_of_duty: cheatWithCallOfDuty.call_of_duty,
          mode: cheat.mode,
          crack: cheat.crack,
          client: cheat.client,
          platform: "PC", // Valeur par défaut
          link: "", // Le lien sera généré par l'API après l'upload
          extension: cheat.extension,
          vip: cheat.vip,
          statut: cheat.statut || "Working", // Valeur par défaut si vide
        };
        
        await addCheat(cheatToAdd as unknown as Cheat, selectedFile, csrfToken);
        toast.success(t("toasts.cheatAdded"));
        handleClose();
        const response = await getAllCheats();
        setCheats(response);
      } catch (error) {
        toast.error(t("toasts.errorAdding"));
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

        // Si "Other" est sélectionné, utiliser la valeur de l'input personnalisé
        const selectedCheatWithCallOfDuty = selectedCheat as any;
        const finalCheat = {
          ...selectedCheat,
          call_of_duty: selectedCheatWithCallOfDuty.call_of_duty === "Other" ? editCustomGame : selectedCheatWithCallOfDuty.call_of_duty
        } as any;
        
        await updateCheat(selectedCheat.id, finalCheat, csrfToken || null);
        toast.success(t("toasts.cheatUpdated"));
        handleEditClose();
        const response = await getAllCheats();
        setCheats(response);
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
                  <Label htmlFor="call_of_duty">{t("form.callOfDuty")}</Label>
                  <Select
                    value={(cheat as any).call_of_duty}
                    onValueChange={(value) =>
                      updateCheatPopup({ call_of_duty: value } as any)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t("form.gamePlaceholder")}
                        className="w-full"
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[9999]">
                      <SelectItem value="Call of Duty: Advanced Warfare">
                        Call of Duty: Advanced Warfare
                      </SelectItem>
                      <SelectItem value="Call of Duty: Black Ops">
                        Call of Duty: Black Ops
                      </SelectItem>
                      <SelectItem value="Call of Duty: Black Ops 2">
                        Call of Duty: Black Ops 2
                      </SelectItem>
                      <SelectItem value="Call of Duty: Black Ops 3">
                        Call of Duty: Black Ops 3
                      </SelectItem>
                      <SelectItem value="Call of Duty: Black Ops 4">
                        Call of Duty: Black Ops 4
                      </SelectItem>
                      <SelectItem value="Call of Duty: Black Ops Cold War">
                        Call of Duty: Black Ops Cold War
                      </SelectItem>
                      <SelectItem value="Call of Duty: Ghosts">
                        Call of Duty: Ghosts
                      </SelectItem>
                      <SelectItem value="Call of Duty: Infinite Warfare">
                        Call of Duty: Infinite Warfare
                      </SelectItem>
                      <SelectItem value="Call of Duty 4: Modern Warfare">
                        Call of Duty 4: Modern Warfare
                      </SelectItem>
                      <SelectItem value="Call of Duty: Modern Warfare 2">
                        Call of Duty: Modern Warfare 2
                      </SelectItem>
                      <SelectItem value="Call of Duty: Modern Warfare 3">
                        Call of Duty: Modern Warfare 3
                      </SelectItem>
                      <SelectItem value="Call of Duty: World at War">
                        Call of Duty: World at War
                      </SelectItem>
                      <SelectItem value="Call of Duty: World War 2">
                        Call of Duty: World War 2
                      </SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {(cheat as any).call_of_duty === "Other" && (
                  <div className="space-y-2">
                    <Label htmlFor="other">{t("form.other")}</Label>
                    <Input
                      id="other"
                      placeholder={t("form.otherGamePlaceholder")}
                      onChange={(e) =>
                        updateCheatPopup({ call_of_duty: e.target.value } as any)
                      }
                    />
                  </div>
                )}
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
                <div className="flex items-center gap-16">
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
                </div>
                <div className="space-y-2">
                  <Label htmlFor="file">Fichier du cheat *</Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".dll,.exe,.zip,.rar"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFile(file);
                        // Mettre à jour l'extension automatiquement si possible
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
              <CheatsTable
                cheats={paginatedCheats}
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
                <Label htmlFor="edit-call_of_duty">{t("form.callOfDuty")}</Label>
                <Select
                  value={(selectedCheat as any).call_of_duty}
                  onValueChange={(value) =>
                    updateSelectedCheat({ call_of_duty: value } as any)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("form.gamePlaceholder")} className="w-full" />
                  </SelectTrigger>
                  <SelectContent className="z-[9999]">
                    <SelectItem value="Call of Duty: Advanced Warfare">
                      Call of Duty: Advanced Warfare
                    </SelectItem>
                    <SelectItem value="Call of Duty: Black Ops">
                      Call of Duty: Black Ops
                    </SelectItem>
                    <SelectItem value="Call of Duty: Black Ops 2">
                      Call of Duty: Black Ops 2
                    </SelectItem>
                    <SelectItem value="Call of Duty: Black Ops 3">
                      Call of Duty: Black Ops 3
                    </SelectItem>
                    <SelectItem value="Call of Duty: Black Ops 4">
                      Call of Duty: Black Ops 4
                    </SelectItem>
                    <SelectItem value="Call of Duty: Black Ops Cold War">
                      Call of Duty: Black Ops Cold War
                    </SelectItem>
                    <SelectItem value="Call of Duty: Ghosts">
                      Call of Duty: Ghosts
                    </SelectItem>
                    <SelectItem value="Call of Duty: Infinite Warfare">
                      Call of Duty: Infinite Warfare
                    </SelectItem>
                    <SelectItem value="Call of Duty 4: Modern Warfare">
                      Call of Duty 4: Modern Warfare
                    </SelectItem>
                    <SelectItem value="Call of Duty: Modern Warfare 2">
                      Call of Duty: Modern Warfare 2
                    </SelectItem>
                    <SelectItem value="Call of Duty: Modern Warfare 3">
                      Call of Duty: Modern Warfare 3
                    </SelectItem>
                    <SelectItem value="Call of Duty: World at War">
                      Call of Duty: World at War
                    </SelectItem>
                    <SelectItem value="Call of Duty: World War 2">
                      Call of Duty: World War 2
                    </SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(selectedCheat as any).call_of_duty === "Other" && (
                <div className="space-y-2">
                  <Label htmlFor="edit-other">{t("form.otherGame")}</Label>
                  <Input
                    id="edit-other"
                    placeholder={t("form.otherGamePlaceholder")}
                    value={editCustomGame}
                    onChange={(e) => setEditCustomGame(e.target.value)}
                  />
                </div>
              )}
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
                  <SelectContent>
                    <SelectItem value="DLL">DLL</SelectItem>
                    <SelectItem value="GSC">GSC</SelectItem>
                    <SelectItem value="EXE">EXE</SelectItem>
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
              <div className="flex items-center gap-16">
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