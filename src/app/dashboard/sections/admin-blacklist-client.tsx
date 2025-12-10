"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SmartPagination } from "@/components/ui/smart-pagination";
import { PlusIcon } from "@heroicons/react/24/outline";
import { toast } from "sonner";
import { SpecialUser } from "@/types/special-user";
import { useTranslations } from "@/hooks/use-translations";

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
  initialUsers: SpecialUser[];
}

export const AdminBlacklistClient: React.FC<AdminBlacklistClientProps> = ({ session, initialUsers }) => {
  const t = useTranslations("adminBlacklist");
  const [items, setItems] = useState<SpecialUser[]>(initialUsers);
  const [loading, setLoading] = useState(false);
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

  const fetchList = async () => {
    try {
      setLoading(true);
      
      const resp = await fetch('/api/admin/blacklist');
      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${errorText.substring(0, 200)}`);
      }
      const data = await resp.json();
      
      const arr: SpecialUser[] = Array.isArray(data?.users) ? data.users : [];
      
      if (arr.length === 0) {
        toast.info(t("toasts.noUsers"));
        setItems([]);
        return;
      }
      
      // Charger séquentiellement tous les utilisateurs Discord dans le cache global
      for (const user of arr) {
        if (!globalDiscordCache[user.discord_id]) {
          await populateDiscordInfo(user.discord_id);
          await sleep(100); // Delay between calls
        }
      }
      
      // Maintenant que le cache global est plein, créer les utilisateurs avec les infos du cache
      const populatedUsers: SpecialUser[] = arr.map((user: SpecialUser) => {
        const discordInfo = globalDiscordCache[user.discord_id];
        return {
          ...user,
          discord_info: discordInfo || undefined
        };
      });
      
      setItems(populatedUsers);
    } catch (e: any) {
      console.error("Erreur fetchList:", e);
      toast.error(t("toasts.errorRetrievingList").replace("{{message}}", e.message));
    } finally {
      setLoading(false);
    }
  };

  const submitAdd = async () => {
    try {
      const resp = await fetch('/api/admin/blacklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      console.error("Erreur submitAdd:", e);
      toast.error(t("toasts.errorAdding").replace("{{message}}", e.message));
    }
  };

  // Recharger le cache depuis localStorage au montage
  useEffect(() => {
    globalDiscordCache = getDiscordCache();
  }, []);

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
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">{t("loading")}</div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("tableHeaders.user")}</TableHead>
                    <TableHead>{t("tableHeaders.username")}</TableHead>
                    <TableHead>{t("tableHeaders.discordId")}</TableHead>
                    <TableHead>{t("tableHeaders.status")}</TableHead>
                    <TableHead>{t("tableHeaders.reason")}</TableHead>
                    <TableHead>{t("tableHeaders.addedBy")}</TableHead>
                    <TableHead>{t("tableHeaders.created")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((u) => (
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
                      <TableCell className="truncate max-w-[260px]" title={u.reason || undefined}>{u.reason || '-'}</TableCell>
                      <TableCell className="font-mono text-xs">{u.added_by || '-'}</TableCell>
                      <TableCell className="whitespace-nowrap">{u.created_at ? new Date(u.created_at).toLocaleString('fr-FR') : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <SmartPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </>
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
              <Button onClick={submitAdd} disabled={!form.discord_id}>{t("form.save")}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
