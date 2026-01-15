"use client";

import { Ticket, Order, TicketMessage } from "@/types/shop";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getShopImageUrl, cleanExpiredImageCache } from "@/lib/shop-utils";
import Image from "next/image";
import { useTranslations } from "@/hooks/use-translations";
import { Skeleton } from "@/components/ui/skeleton";
import ReactMarkdown from "react-markdown";

interface TicketsArchivedClientProps {
  selectedOrderId?: string;
  selectedOrder?: Order;
  selectedMessages?: TicketMessage[];
  userId: string;
  isAdmin: boolean;
  isPartner: boolean;
  username?: string;
  userEmail?: string;
  gameName?: string;
  userAvatar?: string;
}

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  paid: 'default',
  in_progress: 'default',
  waiting_client: 'secondary',
  completed: 'outline',
};

export function TicketsArchivedClient({
  selectedOrderId,
  selectedOrder,
  selectedMessages = [],
  userId,
  isAdmin,
  isPartner,
  username,
  userEmail,
  gameName,
  userAvatar,
}: TicketsArchivedClientProps) {
  const router = useRouter();
  const t = useTranslations("tickets");
  
  const statusLabels: Record<string, string> = {
    paid: t("status.paid"),
    in_progress: t("status.in_progress"),
    waiting_client: t("status.waiting_client"),
    completed: t("status.completed"),
  };

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [productImageUrl, setProductImageUrl] = useState<string | null>(null);
  const [userAvatars, setUserAvatars] = useState<Record<string, string>>({});
  const [localGameName, setLocalGameName] = useState<string | undefined>(gameName);
  const fetchingAvatars = useRef<Set<string>>(new Set());

  // Charger les tickets archivés de manière asynchrone
  const loadArchivedTickets = useCallback(async () => {
    setLoading(true);
    setIsInitialLoad(true);
    try {
      const response = await fetch('/api/shop/tickets/archived');
      if (!response.ok) {
        throw new Error('Failed to fetch archived tickets');
      }
      const data = await response.json();
      const archivedTickets: Ticket[] = data.tickets || [];
      
      // Charger les données progressivement
      if (archivedTickets.length > 0) {
        // Afficher les premières données immédiatement
        const firstBatch = archivedTickets.slice(0, 5);
        setTickets(firstBatch);
        setIsInitialLoad(false);
        
        // Charger le reste progressivement
        if (archivedTickets.length > 5) {
          const remainingTickets = archivedTickets.slice(5);
          remainingTickets.forEach((ticket: Ticket, index: number) => {
            setTimeout(() => {
              setTickets(prev => {
                if (prev.find(t => t.order.id === ticket.order.id)) return prev;
                return [...prev, ticket];
              });
            }, (index + 1) * 30);
          });
        }
      } else {
        setTickets([]);
        setIsInitialLoad(false);
      }
    } catch (error) {
      setTickets([]);
      setIsInitialLoad(false);
      console.error('Error loading archived tickets:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Charger les tickets au montage
  useEffect(() => {
    loadArchivedTickets();
  }, [loadArchivedTickets]);

  // Récupérer les avatars des autres utilisateurs de manière progressive
  useEffect(() => {
    if (!selectedMessages || selectedMessages.length === 0) return;

    const uniqueUserIds = new Set<string>();
    selectedMessages.forEach(msg => {
      if (msg.sent_by && msg.sent_by !== userId) {
        uniqueUserIds.add(msg.sent_by);
      }
    });

    if (uniqueUserIds.size === 0) return;

    const missingUserIds = Array.from(uniqueUserIds).filter(uid => {
      return !userAvatars[uid] && !fetchingAvatars.current.has(uid);
    });

    if (missingUserIds.length === 0) return;

    // Charger les avatars progressivement pour éviter les rate limits
    missingUserIds.forEach((uid, index) => {
      setTimeout(() => {
        if (fetchingAvatars.current.has(uid)) return;
        
        fetchingAvatars.current.add(uid);
        
        fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${uid}`)
          .then(response => {
            if (!response.ok) {
              fetchingAvatars.current.delete(uid);
              return null;
            }
            return response.json();
          })
          .then(data => {
            if (!data) {
              fetchingAvatars.current.delete(uid);
              return;
            }

            let avatarUrl: string | null = null;

            if (typeof data.avatar === 'string' && data.avatar) {
              avatarUrl = `https://cdn.discordapp.com/avatars/${uid}/${data.avatar}.png`;
            } else if (data.avatar?.link) {
              avatarUrl = data.avatar.link;
            } else if (data.avatar?.id) {
              avatarUrl = `https://cdn.discordapp.com/avatars/${uid}/${data.avatar.id}.png`;
            } else if (data.avatar_hash) {
              avatarUrl = `https://cdn.discordapp.com/avatars/${uid}/${data.avatar_hash}.png`;
            } else if (data.id) {
              const discriminator = data.discriminator || '0';
              const defaultAvatarIndex = parseInt(discriminator) % 5;
              avatarUrl = `https://cdn.discordapp.com/embed/avatars/${defaultAvatarIndex}.png`;
            }

            if (avatarUrl) {
              setUserAvatars(prev => ({
                ...prev,
                [uid]: avatarUrl!
              }));
            }

            fetchingAvatars.current.delete(uid);
          })
          .catch(error => {
            console.error(`Error fetching avatar for ${uid}:`, error);
            fetchingAvatars.current.delete(uid);
          });
      }, index * 100); // Délai de 100ms entre chaque requête
    });
  }, [selectedMessages, userId, userAvatars]);

  useEffect(() => {
    cleanExpiredImageCache();
  }, []);

  useEffect(() => {
    const loadProductImage = async () => {
      if (selectedOrder?.product && 'image' in selectedOrder.product && selectedOrder.product.image) {
        const url = await getShopImageUrl(selectedOrder.product.image);
        setProductImageUrl(url);
      } else {
        setProductImageUrl(null);
      }
    };
    loadProductImage();
  }, [selectedOrder?.product]);

  const handleSelectTicket = (orderId: string) => {
    router.push(`/dashboard?section=tickets-archived-${orderId}`);
  };

  return (
    <div className="grid grid-cols-12 gap-4 min-h-[calc(100vh-200px)]">
      {/* Liste des tickets - gauche (col-6) */}
      <div className="col-span-6 space-y-4 overflow-y-auto pr-2" style={{ maxHeight: 'calc(100vh - 200px)' }}>
        {loading && isInitialLoad ? (
          // Skeletons pendant le chargement initial
          Array.from({ length: 5 }).map((_, index) => (
            <Card key={`skeleton-${index}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))
        ) : tickets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              Aucun ticket archivé pour le moment.
            </p>
          </div>
        ) : (
          tickets.map((ticket) => {
          const ticketUsername = ticket.order.user_id === userId
            ? username || 'utilisateur'
            : 'utilisateur';
          const ticketNumber = ticket.order.ticket_number || 1;
          
          return (
            <Card
              key={ticket.order.id}
              className={`hover:shadow-lg transition-shadow cursor-pointer ${
                selectedOrderId === ticket.order.id ? 'ring-2 ring-primary' : ''
              }`}
              onClick={() => handleSelectTicket(ticket.order.id)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">
                        ticket-{ticketUsername}-{ticketNumber}
                      </CardTitle>
                    </div>
                    <CardDescription>
                      {ticket.order.product?.name || t("product")}
                    </CardDescription>
                  </div>
                  <Badge variant={statusVariants[ticket.order.status] || 'default'}>
                    {statusLabels[ticket.order.status] || ticket.order.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  <p className="text-xs">
                    {new Date(ticket.order.created_at).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })
        )}
      </div>

      {/* Preview - droite (col-6) */}
      <div className="col-span-6 space-y-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
        {selectedOrder ? (
          <>
            {/* Preview du chat */}
            <Card className="flex flex-col overflow-hidden">
              <CardHeader className="px-4 pb-2 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">
                      {selectedOrder.ticket_number 
                        ? `Ticket-${username || 'utilisateur'}-${selectedOrder.ticket_number}`
                        : 'Ticket'}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {selectedOrder.product?.name || t("product")}
                    </CardDescription>
                  </div>
                  <Badge variant={statusVariants[selectedOrder.status] || 'default'} className="text-xs">
                    {statusLabels[selectedOrder.status] || selectedOrder.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="px-4 py-4 space-y-3 max-h-[400px] overflow-y-auto">
                {selectedMessages.length > 0 ? (
                  selectedMessages.slice(-10).map((message, index) => {
                    const isOwnMessage = message.sent_by === userId;
                    const avatarUrl = message.sent_by ? userAvatars[message.sent_by] : null;
                    
                    const nextMessage = index < selectedMessages.length - 1 
                      ? selectedMessages[index + 1] 
                      : null;
                    const isNextMessageFromSamePerson = nextMessage && nextMessage.sent_by === message.sent_by;
                    const timeDiff = nextMessage 
                      ? new Date(nextMessage.created_at).getTime() - new Date(message.created_at).getTime()
                      : null;
                    const shouldShowTime = !nextMessage || 
                      !isNextMessageFromSamePerson || 
                      (timeDiff !== null && timeDiff >= 60000);

                    return (
                      <div
                        key={message.id}
                        className={`flex items-end gap-2 ${isOwnMessage ? 'flex-row-reverse ml-auto' : ''} ${
                          shouldShowTime ? 'mb-3' : 'mb-1'
                        }`}
                        style={{ maxWidth: '90%', marginLeft: isOwnMessage ? 'auto' : '0' }}
                      >
                        {message.sent_by && shouldShowTime && (
                          <div className="flex-shrink-0">
                            {avatarUrl ? (
                              <Image
                                src={avatarUrl}
                                alt="Avatar"
                                width={24}
                                height={24}
                                className="rounded-full"
                                unoptimized
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                                <span className="text-[10px] text-muted-foreground">?</span>
                              </div>
                            )}
                          </div>
                        )}
                        {message.sent_by && !shouldShowTime && (
                          <div className="w-6 flex-shrink-0" />
                        )}

                        <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`rounded-lg px-2 py-1.5 text-xs ${
                              message.type === 'system'
                                ? 'bg-muted text-muted-foreground'
                                : isOwnMessage
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-secondary text-secondary-foreground'
                            }`}
                          >
                            <div className="text-xs leading-relaxed [&>*]:my-0 [&>p]:my-0.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0">
                              <ReactMarkdown
                                components={{
                                  p: ({ children }) => <p className="my-0.5 first:mt-0 last:mb-0">{children}</p>,
                                  code: ({ className, children, ...props }: any) => {
                                    const isInline = !className?.includes('language-');
                                    return isInline ? (
                                      <code className="bg-black/20 px-1 py-0.5 rounded text-[10px]" {...props}>
                                        {children}
                                      </code>
                                    ) : (
                                      <code className={className} {...props}>{children}</code>
                                    );
                                  },
                                }}
                              >
                                {message.content}
                              </ReactMarkdown>
                            </div>
                          </div>
                          {shouldShowTime && (
                            <p className="text-[10px] mt-0.5 opacity-70 px-1">
                              {new Date(message.created_at).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Aucun message
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Preview des infos */}
            <div className="grid grid-cols-2 gap-4">
              {/* Infos Commande */}
              <Card className="flex flex-col overflow-hidden">
                <CardHeader className="px-4 pb-2">
                  <CardTitle className="text-xs font-semibold">{t("orderInfo")}</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pt-0 pb-4 space-y-2 text-xs">
                  <div className="space-y-1">
                    <p className="text-[10px] font-medium text-muted-foreground">ID</p>
                    <div className="rounded-md border border-input bg-transparent px-2 py-1">
                      <p className="text-[10px] font-mono">{selectedOrder.id.slice(0, 8)}...</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-medium text-muted-foreground">{t("price")}</p>
                    <div className="rounded-md border border-input bg-transparent px-2 py-1">
                      <p className="text-[10px] font-semibold">
                        {selectedOrder.price} {selectedOrder.pre_order_data?.currency || 'EUR'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-medium text-muted-foreground">{t("orderDate")}</p>
                    <div className="rounded-md border border-input bg-transparent px-2 py-1">
                      <p className="text-[10px] whitespace-nowrap">
                        {new Date(selectedOrder.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Infos Produit */}
              <Card className="flex flex-col overflow-hidden">
                <CardHeader className="px-4 pb-2">
                  <CardTitle className="text-xs font-semibold">{t("productInfo")}</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pt-0 pb-4 space-y-2 text-xs">
                  {productImageUrl && selectedOrder?.product && 'image' in selectedOrder.product && (
                    <div className="mb-2">
                      <div className="relative w-full aspect-video rounded-md overflow-hidden bg-muted">
                        <Image
                          src={productImageUrl}
                          alt={selectedOrder.product?.name || t("product")}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 50vw"
                        />
                      </div>
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-[10px] font-medium text-muted-foreground">{t("name")}</p>
                    <div className="rounded-md border border-input bg-transparent px-2 py-1">
                      <p className="text-[10px]">{selectedOrder.product?.name || t("noData")}</p>
                    </div>
                  </div>
                  {(localGameName || (selectedOrder.product && 'game' in selectedOrder.product && selectedOrder.product.game)) && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-muted-foreground">{t("game")}</p>
                      <div className="rounded-md border border-input bg-transparent px-2 py-1">
                        <p className="text-[10px] whitespace-nowrap overflow-hidden text-ellipsis">
                          {localGameName || (selectedOrder.product && 'game' in selectedOrder.product ? selectedOrder.product.game : t("noData"))}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                Sélectionnez un ticket pour voir le preview
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

