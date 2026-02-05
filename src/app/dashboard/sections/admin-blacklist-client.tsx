"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SmartPagination } from "@/components/ui/smart-pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { toast } from "sonner";
import { SpecialUser } from "@/types/special-user";
import { useTranslations } from "@/hooks/use-translations";
import { useDeleteWithRollback } from "@/hooks/use-delete-with-rollback";
import { useCsrfToken } from "@/hooks/use-csrf";

// Cache persistant avec localStorage pour survivre aux refreshs
const DISCORD_CACHE_KEY = 'FEGYIUfegbhdzFDegfyhfesHBYFUDESZGybuFEZDbsdhuicq';

const getDiscordCache = (): Record<string, any> => {
  if (typeof window === 'undefined') return {};
  try {
    const cached = localStorage.getItem(DISCORD_CACHE_KEY);
    return cached ? JSON.parse(cached) : {};
  } catch {
    return {};
  }
};

const setDiscordCache = (cache: Record<string, any>) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DISCORD_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore localStorage errors
  }
};

// Initialiser le cache depuis localStorage
let globalDiscordCache = getDiscordCache();


interface AdminBlacklistClientProps {
  session: any;
}

export const AdminBlacklistClient: React.FC<AdminBlacklistClientProps> = ({ session }) => {
  const t = useTranslations("adminBlacklist");
  const { token: csrfToken, loading: csrfLoading } = useCsrfToken();
  const { deleteWithRollback } = useDeleteWithRollback<SpecialUser>();
  const [items, setItems] = useState<SpecialUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState<SpecialUser>({ discord_id: '', status: 'black', reason: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  const populateDiscordInfo = async (discordId: string): Promise<SpecialUser['discord_info'] | null> => {
    // Vérifier le cache d'abord
    if (globalDiscordCache[discordId]) {
      return globalDiscordCache[discordId];
    }
    
    try {
      const response = await fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${discordId}`);
      if (!response.ok) {
        return null;
      }

      const discordData = await response.json();

      const formattedData = {
        id: discordData.id,
        username: discordData.username,
        global_name: discordData.global_name,
        avatar: discordData.avatar,
        banner_color: discordData.banner?.color || null,
        accent_color: discordData.accent_color,
        badges: discordData.badges || [],
        created_at: discordData.created_at,
        discriminator: discordData.raw?.discriminator || "0",
        raw: discordData.raw
      };

      // Mettre en cache global ET localStorage
      globalDiscordCache[discordId] = formattedData;
      setDiscordCache(globalDiscordCache);
      return formattedData;

    } catch (error) {
      return null;
    }
  };

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      setIsInitialLoad(true);
      
      // Récupérer les utilisateurs de la table retard
      const resp = await fetch('/api/admin/blacklist');
      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${errorText.substring(0, 200)}`);
      }
      const data = await resp.json();
      
      const dbUsers: SpecialUser[] = Array.isArray(data?.users) 
        ? data.users.map((u: SpecialUser) => ({ ...u, source: 'database' as const }))
        : [];
      
      // Récupérer les bannis Discord
      let discordBans: SpecialUser[] = [];
      try {
        const discordResp = await fetch('/api/admin/blacklist/discord-bans');
        if (discordResp.ok) {
          const discordData = await discordResp.json();
          discordBans = Array.isArray(discordData?.bans) ? discordData.bans : [];
        }
      } catch {
        // do nothing
      }
      
      // Combiner les deux listes et supprimer les doublons (priorité à la DB)
      const dbUserIds = new Set(dbUsers.map(u => u.discord_id));
      const uniqueDiscordBans = discordBans.filter(ban => !dbUserIds.has(ban.discord_id));
      const arr: SpecialUser[] = [...dbUsers, ...uniqueDiscordBans];
      
      if (arr.length === 0) {
        toast.info(t("toasts.noUsers"));
        setItems([]);
        setIsInitialLoad(false);
        setLoading(false);
        return;
      }
      
      // Afficher les premières données immédiatement
      const firstBatch = arr.slice(0, 5);
      setItems(firstBatch.map((user: SpecialUser) => ({
        ...user,
        discord_info: globalDiscordCache[user.discord_id] || user.discord_info || undefined
      })));
      setIsInitialLoad(false);
      setLoading(false);
      
      // Charger le reste progressivement
      if (arr.length > 5) {
        const remainingUsers = arr.slice(5);
        remainingUsers.forEach((user: SpecialUser, index: number) => {
          setTimeout(() => {
            setItems(prev => {
              if (prev.find(u => u.discord_id === user.discord_id)) return prev;
              return [...prev, {
                ...user,
                discord_info: globalDiscordCache[user.discord_id] || user.discord_info || undefined
              }];
            });
          }, (index + 1) * 30);
        });
      }
      
      // Charger les infos Discord progressivement pour tous les utilisateurs qui n'en ont pas
      arr.forEach((user: SpecialUser, index: number) => {
        if (!globalDiscordCache[user.discord_id] && !user.discord_info) {
          setTimeout(async () => {
            const discordInfo = await populateDiscordInfo(user.discord_id);
            if (discordInfo) {
              setItems(prev => prev.map(u => 
                u.discord_id === user.discord_id 
                  ? { ...u, discord_info: discordInfo }
                  : u
              ));
            }
          }, index * 100); // Delay entre les appels Discord
        }
      });
    } catch (e: any) {
      toast.error(t("toasts.errorRetrievingList").replace("{{message}}", e.message));
      setIsInitialLoad(false);
      setLoading(false);
    }
  }, [t]);

  const submitAdd = async () => {
    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken };
      const resp = await fetch('/api/admin/blacklist', {
        method: 'POST',
        headers,
        body: JSON.stringify(form),
      });
      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${errorText.substring(0, 200)}`);
      }
      toast.success(t("toasts.userAdded"));
      setOpenAdd(false);
      setForm({ discord_id: '', status: 'black', reason: '' });
      fetchList();
    } catch (e: any) {
      toast.error(t("toasts.errorAdding").replace("{{message}}", e.message));
    }
  };

  const handleDelete = (discordId: string) => {
    const userToDelete = items.find((u) => u.discord_id === discordId);
    if (!userToDelete) return;

    if (!csrfToken) {
      toast.error(t("missingCsrfToken") || "Token CSRF manquant");
      return;
    }

    deleteWithRollback({
      item: userToDelete,
      itemId: discordId,
      onDelete: async (itemId) => {
        const resp = await fetch(`/api/admin/blacklist?discord_id=${itemId}`, {
          method: 'DELETE',
          headers: {
            'x-csrf-token': csrfToken,
          },
        });
        if (!resp.ok) {
          const errorText = await resp.text();
          throw new Error(`HTTP ${resp.status}: ${errorText.substring(0, 200)}`);
        }
        // Retirer de la liste après suppression réussie
        setItems((prev) => prev.filter((u) => u.discord_id !== itemId));
      },
      onRestore: (item) => {
        // Restaurer l'utilisateur dans la liste si annulé
        setItems((prev) => {
          const exists = prev.some((u) => u.discord_id === item.discord_id);
          if (!exists) {
            // Réinsérer à la bonne position (garder l'ordre)
            return [...prev, item].sort((a, b) => {
              const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
              const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
              return dateB - dateA; // Plus récent en premier
            });
          }
          return prev;
        });
      },
      successMessage: t("toasts.userDeleted"),
      cancelMessage: t("toasts.deletionCancelled") || "Suppression annulée",
      countdownSeconds: 5,
    });

    // Retirer immédiatement de la liste (sera restauré si annulé)
    setItems((prev) => prev.filter((u) => u.discord_id !== discordId));
  };

  // Initialiser le cache et charger les données au montage
  useEffect(() => {
    // Initialiser le cache Discord avant de charger les données
    globalDiscordCache = getDiscordCache();
    
    // Charger les données
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Charger une seule fois au montage

  // Effet pour réappliquer le cache Discord quand on revient sur la section ou après refresh
  useEffect(() => {
    if (items.length === 0) {
      return;
    }

    // Recharger le cache au cas où
    globalDiscordCache = getDiscordCache();

    let changed = false;
    const updatedItems = items.map((user) => {
      if (!user.discord_info && globalDiscordCache[user.discord_id]) {
        changed = true;
        return {
          ...user,
          discord_info: globalDiscordCache[user.discord_id],
        };
      }
      return user;
    });

    if (changed) {
      setItems(updatedItems);
    }
  }, [items]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(items.length / pageSize)), [items.length]);
  const paginated = useMemo(() => items.slice((currentPage - 1) * pageSize, currentPage * pageSize), [items, currentPage]);

  return (
      <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div>
          <Button onClick={() => setOpenAdd(true)} className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            {t("add")}
          </Button>
        </div>
      </div>

      <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
        <CardHeader>
          <CardTitle>{t("list")}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Tableau avec en-têtes statiques - affiché immédiatement */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("tableHeaders.user")}</TableHead>
                <TableHead>{t("tableHeaders.username")}</TableHead>
                <TableHead>{t("tableHeaders.discordId")}</TableHead>
                <TableHead>{t("tableHeaders.status")}</TableHead>
                <TableHead>{t("tableHeaders.source")}</TableHead>
                <TableHead>{t("tableHeaders.reason")}</TableHead>
                <TableHead>{t("tableHeaders.addedBy")}</TableHead>
                <TableHead>{t("tableHeaders.created")}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && isInitialLoad ? (
                // Skeletons pendant le chargement initial
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                  </TableRow>
                ))
              ) : paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    {t("loading")}
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((u) => (
                    <TableRow key={u.discord_id} className="hover:bg-neutral-200 dark:hover:bg-neutral-900/50">
                      <TableCell>
                        {(() => {
                          const discordInfo = u.discord_info || globalDiscordCache[u.discord_id];
                          return discordInfo ? (
                            <div className="flex items-center gap-2">
                              {discordInfo.avatar && (
                                <img
                                  src={discordInfo.avatar.link}
                                  alt="Avatar"
                                  className="w-6 h-6 rounded-full"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="text-sm font-medium truncate">
                                  {discordInfo.global_name || discordInfo.username}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm">{u.discord_id}</span>
                          );
                        })()}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-mono">
                          {(() => {
                            const discordInfo = u.discord_info || globalDiscordCache[u.discord_id];
                            return discordInfo?.username || t("notFound");
                          })()}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{u.discord_id}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          u.status === 'black' 
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' 
                            : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                        }`}>
                          {u.status === 'black' ? t("status.black") : t("status.white")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          u.source === 'discord'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                        }`}>
                          {u.source === 'discord' ? t("source.discord") : t("source.database")}
                        </span>
                      </TableCell>
                      <TableCell className="truncate max-w-[260px]" title={u.reason || undefined}>{u.reason || '-'}</TableCell>
                      <TableCell className="font-mono text-xs">{u.added_by || '-'}</TableCell>
                      <TableCell className="whitespace-nowrap">{u.created_at ? new Date(u.created_at).toLocaleString('fr-FR') : '-'}</TableCell>
                      <TableCell className="text-right items-end">
                        {u.source === 'database' ? (
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => handleDelete(u.discord_id)}
                            className="flex items-center gap-1"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>

          {!isInitialLoad && totalPages > 1 && (
            <SmartPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("addUpdateTitle")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="discord_id">{t("form.discordId")}</Label>
              <Input 
                id="discord_id" 
                value={form.discord_id} 
                onChange={(e) => setForm({ ...form, discord_id: e.target.value })} 
                placeholder={t("form.discordIdPlaceholder")} 
              />
            </div>

            <div className="space-y-2">
              <Label>{t("form.status")}</Label>
              <Select value={form.status} onValueChange={(v: 'black' | 'white') => setForm({ ...form, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="black">{t("status.black")}</SelectItem>
                  <SelectItem value="white">{t("status.white")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">{t("form.reason")}</Label>
              <Input 
                id="reason" 
                value={form.reason || ''} 
                onChange={(e) => setForm({ ...form, reason: e.target.value })} 
                placeholder={t("form.reasonPlaceholder")} 
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpenAdd(false)}>{t("form.cancel")}</Button>
              <Button onClick={submitAdd} disabled={!form.discord_id || !csrfToken}>{t("form.save")}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
