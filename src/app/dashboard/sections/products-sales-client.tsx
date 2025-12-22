"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { toast } from "sonner";
import { TrashIcon, MagnifyingGlassIcon, PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import { 
  Vente, 
  NewVenteForm, 
  AvailableUser, 
  ProductsSalesClientProps,
  DiscordUser
} from "@/types/products-sales";
import { ViewVenteDialog } from "@/components/client/blocks/view-vente-dialog";
import { AddVenteDialog } from "@/components/client/forms/add-vente-dialog";
import { EditVenteDialog } from "@/components/client/forms/edit-vente-dialog";
import { StatsSection } from "@/components/client/blocks/stats-section";
import { useTranslations } from "@/hooks/use-translations";


// Composant pour une ligne de vente (mémorisé)
const VenteRow = React.memo(({ 
  vente, 
  discordCache, 
  onOpenInfo, 
  onOpenEdit, 
  onDelete,
  isAdmin,
  t
}: { 
  vente: Vente; 
  discordCache: React.MutableRefObject<Record<string, DiscordUser>>;
  onOpenInfo: (vente: Vente) => void;
  onOpenEdit: (vente: Vente) => void;
  onDelete: (id: number) => void;
  isAdmin: boolean;
  t: (key: string) => string;
}) => (
  <TableRow className="hover:bg-neutral-200 dark:hover:bg-neutral-900/50">
    <TableCell className="font-mono text-sm">#{vente.id}</TableCell>
    <TableCell>
      <div className="max-w-[200px]">
        <div className="font-medium truncate">{vente.title}</div>
        {vente.notes && (
          <div className="text-xs text-muted-foreground truncate">
            {vente.notes}
          </div>
        )}
      </div>
    </TableCell>
    <TableCell>
      <Badge variant={vente.type === 'compte' ? 'default' : 'secondary'}>
        {vente.type === 'compte' ? t("types.account") : t("types.cheat")}
      </Badge>
    </TableCell>
    <TableCell>
      <span className="font-bold text-green-500">{parseFloat(vente.price.toString())}€</span>
    </TableCell>
    <TableCell>
      <span className="font-bold text-green-500">{(parseFloat(vente.price.toString()) || 0) - (parseFloat(vente.og_price?.toString() || '0') || 0)}€</span>
    </TableCell>
    <TableCell>
      {(() => {
        const sellerInfo = vente.sellerInfo || discordCache.current[vente.selled_by || '' ];
        return sellerInfo ? (
          <div className="flex items-center gap-2">
            {sellerInfo.avatar && (
              <img
                src={sellerInfo.avatar.link}
                alt="Avatar vendeur"
                className="w-6 h-6 rounded-full"
              />
            )}
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">
                {sellerInfo.global_name || sellerInfo.username}
              </div>
            </div>
          </div>
        ) : (
          <span className="text-sm">{vente.selled_by}</span>
        );
      })()}
    </TableCell>
    <TableCell>
      {(() => {
        if (!vente.buy_by) {
          return <span className="text-sm text-muted-foreground">-</span>;
        }
        const buyerInfo = vente.buyerInfo || discordCache.current[vente.buy_by];
        return buyerInfo ? (
          <div className="flex items-center gap-2">
            {buyerInfo.avatar && (
              <img
                src={buyerInfo.avatar.link}
                alt="Avatar acheteur"
                className="w-6 h-6 rounded-full"
              />
            )}
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">
                {buyerInfo.global_name || buyerInfo.username}
              </div>
            </div>
          </div>
        ) : (
          <span className="text-sm">{vente.buy_by}</span>
        );
      })()}
    </TableCell>
    <TableCell>
      <span className="text-sm">
        {new Date(vente.date as string).toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: '2-digit'
        })}
      </span>
    </TableCell>
    <TableCell>
      {vente.buy_by ? (
        <Badge variant="default" className="bg-green-500/20 text-green-400 border-green-500/30">
          {t("status.sold")}
        </Badge>
      ) : (
        <Badge variant="outline" className="text-yellow-500 border-yellow-500/30">
          {t("status.pending")}
        </Badge>
      )}
    </TableCell>
    <TableCell className="text-right space-x-2">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onOpenInfo(vente)}
        className="h-8 w-8 p-0"
      >
        <MagnifyingGlassIcon className="h-4 w-4" />
      </Button>
      {isAdmin && (
        <>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onOpenEdit(vente)}
            className="h-8 w-8 p-0"
          >
            <PencilIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="destructive"
            size="icon"
            onClick={() => onDelete(parseInt(vente.id))}
            className="h-8 w-8 p-0"
          >
            <TrashIcon className="h-4 w-4" />
          </Button>
        </>
      )}
    </TableCell>
  </TableRow>
));

VenteRow.displayName = 'VenteRow';

// Composant principal optimisé
const ProductsSalesContent: React.FC<ProductsSalesClientProps> = ({ userRoles }) => {
  const t = useTranslations("sales");
  const isAdmin = userRoles.isAdmin;

  const [ventes, setVentes] = useState<Vente[]>([]);
  const [loading, setLoading] = useState(true);
  const [openInfoDialog, setOpenInfoDialog] = useState(false);
  const [selectedVente, setSelectedVente] = useState<Vente | null>(null);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [editingVente, setEditingVente] = useState<Vente | null>(null);
  const [isOpeningAddDialog, setIsOpeningAddDialog] = useState(false);
  const [hasLoadedVentes, setHasLoadedVentes] = useState(false);
  const didInitRef = useRef(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Cache persistant for Discord infos
  const discordCache = useRef<Record<string, DiscordUser>>({});

  const [editVente, setEditVente] = useState<NewVenteForm>({
    title: '',
    price: '',
    price_without_benefit: '',
    type: 'compte',
    notes: '',
    selled_by: '',
    buy_by: '',
    email: '',
    login: '',
    old_mdp: '',
    new_mdp: '',
    secret: '',
    balance: '',
    level: '',
    country: '',
    region: '',
    origin: '',
    last_activity: '',
    register_date: '',
    two_fa: false,
    friends: '',
    total_games: '',
    total_skins: '',
    cheat_key: '',
    link: '',
    help: '',
    review: false
  });

  const [recentVentes, setRecentVentes] = useState<Vente[]>([]);
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Fonctions utilitaires mémorisées
  const sleep = useCallback((ms: number) => new Promise((r) => setTimeout(r, ms)), []);

  const fetchDiscordUser = useCallback(async (userId: string): Promise<DiscordUser | null> => {
    if (discordCache.current[userId]) {
      return discordCache.current[userId];
    }

    try {
      const response = await fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${userId}`);
      if (!response.ok) return null;
      const discordData = await response.json();

      const userData: DiscordUser = {
        id: discordData.id,
        username: discordData.username,
        global_name: discordData.global_name,
        avatar: discordData.avatar,
        discriminator: discordData.raw?.discriminator || "0",
        created_at: discordData.created_at,
        accent_color: discordData.accent_color,
        banner: discordData.banner,
        badges: discordData.badges,
        raw: discordData.raw
      };

      discordCache.current[userId] = userData;
      return userData;
    } catch {
      return null;
    }
  }, []);


  const paginatedVentes = useMemo(() => {
    const sortedVentes = [...ventes].sort((a, b) => parseInt(b.id) - parseInt(a.id));
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedVentes.slice(startIndex, startIndex + itemsPerPage);
  }, [ventes, currentPage]);

  const totalPages = Math.ceil(ventes.length / itemsPerPage);

  // Fonctions de gestion mémorisées
  const openInfo = useCallback((vente: Vente) => {
    setSelectedVente(vente);
    setOpenInfoDialog(true);
  }, []);

  const openEdit = useCallback((vente: Vente) => {
    setEditingVente(vente);
    setEditVente(prev => ({
      title: vente.title,
      price: vente.price.toString(),
      price_without_benefit: vente.og_price?.toString() || '',
      type: vente.type as 'compte' | 'cheat',
      notes: vente.notes || '',
      selled_by: vente.selled_by || '',
      buy_by: vente.buy_by || '',
      email: vente.compte?.email || '',
      login: vente.compte?.login || '',
      old_mdp: vente.compte?.old_password || '',
      new_mdp: vente.compte?.new_password || '',
      balance: vente.compte?.balance?.toString() || '',
      level: vente.compte?.level?.toString() || '',
      country: vente.compte?.country || '',
      region: vente.compte?.region || '',
      origin: vente.compte?.origin || '',
      last_activity: vente.compte?.last_activity || '',
      register_date: (vente.compte && 'register_date' in vente.compte) ? (vente.compte as any).register_date || '' : '',
      two_fa: (vente.compte && 'two_fa' in vente.compte) ? (vente.compte as any).two_fa || false : false,
      friends: vente.compte?.friends?.toString() || '',
      total_games: (vente.compte && 'total_games' in vente.compte) ? (vente.compte as any).total_games?.toString() || '' : '',
      total_skins: (vente.compte && 'total_skins' in vente.compte) ? (vente.compte as any).total_skins?.toString() || '' : '',
      cheat_key: vente.cheat?.key || '',
      link: vente.cheat?.link || '',
      help: (vente.cheat && 'help' in vente.cheat) ? (vente.cheat as any).help || '' : '',
      review: (vente.cheat && 'review' in vente.cheat) ? (vente.cheat as any).review || false : false,
      secret: prev.secret || '',  // Preserve secret field from previous state
    }));
    setOpenEditDialog(true);
  }, []);

  const handleDelete = useCallback(async (id: number) => {
    try {
      const response = await fetch(`/api/ventes/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete sale');
      }

      toast.success(t("toasts.saleDeleted"));
      setVentes(ventes.filter(vente => vente.id !== id.toString()));
    } catch (error) {
      toast.error(t("toasts.errorDeleting") || 'Error deleting sale');
    }
  }, [ventes, t]);

  const refreshVentes = useCallback(() => {
    setHasLoadedVentes(false);
    setLoading(true);
    setCurrentPage(1);
  }, []);

  const fetchAvailableUsers = useCallback(async () => {
    if (availableUsers.length > 0) {
      return;
    }

    setLoadingUsers(true);
    try {
      const response = await fetch("/api/ventes/users");
      if (!response.ok) throw new Error("Error loading users");
      const data = await response.json();

      const populatedUsers: AvailableUser[] = [];
      for (const user of data) {
        const discordInfo = await fetchDiscordUser(user.name);
        populatedUsers.push({
          ...user,
          discord_info: discordInfo || undefined
        });
        await sleep(100);
      }

      setAvailableUsers(populatedUsers);
    } catch (error) {
      toast.error(t("toasts.errorLoadingUsers"));
      throw error;
    } finally {
      setLoadingUsers(false);
    }
  }, [availableUsers.length, fetchDiscordUser, sleep, t]);

  const handleAddVente = useCallback(async (venteData: NewVenteForm) => {
    try {
      const response = await fetch("/api/ventes", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...venteData,
          price: parseFloat(venteData.price),
          price_without_benefit: venteData.price_without_benefit ? parseFloat(venteData.price_without_benefit) : null,
          level: venteData.level ? parseInt(venteData.level) : 0,
          friends: venteData.friends ? parseInt(venteData.friends) : 0,
          total_games: venteData.total_games ? parseInt(venteData.total_games) : 0,
          total_skins: venteData.total_skins ? parseInt(venteData.total_skins) : 0,
          balance: venteData.balance ? parseFloat(venteData.balance) : 0
        })
      });

      if (!response.ok) throw new Error("Error adding sale");

      const addedVente = await response.json();

      const sellerInfo = await fetchDiscordUser(addedVente.selled_by);
      const buyerInfo = addedVente.buy_by ? await fetchDiscordUser(addedVente.buy_by) : null;

      setVentes([{ ...addedVente, sellerInfo: sellerInfo || undefined, buyerInfo: buyerInfo || undefined }, ...ventes]);
      toast.success(t("toasts.saleAdded"));
    } catch (error) {
      toast.error(t("toasts.errorAdding"));
      throw error;
    }
  }, [ventes, fetchDiscordUser, t]);

  const handleEditVente = useCallback(async (venteData: NewVenteForm, venteId: number) => {
    try {
      const response = await fetch(`/api/ventes/${venteId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...venteData,
          price: parseFloat(venteData.price),
          price_without_benefit: venteData.price_without_benefit ? parseFloat(venteData.price_without_benefit) : null,
          level: venteData.level ? parseInt(venteData.level) : 0,
          friends: venteData.friends ? parseInt(venteData.friends) : 0,
          total_games: venteData.total_games ? parseInt(venteData.total_games) : 0,
          total_skins: venteData.total_skins ? parseInt(venteData.total_skins) : 0,
          balance: venteData.balance ? parseFloat(venteData.balance) : 0
        })
      });

      if (!response.ok) throw new Error("Error editing sale");

      const updatedVente = await response.json();

      // Mettre à jour la liste des ventes
      setVentes(ventes.map(v => v.id === venteId.toString() ? {
        ...updatedVente,
        sellerInfo: v.sellerInfo,
        buyerInfo: v.buyerInfo
      } : v));

      toast.success(t("toasts.saleEdited"));
    } catch (error) {
      toast.error(t("toasts.errorEditing"));
      throw error;
    }
  }, [ventes, t]);

  // Effects
  useEffect(() => {
    if (!isAdmin) return;
    const fetchRecent = async () => {
      try {
        const res = await fetch("https://api-hackoncod.vercel.app/api/ventes/last-days");
        if (!res.ok) throw new Error("Error loading stats");
        const data = await res.json();
        setRecentVentes(Array.isArray(data) ? data : []);
      } catch (e) {
        toast.error(t("toasts.errorLoadingStats"));
      }
    };
    fetchRecent();
  }, [isAdmin, t]);

  useEffect(() => {
    if (!isAdmin) return;
    if (didInitRef.current) return;
    didInitRef.current = true;

    if (hasLoadedVentes && ventes.length > 0) return;

    const fetchVentes = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/ventes");
        if (!response.ok) throw new Error("Error loading");
        const data = await response.json();

        const uniqueUserIds = new Set<string>();
        for (const vente of data as Vente[]) {
          uniqueUserIds.add(vente.selled_by || '');
          if (vente.buy_by) uniqueUserIds.add(vente.buy_by);
        }

        for (const userId of uniqueUserIds) {
          if (!discordCache.current[userId]) {
            await fetchDiscordUser(userId);
            await sleep(100);
          }
        }

        const populatedVentes: Vente[] = data.map((vente: Vente) => ({
          ...vente,
          sellerInfo: discordCache.current[vente.selled_by || ''] || undefined,
          buyerInfo: vente.buy_by ? discordCache.current[vente.buy_by] || undefined : undefined
        }));

        setVentes(populatedVentes);
        setHasLoadedVentes(true);
      } catch (error) {
        toast.error(t("toasts.errorLoadingSales"));
      } finally {
        setLoading(false);
      }
    };

    fetchVentes();
  }, [isAdmin, hasLoadedVentes, ventes.length, fetchDiscordUser, sleep, t]);

  if (!isAdmin) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">{t("accessDenied")}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-neutral-700 rounded w-1/4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-neutral-700 rounded"></div>
            <div className="h-4 bg-neutral-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <div className="flex items-center gap-2">
          <Button onClick={refreshVentes} variant="outline" className="flex items-center gap-2" disabled={loading}>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {t("refresh")}
          </Button>
          <Button
            onClick={async () => {
              if (isOpeningAddDialog) return;
              setIsOpeningAddDialog(true);
              try {
                await fetchAvailableUsers();
                setOpenAddDialog(true);
              } finally {
                setIsOpeningAddDialog(false);
              }
            }}
            disabled={isOpeningAddDialog}
            className="flex items-center gap-2"
          >
            {isOpeningAddDialog ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent text-white" />
                {t("loading")}
              </>
            ) : (
              <>
                <PlusIcon className="h-4 w-4" />
                {t("addSale")}
              </>
            )}
          </Button>
        </div>
      </div>

      {hasLoadedVentes && ventes.length > 0 ? (
        <StatsSection ventes={ventes} recentVentes={ventes} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 grid-cols-4 w-full">
            <div className="col-span-3">
              <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 h-full w-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t("salesLast7Days")}</CardTitle>
                </CardHeader>
                <CardContent className="w-full px-4">
                  <div className="flex items-center justify-center h-32">
                    <div className="text-sm text-muted-foreground">{t("loadingStats")}</div>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="flex flex-col gap-1 h-full">
              <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
                <div className="flex items-center gap-2 h-full">
                  <p className="text-2xl font-bold ml-3">- <span className="text-xs text-muted-foreground">{t("stats.sales")}</span></p>
                </div>
              </Card>
              <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
                <div className="flex items-center gap-2 h-full">
                  <p className="text-2xl font-bold ml-3">€0.00 <span className="text-xs text-muted-foreground">{t("stats.totalPrice")}</span></p>
                </div>
              </Card>
              <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
                <div className="flex items-center gap-2 h-full">
                  <p className="text-2xl font-bold ml-3 text-green-500">€0.00 <span className="text-xs text-muted-foreground">{t("stats.benefit")}</span></p>
                </div>
              </Card>
              <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50 p-3 flex-1">
                <div className="flex items-center gap-2 h-full">
                  <p className="text-2xl font-bold ml-3">- <span className="text-xs text-muted-foreground">{t("stats.today")}</span></p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
        <CardHeader>
          <CardTitle>{t("listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {!hasLoadedVentes ? (
            <div className="py-10 text-center text-sm text-muted-foreground">{t("loadingSales")}</div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("tableHeaders.id")}</TableHead>
                    <TableHead>{t("tableHeaders.title")}</TableHead>
                    <TableHead>{t("tableHeaders.type")}</TableHead>
                    <TableHead>{t("tableHeaders.price")}</TableHead>
                    <TableHead>{t("tableHeaders.benefit")}</TableHead>
                    <TableHead>{t("tableHeaders.seller")}</TableHead>
                    <TableHead>{t("tableHeaders.buyer")}</TableHead>
                    <TableHead>{t("tableHeaders.date")}</TableHead>
                    <TableHead>{t("tableHeaders.status")}</TableHead>
                    <TableHead className="text-right">{t("tableHeaders.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedVentes.map((vente) => (
                    <VenteRow
                      key={vente.id}
                      vente={vente}
                      discordCache={discordCache}
                      onOpenInfo={openInfo}
                      onOpenEdit={openEdit}
                      onDelete={handleDelete}
                      isAdmin={userRoles.isAdmin}
                      t={t}
                    />
                  ))}
                </TableBody>
              </Table>

              {hasLoadedVentes && totalPages > 1 && (
                <div className="mt-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          className={
                            currentPage === 1
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setCurrentPage(page)}
                              isActive={currentPage === page}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      )}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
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
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <ViewVenteDialog
        open={openInfoDialog}
        onOpenChange={setOpenInfoDialog}
        vente={selectedVente}
      />

      <AddVenteDialog
        open={openAddDialog}
        onOpenChange={setOpenAddDialog}
        onAddVente={handleAddVente}
        availableUsers={availableUsers}
        loadingUsers={loadingUsers}
      />

      <EditVenteDialog
        open={openEditDialog}
        onOpenChange={setOpenEditDialog}
        onEditVente={handleEditVente}
        editingVente={editingVente}
      />
    </div>
  );
};

export function ProductsSalesClient({ userRoles }: ProductsSalesClientProps) {
  return (
    <Suspense fallback={
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-neutral-700 rounded w-1/4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-neutral-700 rounded"></div>
            <div className="h-4 bg-neutral-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    }>
      <ProductsSalesContent userRoles={userRoles} />
    </Suspense>
  );
}
