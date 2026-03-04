"use client";

import { Ticket, Order, TicketMessage } from "@/types/shop";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ArrowLeft, MessageCircle, SendIcon, Loader2, Pencil, Check, X, Archive, ArchiveRestore, Trash2, Sparkles, Copy, CheckCircle2, MessageCircleCodeIcon, Star } from "lucide-react";
import { getShopImageUrl, cleanExpiredImageCache } from "@/lib/shop-utils";
import Image from "next/image";
import { useTranslations } from "@/hooks/use-translations";
import ReactMarkdown from "react-markdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCsrfToken } from "@/hooks/use-csrf";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

interface TicketsClientProps {
  tickets: Ticket[];
  selectedOrderId?: string;
  order?: Order;
  initialMessages?: TicketMessage[];
  userId: string;
  isAdmin: boolean;
  isPartner: boolean;
  username?: string; // Discord username of connected user
  userEmail?: string; // Connected user email
  gameName?: string; // Game name from game_id
  userAvatar?: string; // Current user Discord avatar
  orderClientUsername?: string; // Discord username du client qui a fait la commande
  orderClientAvatar?: string; // Avatar Discord du client qui a fait la commande
  isArchived?: boolean; // Si on affiche les tickets archivés
}

// statusLabels sera créé dynamiquement avec les traductions

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  paid: 'default',
  in_progress: 'default',
  waiting_client: 'secondary',
  completed: 'outline',
};

export function TicketsClient({
  tickets,
  selectedOrderId,
  order,
  initialMessages = [],
  userId,
  isAdmin,
  isPartner,
  username,
  userEmail,
  gameName,
  userAvatar,
  orderClientUsername,
  orderClientAvatar,
  isArchived = false
}: TicketsClientProps) {
  const router = useRouter();
  const t = useTranslations("tickets");
  const { token: csrfToken } = useCsrfToken();
  
  const statusLabels: Record<string, string> = {
    paid: t("status.paid"),
    in_progress: t("status.in_progress"),
    waiting_client: t("status.waiting_client"),
    completed: t("status.completed"),
  };
  const [messages, setMessages] = useState<TicketMessage[]>(initialMessages);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [lastMessageTimestamp, setLastMessageTimestamp] = useState<number>(0);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // États pour les messages spéciaux (admin uniquement)
  const [isSpecialMessageDialogOpen, setIsSpecialMessageDialogOpen] = useState(false);
  const [specialMessageType, setSpecialMessageType] = useState<'cheat' | 'account' | 'language' | ''>('');
  const [specialMessageData, setSpecialMessageData] = useState({
    // Cheat
    downloadLink: '',
    spooferLink: '',
    explanations: '',
    // Account
    login: '',
    password: '',
    email: '',
  });
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copiedFieldsInMessages, setCopiedFieldsInMessages] = useState<Record<string, string>>({});
  const [productImageUrl, setProductImageUrl] = useState<string | null>(null);
  const [userAvatars, setUserAvatars] = useState<Record<string, string>>({});
  const [localGameName, setLocalGameName] = useState<string | undefined>(gameName);
  
  // États pour le dialog d'avis
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImageFile, setReviewImageFile] = useState<File | null>(null);
  const [reviewImagePreview, setReviewImagePreview] = useState<string | null>(null);
  const [uploadingReviewImage, setUploadingReviewImage] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReview, setHasReview] = useState(false);
  const [checkingReview, setCheckingReview] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fetchingAvatars = useRef<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const markedAsReadRef = useRef<Set<string>>(new Set()); // Pour suivre les tickets déjà marqués comme lus
  
  // États pour l'édition des informations utilisateur (client uniquement)
  const [isEditingUserInfo, setIsEditingUserInfo] = useState(false);
  const [isSavingUserInfo, setIsSavingUserInfo] = useState(false);
  const [editedUserInfo, setEditedUserInfo] = useState({
    payment_method: order?.pre_order_data?.payment?.payment_method || '',
    sender_first_name: order?.pre_order_data?.payment?.sender_first_name || '',
    sender_last_name: order?.pre_order_data?.payment?.sender_last_name || '',
    sender_account: order?.pre_order_data?.payment?.sender_account || '',
  });
  
  // États pour les actions (archive/delete)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteUsername, setDeleteUsername] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  
  // État pour le chargement de la langue
  const [settingLanguageId, setSettingLanguageId] = useState<string | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isConfirmingSale, setIsConfirmingSale] = useState(false);
  const deleteTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const deleteToastIdRef = useRef<string | number | null>(null);

  const successSoundRef = useRef<HTMLAudioElement | null>(null);
  const errorSoundRef = useRef<HTMLAudioElement | null>(null);
  const warningSoundRef = useRef<HTMLAudioElement | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    successSoundRef.current = new Audio("/audio/success_sound.mp3");
    errorSoundRef.current = new Audio("/audio/fail_warning.mp3");
    warningSoundRef.current = new Audio("/audio/warning_sound.mp3");
    clickSoundRef.current = new Audio("/audio/click_button.mp3");
    const audios = [
      successSoundRef.current,
      errorSoundRef.current,
      warningSoundRef.current,
      clickSoundRef.current,
    ];
    audios.forEach((a) => { if (a) a.volume = 0.7; });
    return () => audios.forEach((a) => { if (a) a.pause(); });
  }, []);

  const playSound = useCallback((type: "success" | "error" | "warning" | "click") => {
    const audio =
      type === "success" ? successSoundRef.current
      : type === "error" ? errorSoundRef.current
      : type === "warning" ? warningSoundRef.current
      : clickSoundRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }, []);
  
  // Vérifier si l'utilisateur actuel est le client (propriétaire du ticket)
  const isClient = order?.user_id === userId;
  
  // Vérifier si l'utilisateur peut effectuer des actions (admin ou partenaire)
  const canPerformActions = isAdmin || isPartner;

  // Initialiser les messages au premier chargement avec initialMessages
  // Fonction utilitaire pour scroller en bas
  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      // Utiliser requestAnimationFrame pour s'assurer que le DOM est mis à jour
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
          }
        }, 50);
      });
    }
  };

  useEffect(() => {
    if (initialMessages && initialMessages.length > 0 && selectedOrderId) {
      // Vérifier que les messages correspondent bien au ticket sélectionné
      const messagesForThisOrder = initialMessages.filter(m => m.order_id === selectedOrderId);
      if (messagesForThisOrder.length > 0) {
        setMessages(messagesForThisOrder);
        // Scroller en bas au chargement initial
        scrollToBottom();
      }
    }
  }, []); // Seulement au montage du composant

  // Recharger les messages quand on change de ticket
  const previousOrderIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    // Ne recharger que si on change vraiment de ticket
    if (selectedOrderId && selectedOrderId !== previousOrderIdRef.current) {
      previousOrderIdRef.current = selectedOrderId;
      
      // Réinitialiser les messages
      setMessages([]);
      setNewMessage('');
      
      // Charger les messages pour ce ticket spécifique
      const loadMessages = async () => {
        try {
          const response = await fetch(`/api/shop/tickets/${selectedOrderId}/messages`);
          if (response.ok) {
            const data = await response.json();
            // S'assurer que les messages sont bien pour ce ticket
            const filteredMessages = (data.messages || []).filter((m: TicketMessage) => m.order_id === selectedOrderId);
            setMessages(filteredMessages);
            // Initialiser le timestamp du dernier message
            if (filteredMessages.length > 0) {
              const latestMessage = filteredMessages[filteredMessages.length - 1];
              setLastMessageTimestamp(new Date(latestMessage.created_at).getTime());
            }
            // Scroller en bas après chargement
            scrollToBottom();
          } else {
            // Si erreur, utiliser initialMessages si disponible et correspond au ticket
            if (initialMessages && initialMessages.length > 0) {
              const filteredMessages = initialMessages.filter(m => m.order_id === selectedOrderId);
              if (filteredMessages.length > 0) {
                setMessages(filteredMessages);
                scrollToBottom();
              }
            }
          }
        } catch (error) {
          console.error('Erreur lors du chargement des messages:', error);
          // En cas d'erreur, utiliser initialMessages si disponible et correspond au ticket
          if (initialMessages && initialMessages.length > 0) {
            const filteredMessages = initialMessages.filter(m => m.order_id === selectedOrderId);
            if (filteredMessages.length > 0) {
              setMessages(filteredMessages);
              scrollToBottom();
            }
          }
        }
      };
      
      loadMessages();
    } else if (!selectedOrderId) {
      // Si aucun ticket sélectionné, réinitialiser les messages
      previousOrderIdRef.current = undefined;
      setMessages([]);
      setNewMessage('');
      // Arrêter le polling
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }
  }, [selectedOrderId, initialMessages]);

  // Vérifier si l'utilisateur a déjà envoyé un avis pour ce produit
  useEffect(() => {
    if (!order || !userId || isAdmin) {
      setHasReview(false);
      return;
    }

    const checkReview = async () => {
      setCheckingReview(true);
      try {
        const response = await fetch(
          `/api/shop/reviews/check?product_type=${encodeURIComponent(order.product_type)}&product_id=${encodeURIComponent(order.product_id)}&user_id=${encodeURIComponent(userId)}`
        );
        if (response.ok) {
          const data = await response.json();
          setHasReview(data.hasReview || false);
        }
      } catch (error) {
        console.error('Erreur lors de la vérification de l\'avis:', error);
      } finally {
        setCheckingReview(false);
      }
    };

    checkReview();
  }, [order?.id, order?.product_type, order?.product_id, userId, isAdmin]);

  // Système de polling pour récupérer les nouveaux messages automatiquement
  useEffect(() => {
    // Ne poller que si un ticket est sélectionné et qu'on n'est pas en train d'envoyer un message
    if (!selectedOrderId || isSending) {
      // Arrêter le polling si on n'a pas de ticket sélectionné ou qu'on envoie un message
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      return;
    }

    // Fonction pour charger les nouveaux messages
    const pollMessages = async () => {
      try {
        const response = await fetch(`/api/shop/tickets/${selectedOrderId}/messages`);
        if (response.ok) {
          const data = await response.json();
          const filteredMessages = (data.messages || []).filter((m: TicketMessage) => m.order_id === selectedOrderId);
          
          // Vérifier s'il y a de nouveaux messages
          if (filteredMessages.length > messages.length) {
            // Vérifier si on est en bas de la page pour auto-scroll
            const container = messagesContainerRef.current;
            const isAtBottom = container 
              ? Math.abs(container.scrollHeight - container.scrollTop - container.clientHeight) < 100
              : false;
            
            setMessages(filteredMessages);
            
            // Mettre à jour le timestamp du dernier message
            if (filteredMessages.length > 0) {
              const latestMessage = filteredMessages[filteredMessages.length - 1];
              const messageTime = new Date(latestMessage.created_at).getTime();
              if (messageTime > lastMessageTimestamp) {
                setLastMessageTimestamp(messageTime);
                // Auto-scroll seulement si on était déjà en bas
                if (isAtBottom) {
                  setTimeout(() => scrollToBottom(), 100);
                }
              }
            }
          } else if (filteredMessages.length === messages.length) {
            // Même nombre de messages, mais vérifier si un message a été modifié
            const hasChanges = filteredMessages.some((newMsg: TicketMessage, index: number) => {
              const oldMsg = messages[index];
              return !oldMsg || 
                     oldMsg.id !== newMsg.id || 
                     oldMsg.content !== newMsg.content ||
                     oldMsg.created_at !== newMsg.created_at;
            });
            
            if (hasChanges) {
              setMessages(filteredMessages);
            }
          }
        }
      } catch (error) {
        console.error('Erreur lors du polling des messages:', error);
      }
    };

    // Démarrer le polling toutes les 3 secondes
    pollingIntervalRef.current = setInterval(pollMessages, 3000);

    // Nettoyer l'interval au démontage ou changement de dépendances
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [selectedOrderId, messages.length, isSending, lastMessageTimestamp]);

  // Récupérer le nom du jeu si nécessaire
  useEffect(() => {
    if (!localGameName && order) {
      // Essayer depuis le produit si c'est un cheat
      if (order.product && 'game' in order.product && order.product.game) {
        setLocalGameName(order.product.game);
      }
    }
  }, [order, localGameName]);

  // Synchroniser editedUserInfo avec order quand order change
  useEffect(() => {
    if (order && !isEditingUserInfo) {
      setEditedUserInfo({
        payment_method: order.pre_order_data?.payment?.payment_method || '',
        sender_first_name: order.pre_order_data?.payment?.sender_first_name || '',
        sender_last_name: order.pre_order_data?.payment?.sender_last_name || '',
        sender_account: order.pre_order_data?.payment?.sender_account || '',
      });
    }
  }, [order, isEditingUserInfo]);

  useEffect(() => {
    // Scroller en bas après ajout de messages
    if (messagesContainerRef.current && messages.length > 0) {
      const container = messagesContainerRef.current;
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
      
      // Scroller toujours en bas si on vient de charger ou si on est déjà proche du bas
      // ou si c'est le premier message
      if (isNearBottom || messages.length === 1) {
        scrollToBottom();
      }
    }
  }, [messages]);

  // Fermer la notification "Chargement du ticket" quand le ticket s'affiche
  useEffect(() => {
    if (selectedOrderId && order) {
      toast.dismiss("ticket-loading");
    }
  }, [selectedOrderId, order]);

  // Marquer le ticket comme lu quand on ouvre le chat (une seule fois par ticket)
  useEffect(() => {
    if (!selectedOrderId || !order || !csrfToken) return;
    if (markedAsReadRef.current.has(selectedOrderId)) return;

    markedAsReadRef.current.add(selectedOrderId);

    fetch(`/api/shop/tickets/${selectedOrderId}/read`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
    })
      .then(() => {
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('tickets-updated'));
      })
      .catch((error) => {
        console.error('Erreur lors du marquage du ticket comme lu:', error);
        markedAsReadRef.current.delete(selectedOrderId);
      });
  }, [selectedOrderId, order, csrfToken]);

  // Re-marquer comme lu quand de nouveaux messages arrivent pendant qu'on regarde le ticket (ex: polling)
  const markCurrentTicketReadRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (!selectedOrderId || !csrfToken || messages.length === 0) return;
    if (markCurrentTicketReadRef.current) clearTimeout(markCurrentTicketReadRef.current);
    markCurrentTicketReadRef.current = setTimeout(() => {
      markCurrentTicketReadRef.current = null;
      fetch(`/api/shop/tickets/${selectedOrderId}/read`, {
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken },
      })
        .then(() => {
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('tickets-updated'));
        })
        .catch(() => {});
    }, 800);
    return () => {
      if (markCurrentTicketReadRef.current) clearTimeout(markCurrentTicketReadRef.current);
    };
  }, [selectedOrderId, csrfToken, messages.length]);

  // Initialiser l'avatar de l'utilisateur actuel depuis la session
  useEffect(() => {
    if (userAvatar && userId) {
      setUserAvatars(prev => ({ ...prev, [userId]: userAvatar }));
    }
  }, [userAvatar, userId]);

  // Initialiser l'avatar du client de la commande (order.user_id)
  useEffect(() => {
    if (order?.user_id && orderClientAvatar) {
      setUserAvatars(prev => ({ ...prev, [order.user_id]: orderClientAvatar! }));
    }
  }, [order?.user_id, orderClientAvatar]);

  // Récupérer les avatars des autres utilisateurs
  useEffect(() => {
    const fetchAvatars = async () => {
      const uniqueUserIds = new Set<string>();
      messages.forEach(msg => {
        if (msg.sent_by && msg.sent_by !== userId) {
          uniqueUserIds.add(msg.sent_by);
        }
      });

      if (uniqueUserIds.size === 0) return;

      // Vérifier quels avatars manquent en utilisant une fonction de callback
      setUserAvatars(prev => {
        const missingUserIds = Array.from(uniqueUserIds).filter(uid => {
          return !prev[uid] && !fetchingAvatars.current.has(uid);
        });

        if (missingUserIds.length === 0) return prev;

        // Marquer comme en cours de récupération
        missingUserIds.forEach(uid => fetchingAvatars.current.add(uid));

        // Récupérer les avatars de manière asynchrone
        (async () => {
          const avatarPromises = missingUserIds.map(async (uid) => {
            try {
              const response = await fetch(`https://discord-lookup-api-beta-ten.vercel.app/v1/user/${uid}`);

              if (!response.ok) {
                fetchingAvatars.current.delete(uid);
                return null;
              }

              const data = await response.json();

              // L'avatar peut être dans différents formats
              let avatarUrl: string | null = null;

              // Format 1: avatar est une string (ID)
              if (typeof data.avatar === 'string' && data.avatar) {
                avatarUrl = `https://cdn.discordapp.com/avatars/${uid}/${data.avatar}.png`;
              }
              // Format 2: avatar est un objet avec link
              else if (data.avatar?.link) {
                avatarUrl = data.avatar.link;
              }
              // Format 3: avatar est un objet avec id
              else if (data.avatar?.id) {
                avatarUrl = `https://cdn.discordapp.com/avatars/${uid}/${data.avatar.id}.png`;
              }
              // Format 4: avatar_hash dans la réponse
              else if (data.avatar_hash) {
                avatarUrl = `https://cdn.discordapp.com/avatars/${uid}/${data.avatar_hash}.png`;
              }
              // Format 5: essayer avec l'ID utilisateur comme fallback (avatar par défaut Discord)
              else if (data.id) {
                // Discord utilise un hash d'avatar, mais si on n'a pas de hash, on peut utiliser l'avatar par défaut
                // Cependant, sans hash, on ne peut pas construire l'URL
                // Utiliser l'avatar par défaut Discord basé sur le discriminator
                const discriminator = data.discriminator || '0';
                const defaultAvatarIndex = parseInt(discriminator) % 5;
                avatarUrl = `https://cdn.discordapp.com/embed/avatars/${defaultAvatarIndex}.png`;
              }

              if (avatarUrl) {
                fetchingAvatars.current.delete(uid);
                return { userId: uid, avatarUrl };
              }

              fetchingAvatars.current.delete(uid);
            } catch (error) {
              console.error(`[Avatar] Error fetching avatar for ${uid}:`, error);
              fetchingAvatars.current.delete(uid);
            }
            return null;
          });

          const results = await Promise.all(avatarPromises);
          const newAvatars: Record<string, string> = {};
          results.forEach(result => {
            if (result) {
              newAvatars[result.userId] = result.avatarUrl;
            }
          });

          if (Object.keys(newAvatars).length > 0) {
            setUserAvatars(prevAvatars => {
              const updated = { ...prevAvatars, ...newAvatars };
              return updated;
            });
          }
        })();

        return prev;
      });
    };

    fetchAvatars();
  }, [messages, userId]);

  // Nettoyer le cache expiré au chargement
  useEffect(() => {
    cleanExpiredImageCache();
  }, []);

  // Charger l'URL de l'image du produit
  useEffect(() => {
    const loadProductImage = async () => {
      if (order?.product && 'image' in order.product && order.product.image) {
        const url = await getShopImageUrl(order.product.image);
        setProductImageUrl(url);
      } else {
        setProductImageUrl(null);
      }
    };
    loadProductImage();
  }, [order?.product]);

  const handleOpenTicket = (orderId: string, isArchivedTicket: boolean = false) => {
    playSound("click");
    if (isArchivedTicket) {
      router.push(`/dashboard?section=tickets-archived-${orderId}`);
    } else {
      router.push(`/dashboard?section=tickets&orderId=${orderId}`);
    }
  };

  const handleBackToList = () => {
    playSound("click");
    if (isArchived) {
      router.push('/dashboard?section=tickets-archived');
    } else {
      router.push('/dashboard?section=tickets');
    }
  };

  // Sauvegarder les informations utilisateur modifiées
  const handleSaveUserInfo = async () => {
    if (!order || !isClient) return;
    playSound("click");
    setIsSavingUserInfo(true);
    try {
      if (!csrfToken) {
        toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
        playSound("error");
        setIsSavingUserInfo(false);
        return;
      }

      const response = await fetch(`/api/shop/tickets/${order.id}/user-info`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify(editedUserInfo),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t("errorUpdating"));
      }

      toast.success(t("userInfoUpdated"));
      playSound("success");
      setIsEditingUserInfo(false);
      // Mettre à jour les données localement
      if (order.pre_order_data) {
        order.pre_order_data.payment = {
          ...order.pre_order_data.payment,
          ...editedUserInfo,
        };
      }
    } catch (error: any) {
      toast.error(error.message || t("errorUpdating"));
      playSound("error");
    } finally {
      setIsSavingUserInfo(false);
    }
  };

  const handleCancelEditUserInfo = () => {
    playSound("click");
    setEditedUserInfo({
      payment_method: order?.pre_order_data?.payment?.payment_method || '',
      sender_first_name: order?.pre_order_data?.payment?.sender_first_name || '',
      sender_last_name: order?.pre_order_data?.payment?.sender_last_name || '',
      sender_account: order?.pre_order_data?.payment?.sender_account || '',
    });
    setIsEditingUserInfo(false);
  };

  // Gestion de l'archivage
  const handleArchive = async () => {
    if (!order || !canPerformActions) return;
    playSound("click");
    if (!csrfToken) {
      toast.error('Token CSRF manquant');
      playSound("error");
      return;
    }
    
    setIsArchiving(true);
    try {
      const response = await fetch(`/api/admin/tickets/${order.id}/archive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          archived: !order.archived,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Erreur lors de l\'archivage');
      }

      toast.success(order.archived ? 'Ticket désarchivé' : 'Ticket archivé');
      playSound("success");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de l\'archivage');
      playSound("error");
    } finally {
      setIsArchiving(false);
    }
  };

  // Gestion de l'ouverture de la popup de suppression
  const handleOpenDeleteDialog = () => {
    if (!order || !canPerformActions) return;
    playSound("click");
    setIsDeleteDialogOpen(true);
    setDeleteUsername('');
  };

  // Gestion de la fermeture de la popup de suppression
  const handleCloseDeleteDialog = () => {
    playSound("click");
    setIsDeleteDialogOpen(false);
    setDeleteUsername('');
  };

  // Annuler la suppression en cours
  const handleCancelDelete = () => {
    playSound("click");
    if (deleteTimeoutRef.current) {
      clearTimeout(deleteTimeoutRef.current);
      deleteTimeoutRef.current = null;
    }
    if (deleteToastIdRef.current) {
      toast.dismiss(deleteToastIdRef.current);
      deleteToastIdRef.current = null;
    }
    toast.success('Suppression annulée');
    playSound("success");
  };

  // Nettoyer les timeouts au démontage
  useEffect(() => {
    return () => {
      if (deleteTimeoutRef.current) {
        clearTimeout(deleteTimeoutRef.current);
      }
      if (deleteToastIdRef.current) {
        toast.dismiss(deleteToastIdRef.current);
      }
    };
  }, []);

  // Gestion de la confirmation de vente
  const handleConfirmSale = async () => {
    if (!order || !canPerformActions) return;
    playSound("click");
    if (!csrfToken) {
      toast.error('Token CSRF manquant');
      playSound("error");
      return;
    }
    
    setIsConfirmingSale(true);
    try {
      const response = await fetch(`/api/admin/tickets/${order.id}/confirm-sale`, {
        method: 'POST',
        headers: {
          'x-csrf-token': csrfToken,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Erreur lors de la confirmation de la vente');
      }

      const data = await response.json();
      
      // Afficher un message différent si le membre n'est pas sur le serveur
      if (data.memberNotInGuild) {
        toast.error('Le membre n\'est pas présent sur le serveur, rôle client non attribué, mais la vente est confirmée.');
        playSound("error");
      } else if (data.roleAdded) {
        toast.success('Vente confirmée avec succès');
        playSound("success");
      } else {
        toast.warning('Vente confirmée, mais le rôle client n\'a pas pu être attribué');
        playSound("warning");
      }
      
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la confirmation de la vente');
      playSound("error");
    } finally {
      setIsConfirmingSale(false);
    }
  };

  // Gestion de la suppression
  const handleDelete = () => {
    if (!order || !canPerformActions) return;
    playSound("click");
    // Vérifier que le username correspond (celui du client qui a fait la commande)
    const clientUsername = orderClientUsername ?? username ?? '';
    if (deleteUsername.trim() !== clientUsername.trim()) {
      toast.error('Le nom d\'utilisateur ne correspond pas');
      playSound("error");
      return;
    }

    if (!csrfToken) {
      toast.error('Token CSRF manquant');
      playSound("error");
      return;
    }

    // Fermer le dialog immédiatement
    handleCloseDeleteDialog();

    // Annuler toute suppression précédente en cours
    if (deleteTimeoutRef.current) {
      clearTimeout(deleteTimeoutRef.current);
    }
    if (deleteToastIdRef.current) {
      toast.dismiss(deleteToastIdRef.current);
    }

    // Créer le toast avec timer de 5 secondes
    let remainingSeconds = 5;
    const toastId = toast.loading(
      `Suppression dans ${remainingSeconds} secondes...`,
      {
        action: {
          label: 'Annuler',
          onClick: () => {
            handleCancelDelete();
          },
        },
      }
    );
    deleteToastIdRef.current = toastId;

    // Mettre à jour le timer toutes les secondes
    const intervalId = setInterval(() => {
      remainingSeconds--;
      if (remainingSeconds > 0) {
        toast.loading(
          `Suppression dans ${remainingSeconds} seconde${remainingSeconds > 1 ? 's' : ''}...`,
          {
            id: toastId,
            action: {
              label: 'Annuler',
              onClick: () => {
                handleCancelDelete();
              },
            },
          }
        );
      } else {
        clearInterval(intervalId);
      }
    }, 1000);

    // Programmer la suppression après 5 secondes
    const timeoutId = setTimeout(async () => {
      clearInterval(intervalId);
      setIsDeleting(true);
      try {
        const response = await fetch(`/api/admin/tickets/${order.id}`, {
          method: 'DELETE',
          headers: {
            'x-csrf-token': csrfToken,
          },
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Erreur lors de la suppression');
        }

        toast.dismiss(toastId);
        toast.success('Ticket supprimé avec succès');
        playSound("success");
        deleteTimeoutRef.current = null;
        deleteToastIdRef.current = null;
        router.push('/dashboard?section=tickets');
      } catch (error: any) {
        toast.dismiss(toastId);
        toast.error(error.message || 'Erreur lors de la suppression');
        playSound("error");
        deleteTimeoutRef.current = null;
        deleteToastIdRef.current = null;
      } finally {
        setIsDeleting(false);
      }
    }, 5000);

    deleteTimeoutRef.current = timeoutId;
  };

  const generateSpecialMessageContent = (type: 'cheat' | 'account' | 'language', data: typeof specialMessageData): string => {
    if (type === 'cheat') {
      let content = '';
      if (data.downloadLink) {
        content += `### Lien de téléchargement\n[Cliquez ici pour télécharger](${data.downloadLink})\n\n`;
      }
      if (data.spooferLink) {
        content += `### Lien du spoofer\n[Cliquez ici pour télécharger le spoofer](${data.spooferLink})\n\n`;
      }
      if (data.explanations) {
        content += `### Explications\n\n${data.explanations}\n`;
      }
      return content;
    } else if (type === 'account') {
      let content = '';
      if (data.login) {
        content += `### Login\n\`\`\`\n${data.login}\n\`\`\`\n\n`;
      }
      if (data.password) {
        content += `### Mot de passe\n\`\`\`\n${data.password}\n\`\`\`\n\n`;
      }
      if (data.email) {
        content += `### Email\n\`\`\`\n${data.email}\n\`\`\`\n`;
      }
      return content;
    } else if (type === 'language') {
      // Message spécial avec boutons pour sélectionner la langue
      return `### ${t("languageLabel")}\n\n${t("chooseLanguage")} :\n\n[button:french]${t("language.french")}[/button]\n[button:english]${t("language.english")}[/button]\n[button:other]${t("language.other")}[/button]`;
    }
    return '';
  };

  const handleCopyToClipboard = async (text: string, fieldName: string) => {
    playSound("click");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success('Copié dans le presse-papiers');
      playSound("success");
    } catch (error) {
      toast.error('Erreur lors de la copie');
      playSound("error");
    }
  };

  const handleCopyInMessage = async (text: string, messageId: string, fieldName: string) => {
    playSound("click");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFieldsInMessages({ ...copiedFieldsInMessages, [`${messageId}-${fieldName}`]: fieldName });
      setTimeout(() => {
        setCopiedFieldsInMessages((prev) => {
          const newState = { ...prev };
          delete newState[`${messageId}-${fieldName}`];
          return newState;
        });
      }, 2000);
      toast.success('Copié dans le presse-papiers');
      playSound("success");
    } catch (error) {
      toast.error('Erreur lors de la copie');
      playSound("error");
    }
  };

  // Fonction pour extraire les informations de compte d'un message
  const extractAccountInfo = (content: string) => {
    // Chercher avec ou sans emojis pour compatibilité avec les anciens messages
    const loginMatch = content.match(/### (?:👤 )?Login\n```\n([^\n]+)\n```/);
    const passwordMatch = content.match(/### (?:🔑 )?Mot de passe\n```\n([^\n]+)\n```/);
    const emailMatch = content.match(/### (?:📧 )?Email\n```\n([^\n]+)\n```/);

    if (!loginMatch && !passwordMatch && !emailMatch) {
      return null;
    }

    return {
      login: loginMatch ? loginMatch[1] : null,
      password: passwordMatch ? passwordMatch[1] : null,
      email: emailMatch ? emailMatch[1] : null,
    };
  };

  // Fonction pour extraire les informations de cheat d'un message
  const extractCheatInfo = (content: string) => {
    const downloadLinkMatch = content.match(/### (?:📥 )?Lien de téléchargement\n\[([^\]]+)\]\(([^\)]+)\)/);
    const spooferLinkMatch = content.match(/### (?:🔧 )?Lien du spoofer\n\[([^\]]+)\]\(([^\)]+)\)/);
    const explanationsMatch = content.match(/### (?:📝 )?Explications\n\n([\s\S]*?)(?=\n\n### |$)/);

    if (!downloadLinkMatch && !spooferLinkMatch && !explanationsMatch) {
      return null;
    }

    return {
      downloadLink: downloadLinkMatch ? downloadLinkMatch[2] : null,
      spooferLink: spooferLinkMatch ? spooferLinkMatch[2] : null,
      explanations: explanationsMatch ? explanationsMatch[1].trim() : null,
    };
  };

  // Fonction pour extraire les boutons de langue d'un message
  const extractLanguageButtons = (content: string) => {
    // Chercher la section Langue/Language avec les boutons (flexible pour les deux langues)
    const languageSectionMatch = content.match(/### (?:Langue|Language)[\s\S]*?\[button:[\w]+\][^\[]+\[\/button\]/);
    if (!languageSectionMatch) {
      return null;
    }
    
    const buttons: { id: string; label: string }[] = [];
    const buttonRegex = /\[button:(\w+)\]([^\[]+)\[\/button\]/g;
    let match;
    while ((match = buttonRegex.exec(content)) !== null) {
      const buttonId = match[1];
      // Utiliser les traductions pour les labels au lieu du texte stocké
      let label = match[2];
      if (buttonId === 'french') {
        label = t("language.french");
      } else if (buttonId === 'english') {
        label = t("language.english");
      } else if (buttonId === 'other') {
        label = t("language.other");
      }
      buttons.push({ id: buttonId, label });
    }
    
    return buttons.length > 0 ? buttons : null;
  };

  // Fonction pour gérer le clic sur un bouton de langue
  const handleLanguageButtonClick = async (language: string, messageId: string) => {
    if (!order || !isClient || settingLanguageId !== null) return;
    playSound("click");
    setSettingLanguageId(language);
    
    try {
      if (!csrfToken) {
        toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
        playSound("error");
        setSettingLanguageId(null);
        return;
      }

      const response = await fetch(`/api/shop/tickets/${order.id}/language`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ language }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la mise à jour de la langue');
      }

      // Obtenir le nom de la langue pour le toast (inversé)
      // Si on sélectionne french, afficher le message en anglais, et vice versa
      let toastMessage: string;
      if (language === 'french') {
        toastMessage = "Language set to English";
      } else if (language === 'english') {
        toastMessage = "Langue définie sur Français";
      } else {
        const languageName = t("language.other");
        toastMessage = t("languageSet").replace("{{language}}", languageName);
      }
      
      toast.success(toastMessage);
      playSound("success");
      
      // Recharger les messages pour afficher le message système automatique
      if (selectedOrderId) {
        const messagesResponse = await fetch(`/api/shop/tickets/${selectedOrderId}/messages`);
        if (messagesResponse.ok) {
          const messagesData = await messagesResponse.json();
          const filteredMessages = (messagesData.messages || []).filter((m: TicketMessage) => m.order_id === selectedOrderId);
          setMessages(filteredMessages);
          scrollToBottom();
        }
      }
      
      // Réinitialiser l'état de chargement avant le refresh
      setSettingLanguageId(null);
      
      // Recharger la page pour mettre à jour l'ordre avec la nouvelle langue
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la mise à jour de la langue');
      playSound("error");
      setSettingLanguageId(null);
    }
  };

  // Fonction pour valider une URL
  const isValidUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url);
      // Autoriser seulement http et https
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return false;
      }
      // Bloquer les URLs avec des caractères dangereux
      if (url.includes('<') || url.includes('>') || url.includes('"') || url.includes("'")) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };

  // Fonction pour traiter les messages système spéciaux
  const processSystemMessage = (content: string): string => {
    // Traiter le message de changement de langue
    const languageSetMatch = content.match(/\[LANGUAGE_SET:(\w+)\]/); 
    if (languageSetMatch) {
      const languageKey = languageSetMatch[1];
      
      // Inverser la langue : si on sélectionne french, afficher en anglais, et vice versa
      let oppositeLanguageName: string;
      let oppositeLanguageSetMessage: string;
      
      if (languageKey === 'french') {
        // Si on sélectionne français, afficher le message en anglais
        oppositeLanguageName = "English";
        oppositeLanguageSetMessage = "Language set to English";
      } else if (languageKey === 'english') {
        // Si on sélectionne anglais, afficher le message en français
        oppositeLanguageName = "Français";
        oppositeLanguageSetMessage = "Langue définie sur Français";
      } else {
        // Pour "other", utiliser la langue actuelle
        oppositeLanguageName = languageKey === 'french' ? t("language.french") : 
                              languageKey === 'english' ? t("language.english") : 
                              t("language.other");
        oppositeLanguageSetMessage = t("languageSet").replace("{{language}}", oppositeLanguageName);
      }
      
      return oppositeLanguageSetMessage.replace("{{language}}", oppositeLanguageName);
    }
    
    // Traiter le message d'archivage/désarchivage
    const ticketArchivedMatch = content.match(/\[TICKET_ARCHIVED:(true|false)\]/);
    if (ticketArchivedMatch) {
      const isArchived = ticketArchivedMatch[1] === 'true';
      return isArchived ? t("ticketArchivedSystem") : t("ticketUnarchivedSystem");
    }
    
    return content;
  };

  // Fonction pour traiter le contenu markdown et convertir [img](url) en images
  const processMarkdownContent = (content: string): string => {
    // Remplacer [img](url) par ![img](url) pour que ReactMarkdown le traite comme une image
    // Valider les URLs avant de les accepter
    return content.replace(/\[img\]\((.*?)\)/gi, (match, url) => {
      // Nettoyer l'URL (retirer les espaces, etc.)
      const cleanUrl = url.trim();
      // Valider l'URL
      if (isValidUrl(cleanUrl)) {
        return `![img](${cleanUrl})`;
      }
      // Si l'URL n'est pas valide, retourner le texte original (ne pas convertir)
      return match;
    });
  };

  // Fonction helper pour vérifier si un enfant est une image
  const hasImageChild = (children: any): boolean => {
    if (!children) return false;
    if (Array.isArray(children)) {
      return children.some(child => {
        if (typeof child === 'object' && child !== null) {
          // Vérifier si c'est directement une image
          if (child.type === 'img' || child.type?.displayName === 'Image' || (child.type?.name === 'Image')) {
            return true;
          }
          // Vérifier si c'est un span avec une image à l'intérieur
          if (child.type === 'span' && child.props?.children) {
            return hasImageChild(child.props.children);
          }
          // Vérifier les props
          if (child.props?.src || child.props?.alt) {
            return true;
          }
          return hasImageChild(child.props?.children);
        }
        return false;
      });
    }
    if (typeof children === 'object' && children !== null) {
      if (children.type === 'img' || children.type?.displayName === 'Image' || (children.type?.name === 'Image')) {
        return true;
      }
      if (children.type === 'span' && children.props?.children) {
        return hasImageChild(children.props.children);
      }
      if (children.props?.src || children.props?.alt) {
        return true;
      }
      return hasImageChild(children.props?.children);
    }
    return false;
  };

  // Fonction helper pour gérer les images dans le markdown
  const renderImage = ({ src, alt, ...props }: any) => {
    // Valider l'URL avant d'afficher l'image
    if (!src || !isValidUrl(src)) {
      return (
        <span className="block my-2 text-xs text-muted-foreground italic">
          URL d&apos;image invalide
        </span>
      );
    }

    // Si l'alt est "img", c'est notre image personnalisée
    if (alt?.toLowerCase() === 'img' && src) {
      return (
        <span className="block my-2">
          <Image
            src={src}
            alt="Image"
            width={400}
            height={300}
            className="rounded-md max-w-full h-auto px-0.5"
            unoptimized
            onError={(e) => {
              // En cas d'erreur de chargement, afficher un message
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const errorDiv = document.createElement('span');
              errorDiv.className = 'block text-xs text-muted-foreground';
              errorDiv.textContent = 'Image non disponible';
              target.parentElement?.appendChild(errorDiv);
            }}
          />
        </span>
      );
    }
    // Sinon, afficher l'image normalement (mais toujours valider l'URL)
    return <img src={src} alt={alt || "Image"} className="rounded-md max-w-full h-auto" {...props} />;
  };

  // Fonction helper pour gérer les liens dans le markdown
  const renderLink = ({ href, children }: { href?: string | null; children: any }) => {
    return (
      <a href={href || '#'} target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80">
        {children}
      </a>
    );
  };

  // Fonction pour nettoyer le contenu markdown en retirant les blocs de code de compte
  const cleanAccountContent = (content: string) => {
    return content
      .replace(/### (?:👤 )?Login\n```\n[^\n]+\n```\n\n/g, '')
      .replace(/### (?:🔑 )?Mot de passe\n```\n[^\n]+\n```\n\n/g, '')
      .replace(/### (?:📧 )?Email\n```\n[^\n]+\n```/g, '');
  };

  // Fonction pour nettoyer le contenu markdown en retirant les sections de cheat
  const cleanCheatContent = (content: string) => {
    return content
      .replace(/### (?:📥 )?Lien de téléchargement\n\[[^\]]+\]\([^\)]+\)\n\n/g, '')
      .replace(/### (?:🔧 )?Lien du spoofer\n\[[^\]]+\]\([^\)]+\)\n\n/g, '')
      .replace(/### (?:📝 )?Explications\n\n[\s\S]*?(?=\n\n### |$)/g, '');
  };

  const handleSendSpecialMessage = async () => {
    if (!specialMessageType || !order) return;
    playSound("click");

    // Empêcher l'envoi si le ticket est archivé
    if (order.archived) {
      toast.error(t("ticketArchivedCannotSend"));
      playSound("error");
      return;
    }

    const content = generateSpecialMessageContent(specialMessageType as 'cheat' | 'account' | 'language', specialMessageData);
    
    // Pour le type 'language', le contenu est toujours généré, pas besoin de vérifier
    if (specialMessageType !== 'language' && !content.trim()) {
      toast.error('Veuillez remplir au moins un champ');
      playSound("error");
      return;
    }

    setIsSending(true);

    try {
      if (!csrfToken) {
        toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
        playSound("error");
        setIsSending(false);
        return;
      }

      const response = await fetch(`/api/shop/tickets/${order.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          content: content,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t("errorSending"));
      }

      if (data.message && data.message.order_id === order.id) {
        setMessages([...messages, data.message]);
        // Mettre à jour le timestamp
        const messageTime = new Date(data.message.created_at).getTime();
        setLastMessageTimestamp(messageTime);
        scrollToBottom();
      } else {
        const response = await fetch(`/api/shop/tickets/${order.id}/messages`);
        if (response.ok) {
          const reloadData = await response.json();
          const filteredMessages = (reloadData.messages || []).filter((m: TicketMessage) => m.order_id === order.id);
          setMessages(filteredMessages);
          scrollToBottom();
        }
      }

      // Réinitialiser le formulaire
      setIsSpecialMessageDialogOpen(false);
      setSpecialMessageType('');
      setSpecialMessageData({
        downloadLink: '',
        spooferLink: '',
        explanations: '',
        login: '',
        password: '',
        email: '',
      });
      
      toast.success('Message spécial envoyé');
      playSound("success");
    } catch (error: any) {
      toast.error(error.message || t("errorSending"));
      playSound("error");
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmitReview = async () => {
    playSound("click");
    if (!order || !csrfToken) {
      toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
      playSound("error");
      return;
    }

    if (reviewRating === 0) {
      toast.error(t("review.ratingRequired"));
      playSound("error");
      return;
    }

    try {
      setSubmittingReview(true);
      setUploadingReviewImage(true);
      
      // Upload de l'image si un fichier est sélectionné
      let imagePath: string | null = null;
      if (reviewImageFile) {
        const formData = new FormData();
        formData.append('file', reviewImageFile);
        
        const uploadResponse = await fetch('/api/shop/reviews/image', {
          method: 'POST',
          body: formData
        });
        
        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({ error: 'Failed to upload image' }));
          throw new Error(errorData.error || t("review.errorUploadingImage"));
        }
        
        const uploadData = await uploadResponse.json();
        imagePath = uploadData.imagePath;
      }
      
      setUploadingReviewImage(false);

      const response = await fetch('/api/shop/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          product_type: order.product_type,
          product_id: order.product_id,
          rating: reviewRating,
          comment: reviewComment.trim() || null,
          image: imagePath,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || t("review.errorAdding");
        throw new Error(errorMessage);
      }

      setIsReviewDialogOpen(false);
      setReviewRating(0);
      setReviewComment('');
      setReviewImageFile(null);
      setReviewImagePreview(null);
      setHasReview(true); // Marquer qu'un avis a été envoyé
      toast.success(t("review.reviewAdded"));
      playSound("success");
    } catch (error: any) {
      setUploadingReviewImage(false);
      toast.error(error instanceof Error ? error.message : t("review.errorAdding"));
      playSound("error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !order) return;

    // Empêcher l'envoi si le ticket est archivé
    if (order.archived) {
      toast.error(t("ticketArchivedCannotSend"));
      return;
    }

    // Valider la longueur du message côté client
    const trimmedMessage = newMessage.trim();
    if (trimmedMessage.length > 10000) {
      toast.error('Le message est trop long (maximum 10000 caractères)');
      return;
    }

    setIsSending(true);
    const messageContent = trimmedMessage;

    try {
      if (!csrfToken) {
        toast.error('Token CSRF manquant. Veuillez rafraîchir la page.');
        setIsSending(false);
        return;
      }

      const response = await fetch(`/api/shop/tickets/${order.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          content: messageContent,
          // Le type sera déterminé côté serveur selon les rôles
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Si la commande a été annulée à cause des mots de politesse manquants
        if (data.cancelled) {
          toast.error(data.error || "Commande annulée : Les mots de politesse sont requis");
          router.refresh();
          return;
        }
        throw new Error(data.error || t("errorSending"));
      }

      // Vérifier que le message est bien pour ce ticket avant de l'ajouter
      if (data.message && data.message.order_id === order.id) {
        setMessages([...messages, data.message]);
        // Mettre à jour le timestamp
        const messageTime = new Date(data.message.created_at).getTime();
        setLastMessageTimestamp(messageTime);
        // Scroller en bas après l'envoi du message
        scrollToBottom();
      } else {
        // Si le message n'est pas pour ce ticket, recharger tous les messages
        const response = await fetch(`/api/shop/tickets/${order.id}/messages`);
        if (response.ok) {
          const reloadData = await response.json();
          const filteredMessages = (reloadData.messages || []).filter((m: TicketMessage) => m.order_id === order.id);
          setMessages(filteredMessages);
          scrollToBottom();
        }
      }
      // Vider l'input seulement après succès
      setNewMessage('');
      // Focus automatique sur l'input après envoi
      requestAnimationFrame(() => {
        setTimeout(() => {
          inputRef.current?.focus();
        }, 50);
      });
    } catch (error: any) {
      toast.error(error.message || t("errorSending"));
      // Le message reste dans l'input en cas d'erreur
    } finally {
      setIsSending(false);
    }
  };

  // Si un ticket est sélectionné, afficher le layout avec liste à gauche, chat au centre, infos à droite
  if (selectedOrderId && order) {
    return (
      <div className="grid grid-cols-12 gap-4 py-0 min-h-[calc(100vh-150px)] w-full">

        {/* Chat - centre */}
        <div className="col-span-6 h-full min-w-0 gap-0">
          <Card className="h-full flex flex-col overflow-hidden gap-0 pb-0" style={{ height: 'calc(100vh - 120px)' }}>

            {/* HEADER : Reste fixe (flex-shrink-0) */}
            <CardHeader className="flex-shrink-0 px-4 pb-0 border-b" style={{ paddingBottom: '16px' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {/* Boutons d'actions (admin/partner uniquement) */}
                  {canPerformActions && (
                    <>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={handleConfirmSale}
                          disabled={isConfirmingSale || order?.status === 'completed'}
                          title={order?.status === 'completed' ? t("saleConfirmed") : t("confirmSale")}
                        >
                          {isConfirmingSale ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                        </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{t("confirmSale")}</p>
                        </TooltipContent>
                      </Tooltip>
                      
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={handleArchive}
                            disabled={isArchiving}
                            title={order?.archived ? t("unarchive") : t("archive")}
                          >
                            {isArchiving ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : order?.archived ? (
                              <ArchiveRestore className="h-4 w-4" />
                            ) : (
                              <Archive className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{order?.archived ? t("unarchive") : t("archive")}</p>
                        </TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={handleOpenDeleteDialog}
                            disabled={isDeleting}
                            title={t("delete")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{t("delete")}</p>
                        </TooltipContent>
                      </Tooltip>
                      </>
                  )}
                  <div>
                    <CardTitle className="text-base">
                      Ticket {orderClientUsername ?? username ?? 'utilisateur'}{order.ticket_number ? `-${order.ticket_number}` : ''}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {order.product?.name || t("product")}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={statusVariants[order.status] || 'default'} className="text-xs">
                  {statusLabels[order.status] || order.status}
                </Badge>
              </div>
            </CardHeader>

            {/* CONTENT : Structure flex-col avec messages hauteur fixe et form fixe en bas */}
            <CardContent className="flex flex-col p-0 overflow-hidden">
              
              {/* ZONE MESSAGES : Hauteur fixe avec scroll, messages commencent en bas */}
              <div 
                ref={messagesContainerRef}
                className="overflow-y-auto overflow-x-hidden px-4 pt-4 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/40" 
                style={{ 
                  height: 'calc(100vh - 120px - 80px - 64px)', // Total - header - form h-18 - padding
                  scrollbarWidth: 'thin', 
                  scrollbarColor: 'rgba(128,128,128,0.3) transparent'
                }}
              >
                <div className="space-y-0 flex flex-col" style={{ minHeight: '100%', justifyContent: 'flex-end' }}>
                  {messages.map((message, index) => {
                    const isOwnMessage = message.sent_by === userId;
                    const avatarUrl = message.sent_by ? userAvatars[message.sent_by] : null;
                    const accountInfo = extractAccountInfo(message.content);
                    const cheatInfo = extractCheatInfo(message.content);
                    const languageButtons = extractLanguageButtons(message.content);
                    const hasSpecialContent = accountInfo || cheatInfo || languageButtons;
                    
                    // Vérifier si le message suivant existe et est de la même personne
                    const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
                    const isNextMessageFromSamePerson = nextMessage && nextMessage.sent_by === message.sent_by;
                    
                    // Afficher l'heure et la PP si :
                    // - Il n'y a pas de message suivant
                    // - Le message suivant n'est pas de la même personne
                    // - Le message suivant est de la même personne mais envoyé plus d'une minute après
                    const timeDiff = nextMessage 
                      ? new Date(nextMessage.created_at).getTime() - new Date(message.created_at).getTime()
                      : null;
                    const shouldShowTime = !nextMessage || 
                      !isNextMessageFromSamePerson || 
                      (timeDiff !== null && timeDiff >= 60000); // 60000ms = 1 minute

                    return (
                      <div
                        key={message.id}
                        className={`flex items-end gap-2 ${isOwnMessage ? 'flex-row-reverse ml-auto' : ''
                          } ${shouldShowTime ? 'mb-2' : 'mb-1'}`}
                        style={{ maxWidth: hasSpecialContent ? '95%' : '85%', marginLeft: isOwnMessage ? 'auto' : '0' }}
                      >
                        {/* Avatar : affiché uniquement si l'heure est affichée */}
                        {message.sent_by && shouldShowTime && (
                          <div className="flex-shrink-0">
                            {avatarUrl ? (
                              <Image
                                src={avatarUrl}
                                alt="Avatar"
                                width={28}
                                height={28}
                                className="rounded-full -mt-7.5"
                                unoptimized
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                                <span className="text-[10px] text-muted-foreground">?</span>
                              </div>
                            )}
                          </div>
                        )}
                        {/* Espace pour l'avatar même s'il n'est pas affiché, pour garder l'alignement */}
                        {message.sent_by && !shouldShowTime && (
                          <div className="w-7 flex-shrink-0" />
                        )}

                        <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`rounded-lg px-3 py-2 ${message.type === 'system'
                                ? 'bg-muted text-muted-foreground'
                                : isOwnMessage
                                  ? hasSpecialContent ? 'bg-muted/80 text-foreground' : 'bg-primary text-primary-foreground'
                                  : hasSpecialContent ? 'bg-muted/80 text-foreground' : 'bg-secondary text-secondary-foreground'
                              }`}
                          >
                            <div className="text-sm leading-relaxed [&>*]:my-0 [&>p]:my-1 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0 [&>ul]:my-1 [&>ol]:my-1 [&>code]:bg-black/20 [&>code]:px-1 [&>code]:py-0.5 [&>code]:rounded [&>code]:text-xs [&>pre]:bg-black/20 [&>pre]:p-2 [&>pre]:rounded [&>pre]:overflow-x-auto [&>pre>code]:bg-transparent [&>pre>code]:p-0 [&>a]:underline [&>strong]:font-semibold">
                              {(() => {
                                if (accountInfo) {
                                  // Message avec informations de compte
                                  const cleanedContent = cleanAccountContent(message.content);
                                  
                                  return (
                                    <div>
                                      {cleanedContent && (
                                        <ReactMarkdown
                                          components={{
                                            p: ({ children, ...props }: any) => {
                                              // Si le paragraphe contient une image, utiliser un fragment pour éviter les erreurs d'hydratation
                                              if (hasImageChild(children)) {
                                                // Extraire les images et le reste du contenu
                                                const childrenArray = Array.isArray(children) ? children : [children];
                                                const images: any[] = [];
                                                const otherContent: any[] = [];
                                                
                                                childrenArray.forEach((child: any) => {
                                                  if (typeof child === 'object' && child !== null) {
                                                    if (child.type === 'img' || child.type?.displayName === 'Image' || child.type?.name === 'Image' || child.props?.src) {
                                                      images.push(child);
                                                    } else if (child.type === 'span' && hasImageChild(child)) {
                                                      images.push(child);
                                                    } else {
                                                      otherContent.push(child);
                                                    }
                                                  } else {
                                                    otherContent.push(child);
                                                  }
                                                });
                                                
                                                return (
                                                  <>
                                                    {images.map((img, idx) => (
                                                      <div key={idx} className="my-1 first:mt-0 last:mb-0">{img}</div>
                                                    ))}
                                                    {otherContent.length > 0 && <p className="my-1 first:mt-0 last:mb-0" {...props}>{otherContent}</p>}
                                                  </>
                                                );
                                              }
                                              return <p className="my-1 first:mt-0 last:mb-0" {...props}>{children}</p>;
                                            },
                                            h1: ({ children }) => <h1 className="text-lg font-bold my-2 first:mt-0">{children}</h1>,
                                            h2: ({ children }) => <h2 className="text-base font-semibold my-2 first:mt-0">{children}</h2>,
                                            h3: ({ children }) => <h3 className="text-sm font-semibold my-1.5 first:mt-0">{children}</h3>,
                                            code: ({ className, children, ...props }: any) => {
                                              const isInline = !className?.includes('language-');
                                              return isInline ? (
                                                <code className="bg-black/20 px-1 py-0.5 rounded text-xs" {...props}>
                                                  {children}
                                                </code>
                                              ) : (
                                                <code className={className} {...props}>{children}</code>
                                              );
                                            },
                                            pre: ({ children }) => (
                                              <pre className="bg-black/20 p-2 rounded overflow-x-auto my-1">
                                                {children}
                                              </pre>
                                            ),
                                            a: ({ href, children }) => renderLink({ href, children }),
                                            img: ({ src, alt, ...props }: any) => renderImage({ src, alt, ...props }),
                                          }}
                                        >
                                          {processMarkdownContent(cleanedContent)}
                                        </ReactMarkdown>
                                      )}
                                      
                                      {/* Champs de compte avec inputs */}
                                      <div className="mt-0.5 py-3 px-2 rounded-md space-y-2">
                                        {accountInfo.login && (
                                          <div className="flex gap-2 items-center">
                                            <Input
                                              type="text"
                                              value={accountInfo.login}
                                              disabled
                                              className="flex-1 bg-muted/80 text-foreground min-w-[200px]"
                                            />
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="icon"
                                              onClick={() => handleCopyInMessage(accountInfo.login!, message.id, 'login')}
                                              className="flex-shrink-0"
                                            >
                                              {copiedFieldsInMessages[`${message.id}-login`] ? (
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                              ) : (
                                                <Copy className="h-4 w-4" />
                                              )}
                                            </Button>
                                          </div>
                                        )}
                                        
                                        {accountInfo.password && (
                                          <div className="flex gap-2 items-center">
                                            <Input
                                              type="password"
                                              value={accountInfo.password}
                                              disabled
                                              className="flex-1 bg-muted/80 text-foreground min-w-[200px]"
                                            />
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="icon"
                                              onClick={() => handleCopyInMessage(accountInfo.password!, message.id, 'password')}
                                              className="flex-shrink-0"
                                            >
                                              {copiedFieldsInMessages[`${message.id}-password`] ? (
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                              ) : (
                                                <Copy className="h-4 w-4" />
                                              )}
                                            </Button>
                                          </div>
                                        )}
                                        
                                        {accountInfo.email && (
                                          <div className="flex gap-2 items-center">
                                            <Input
                                              type="email"
                                              value={accountInfo.email}
                                              disabled
                                              className="flex-1 bg-muted/80 text-foreground min-w-[200px]"
                                            />
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="icon"
                                              onClick={() => handleCopyInMessage(accountInfo.email!, message.id, 'email')}
                                              className="flex-shrink-0"
                                            >
                                              {copiedFieldsInMessages[`${message.id}-email`] ? (
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                              ) : (
                                                <Copy className="h-4 w-4" />
                                              )}
                                            </Button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                }
                                
                                if (cheatInfo) {
                                  // Message avec informations de cheat
                                  const cleanedContent = cleanCheatContent(message.content);
                                  
                                  return (
                                    <div>
                                      {cleanedContent && (
                                        <ReactMarkdown
                                          components={{
                                            p: ({ children, ...props }: any) => {
                                              // Si le paragraphe contient une image, utiliser un fragment pour éviter les erreurs d'hydratation
                                              if (hasImageChild(children)) {
                                                // Extraire les images et le reste du contenu
                                                const childrenArray = Array.isArray(children) ? children : [children];
                                                const images: any[] = [];
                                                const otherContent: any[] = [];
                                                
                                                childrenArray.forEach((child: any) => {
                                                  if (typeof child === 'object' && child !== null) {
                                                    if (child.type === 'img' || child.type?.displayName === 'Image' || child.type?.name === 'Image' || child.props?.src) {
                                                      images.push(child);
                                                    } else if (child.type === 'span' && hasImageChild(child)) {
                                                      images.push(child);
                                                    } else {
                                                      otherContent.push(child);
                                                    }
                                                  } else {
                                                    otherContent.push(child);
                                                  }
                                                });
                                                
                                                return (
                                                  <>
                                                    {images.map((img, idx) => (
                                                      <div key={idx} className="my-1 first:mt-0 last:mb-0">{img}</div>
                                                    ))}
                                                    {otherContent.length > 0 && <p className="my-1 first:mt-0 last:mb-0" {...props}>{otherContent}</p>}
                                                  </>
                                                );
                                              }
                                              return <p className="my-1 first:mt-0 last:mb-0" {...props}>{children}</p>;
                                            },
                                            h1: ({ children }) => <h1 className="text-lg font-bold my-2 first:mt-0">{children}</h1>,
                                            h2: ({ children }) => <h2 className="text-base font-semibold my-2 first:mt-0">{children}</h2>,
                                            h3: ({ children }) => <h3 className="text-sm font-semibold my-1.5 first:mt-0">{children}</h3>,
                                            code: ({ className, children, ...props }: any) => {
                                              const isInline = !className?.includes('language-');
                                              return isInline ? (
                                                <code className="bg-black/20 px-1 py-0.5 rounded text-xs" {...props}>
                                                  {children}
                                                </code>
                                              ) : (
                                                <code className={className} {...props}>{children}</code>
                                              );
                                            },
                                            pre: ({ children }) => (
                                              <pre className="bg-black/20 p-2 rounded overflow-x-auto my-1">
                                                {children}
                                              </pre>
                                            ),
                                            a: ({ href, children }) => renderLink({ href, children }),
                                            img: ({ src, alt, ...props }: any) => renderImage({ src, alt, ...props }),
                                          }}
                                        >
                                          {processMarkdownContent(cleanedContent)}
                                        </ReactMarkdown>
                                      )}
                                      
                                      {/* Champs de cheat */}
                                      <div className="mt-1 py-3 px-2 rounded-md space-y-2">
                                        {cheatInfo.downloadLink && (
                                          <div className="flex gap-2 items-center">
                                            <Input
                                              type="text"
                                              value={cheatInfo.downloadLink}
                                              disabled
                                              className="flex-1 bg-muted/80 text-foreground min-w-[200px]"
                                            />
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="icon"
                                              onClick={() => handleCopyInMessage(cheatInfo.downloadLink!, message.id, 'downloadLink')}
                                              className="flex-shrink-0"
                                            >
                                              {copiedFieldsInMessages[`${message.id}-downloadLink`] ? (
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                              ) : (
                                                <Copy className="h-4 w-4" />
                                              )}
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="default"
                                              size="sm"
                                              onClick={() => window.open(cheatInfo.downloadLink!, '_blank')}
                                              className="flex-shrink-0"
                                            >
                                              Ouvrir
                                            </Button>
                                          </div>
                                        )}
                                        
                                        {cheatInfo.spooferLink && (
                                          <div className="flex gap-2 items-center">
                                            <Input
                                              type="text"
                                              value={cheatInfo.spooferLink}
                                              disabled
                                              className="flex-1 bg-muted/80 text-foreground min-w-[200px]"
                                            />
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="icon"
                                              onClick={() => handleCopyInMessage(cheatInfo.spooferLink!, message.id, 'spooferLink')}
                                              className="flex-shrink-0"
                                            >
                                              {copiedFieldsInMessages[`${message.id}-spooferLink`] ? (
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                              ) : (
                                                <Copy className="h-4 w-4" />
                                              )}
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="default"
                                              size="sm"
                                              onClick={() => window.open(cheatInfo.spooferLink!, '_blank')}
                                              className="flex-shrink-0"
                                            >
                                              Ouvrir
                                            </Button>
                                          </div>
                                        )}
                                        
                                        {cheatInfo.explanations && (
                                          <div className="mt-2 space-y-1">
                                            <Label className="text-xs font-bold text-muted-foreground">{t("explanations")}</Label>
                                            <div className="rounded-md border border-input/50 bg-muted/80 px-3 py-2 text-sm">
                                              <ReactMarkdown
                                                components={{
                                                  p: ({ children }) => <p className="my-1 first:mt-0 last:mb-0 text-sm">{children}</p>,
                                                  code: ({ className, children, ...props }: any) => {
                                                    const isInline = !className?.includes('language-');
                                                    return isInline ? (
                                                      <code className="bg-black/20 px-1 py-0.5 rounded text-xs" {...props}>
                                                        {children}
                                                      </code>
                                                    ) : (
                                                      <code className={className} {...props}>{children}</code>
                                                    );
                                                  },
                                                  pre: ({ children }) => (
                                                    <pre className="bg-black/20 p-2 rounded overflow-x-auto my-1">
                                                      {children}
                                                    </pre>
                                                  ),
                                                  a: ({ href, children }) => (
                                                    <a href={href} target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80">
                                                      {children}
                                                    </a>
                                                  ),
                                                }}
                                              >
                                                {cheatInfo.explanations}
                                              </ReactMarkdown>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                }
                                
                                if (languageButtons) {
                                  // Message avec boutons de langue
                                  // Nettoyer le contenu en retirant la section Langue/Language avec tous les boutons
                                  // La regex capture depuis "### Langue" ou "### Language" jusqu'au dernier bouton
                                  const cleanedContent = message.content
                                    .replace(/### (?:Langue|Language)[\s\S]*?\[button:[\w]+\][^\[]+\[\/button\]([\s\S]*?\[button:[\w]+\][^\[]+\[\/button\]){0,2}/g, '')
                                    .replace(/### (?:Langue|Language)[\s\S]*$/g, '')
                                    .trim();
                                  
                                  return (
                                    <div>
                                      {cleanedContent && (
                                        <ReactMarkdown
                                          components={{
                                            p: ({ children, ...props }: any) => {
                                              // Si le paragraphe contient une image, utiliser un fragment pour éviter les erreurs d'hydratation
                                              if (hasImageChild(children)) {
                                                // Extraire les images et le reste du contenu
                                                const childrenArray = Array.isArray(children) ? children : [children];
                                                const images: any[] = [];
                                                const otherContent: any[] = [];
                                                
                                                childrenArray.forEach((child: any) => {
                                                  if (typeof child === 'object' && child !== null) {
                                                    if (child.type === 'img' || child.type?.displayName === 'Image' || child.type?.name === 'Image' || child.props?.src) {
                                                      images.push(child);
                                                    } else if (child.type === 'span' && hasImageChild(child)) {
                                                      images.push(child);
                                                    } else {
                                                      otherContent.push(child);
                                                    }
                                                  } else {
                                                    otherContent.push(child);
                                                  }
                                                });
                                                
                                                return (
                                                  <>
                                                    {images.map((img, idx) => (
                                                      <div key={idx} className="my-1 first:mt-0 last:mb-0">{img}</div>
                                                    ))}
                                                    {otherContent.length > 0 && <p className="my-1 first:mt-0 last:mb-0" {...props}>{otherContent}</p>}
                                                  </>
                                                );
                                              }
                                              return <p className="my-1 first:mt-0 last:mb-0" {...props}>{children}</p>;
                                            },
                                            h1: ({ children }) => <h1 className="text-lg font-bold my-2 first:mt-0">{children}</h1>,
                                            h2: ({ children }) => <h2 className="text-base font-semibold my-2 first:mt-0">{children}</h2>,
                                            h3: ({ children }) => <h3 className="text-sm font-semibold my-1.5 first:mt-0">{children}</h3>,
                                          }}
                                        >
                                          {processMarkdownContent(cleanedContent)}
                                        </ReactMarkdown>
                                      )}
                                      
                                      {/* Boutons de langue */}
                                      {isClient && (
                                        <div className="px-2 py-3 flex flex-col flex-wrap gap-2">
                                          <Label className="text-xs font-bold text-muted-foreground">{t("chooseLanguage")}</Label>
                                          <div className="flex flex-wrap gap-2">
                                            {languageButtons.map((button) => {
                                              // Déterminer le drapeau selon l'ID du bouton
                                              const getFlagSrc = (buttonId: string) => {
                                                if (buttonId === 'french') return '/flags/france.png';
                                                if (buttonId === 'english') return '/flags/usa.png';
                                                return null; // Pas de drapeau pour "other"
                                              };
                                              
                                              const flagSrc = getFlagSrc(button.id);
                                              
                                              const isSettingThisLanguage = settingLanguageId === button.id;
                                              
                                              return (
                                                <Button
                                                  key={button.id}
                                                  type="button"
                                                  variant={order?.language === button.id ? "default" : "outline"}
                                                  size="sm"
                                                  onClick={() => handleLanguageButtonClick(button.id, message.id)}
                                                  disabled={settingLanguageId !== null}
                                                  className="flex-shrink-0 flex items-center gap-2"
                                                >
                                                  {isSettingThisLanguage ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                  ) : (
                                                    flagSrc && (
                                                      <Image
                                                        src={flagSrc}
                                                        alt={button.label}
                                                        width={16}
                                                        height={16}
                                                        className="rounded-sm"
                                                        unoptimized
                                                      />
                                                    )
                                                  )}
                                                  {button.label}
                                                </Button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                }
                                
                                // Message normal
                                return (
                                  <ReactMarkdown
                                    components={{
                                      p: ({ children }) => {
                                        // Si le paragraphe contient une image, utiliser un div au lieu d'un p
                                        if (hasImageChild(children)) {
                                          return <div className="my-1 first:mt-0 last:mb-0">{children}</div>;
                                        }
                                        return <p className="my-1 first:mt-0 last:mb-0">{children}</p>;
                                      },
                                      h1: ({ children }) => <h1 className="text-lg font-bold my-2 first:mt-0">{children}</h1>,
                                      h2: ({ children }) => <h2 className="text-base font-semibold my-2 first:mt-0">{children}</h2>,
                                      h3: ({ children }) => <h3 className="text-sm font-semibold my-1.5 first:mt-0">{children}</h3>,
                                      code: ({ className, children, ...props }: any) => {
                                        const isInline = !className?.includes('language-');
                                        return isInline ? (
                                          <code className="bg-black/20 px-1 py-0.5 rounded text-xs" {...props}>
                                            {children}
                                          </code>
                                        ) : (
                                          <code className={className} {...props}>{children}</code>
                                        );
                                      },
                                      pre: ({ children }) => (
                                        <pre className="bg-black/20 p-2 rounded overflow-x-auto my-1">
                                          {children}
                                        </pre>
                                      ),
                                      a: ({ href, children }) => renderLink({ href, children }),
                                      img: ({ src, alt, ...props }: any) => renderImage({ src, alt, ...props }),
                                    }}
                                  >
                                    {processMarkdownContent(
                                      message.type === 'system' 
                                        ? processSystemMessage(message.content)
                                        : message.content
                                    )}
                                  </ReactMarkdown>
                                );
                              })()}
                            </div>
                          </div>
                          {shouldShowTime && (
                            <p className="text-[10px] mt-1 opacity-70 px-1">
                              {new Date(message.created_at).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {/* La ref pour scroller en bas automatiquement */}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* INPUT FORM : Hauteur fixe h-24 (6rem) en bas */}
              <div className="flex-shrink-0 h-10 px-4 relative mt-1">
                <form onSubmit={handleSendMessage} className="flex gap-2 w-full">
                  <Input
                    ref={inputRef}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={order?.archived ? t("ticketArchivedCannotSend") : t("typeMessage")}
                    className="flex-1 text-sm"
                    disabled={isSending || order?.archived}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !order?.archived) {
                        e.preventDefault();
                        handleSendMessage(e as any);
                      }
                    }}
                  />
                  {!isAdmin && order && !order.archived && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="flex-shrink-0"
                          onClick={() => { playSound("click"); setIsReviewDialogOpen(true); }}
                          disabled={isSending || hasReview || checkingReview}
                        >
                          <Star className={`h-4 w-4 ${hasReview ? 'opacity-50' : ''}`} />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{hasReview ? t("review.alreadyReviewed") : t("review.addReview")}</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                  {isAdmin && order && !order.archived && (
                    <Select
                      value={specialMessageType}
                      onValueChange={(value) => {
                        playSound("click");
                        setSpecialMessageType(value as 'cheat' | 'account' | 'language' | '');
                        setIsSpecialMessageDialogOpen(true);
                      }}
                    >
                      <SelectTrigger className="h-10 pl-1 pr-2 flex-shrink-0 flex items-center justify-center">
                        <SelectValue className="hidden" />
                        <MessageCircleCodeIcon className="h-4 w-4" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cheat">{t("cheat")}</SelectItem>
                        <SelectItem value="account">{t("account")}</SelectItem>
                        <SelectItem value="language">{t("language.title")}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="submit" disabled={isSending || !newMessage.trim() || order?.archived} className="flex-shrink-0" size="icon">
                        {isSending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <SendIcon className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{order?.archived ? t("ticketArchived") : t("send")}</p>
                    </TooltipContent>
                  </Tooltip>
                </form>
                {order?.archived && (
                  <p className="text-xs text-muted-foreground text-center mt-2">
                    {t("ticketArchivedMessage")}
                  </p>
                )}
              </div>

            </CardContent>
          </Card>
        </div>

        {/* Informations - droite (2 colonnes pour les cards) */}
        <div className="col-span-6 flex flex-col gap-4 min-w-0">
          <div className="grid grid-cols-2 gap-4 auto-rows-max">
            {/* Card 1: Infos Commande */}
            <Card className="flex flex-col overflow-hidden gap-2">
              <CardHeader className="px-4 flex-shrink-0">
                <CardTitle className="text-xs font-semibold">{t("orderInfo")}</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pt-0 pb-4 space-y-2 text-xs">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">ID</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                    <p className="text-xs font-mono">{order.id.slice(0, 8)}...</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("statusLabel")}</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5 flex items-center">
                    {statusLabels[order.status] || order.status}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("price")}</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                    <p className="text-xs font-semibold">{order.price} {order.pre_order_data?.currency || 'EUR'}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("orderDate")}</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                    <p className="text-xs whitespace-nowrap">
                      {new Date(order.created_at).toLocaleDateString('fr-FR')} {new Date(order.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                {order.paid_at && (
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-muted-foreground">{t("paymentDate")}</Label>
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                      <p className="text-xs whitespace-nowrap">
                        {new Date(order.paid_at).toLocaleDateString('fr-FR')} {new Date(order.paid_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Card 2: Infos Produit */}
            <Card className="flex flex-col overflow-hidden gap-2">
              <CardHeader className="px-4 flex-shrink-0">
                <CardTitle className="text-xs font-semibold">{t("productInfo")}</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2 text-xs">
                {productImageUrl && order?.product && 'image' in order.product && (
                  <div className="flex-shrink-0 mb-2">
                    <div className="relative w-full aspect-video rounded-md overflow-hidden bg-muted">
                      <Image
                        src={productImageUrl}
                        alt={order.product?.name || t("product")}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>
                  </div>
                )}

                {/* Nom et Statut sur la même ligne */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 flex-shrink-0">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-muted-foreground">{t("name")}</Label>
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                      <p className="text-xs">{order.product?.name || t("noData")}</p>
                    </div>
                  </div>

                  {order.pre_order_data?.status && (
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground">{t("statusLabel")}</Label>
                      <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                        <p className="text-xs">{order.pre_order_data.status}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Informations courtes */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground">{t("type")}</Label>
                      <div className="rounded-md border border-input bg-transparent px-3 py-1.5 flex items-center">
                        <Badge variant="outline" className="text-xs h-5 capitalize border-0 px-0">
                          {order.product_type}
                        </Badge>
                      </div>
                    </div>

                    {order.pre_order_data?.platform && (
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground">{t("platform")}</Label>
                        <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                          <p className="text-xs">{order.pre_order_data.platform}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {(localGameName || (order.product && 'game' in order.product && order.product.game)) && (
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground">{t("game")}</Label>
                      <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                        <p className="text-xs whitespace-nowrap overflow-hidden text-ellipsis">
                          {localGameName || (order.product && 'game' in order.product ? order.product.game : t("noData"))}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Notes - pleine largeur */}
                {order.pre_order_data?.notes && (
                  <div className="flex-shrink-0 space-y-1">
                    <Label className="text-xs font-medium text-muted-foreground">{t("notes")}</Label>
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                      <p className="text-xs text-muted-foreground line-clamp-2">{order.pre_order_data.notes}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Card 3: Infos Utilisateur (full width) */}
          <Card className="flex flex-col overflow-hidden flex-shrink-0 gap-2">
            <CardHeader className="px-4 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold">{t("userInfo")}</CardTitle>
                {/* Bouton d'édition uniquement pour le client */}
                {isClient && !isEditingUserInfo && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => { playSound("click"); setIsEditingUserInfo(true); }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t("edit")}</p>
                    </TooltipContent>
                  </Tooltip>
                )}
                {isClient && isEditingUserInfo && (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-green-500 hover:text-green-600"
                      onClick={handleSaveUserInfo}
                      disabled={isSavingUserInfo}
                    >
                      {isSavingUserInfo ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-500 hover:text-red-600"
                      onClick={handleCancelEditUserInfo}
                      disabled={isSavingUserInfo}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-3 space-y-1.5 text-xs overflow-hidden">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {/* ID Discord - Non modifiable */}
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">ID Discord</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                    <p className="text-xs font-mono break-all">{order.user_id}</p>
                  </div>
                </div>

                {/* Username Discord du client qui a fait la commande */}
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">Username</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                    <p className="text-xs">{orderClientUsername ?? username ?? 'N/A'}</p>
                  </div>
                </div>

                {/* Email : celui du client (visible seulement quand c'est son ticket) */}
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("email")}</Label>
                  <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                    <p className="text-xs font-mono break-all">
                      {isClient && userEmail ? userEmail : 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Méthode de paiement - Modifiable par le client */}
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("paymentMethod")}</Label>
                  {isClient && isEditingUserInfo ? (
                    <Select
                      value={editedUserInfo.payment_method}
                      onValueChange={(value) => setEditedUserInfo({ ...editedUserInfo, payment_method: value })}
                    >
                      <SelectTrigger className="h-2 text-xs w-full">
                        <SelectValue placeholder={t("selectPaymentMethod")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PayPal">PayPal</SelectItem>
                        <SelectItem value="Revolut">Revolut</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5 flex items-center">
                      <p className="text-xs">{order.pre_order_data?.payment?.payment_method || t("noData")}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Champs modifiables */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {/* Prénom - Modifiable par le client */}
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("firstName")}</Label>
                  {isClient && isEditingUserInfo ? (
                    <Input
                      value={editedUserInfo.sender_first_name}
                      onChange={(e) => setEditedUserInfo({ ...editedUserInfo, sender_first_name: e.target.value })}
                      className="h-7 text-xs"
                      placeholder={t("firstNamePlaceholder")}
                    />
                  ) : (
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                      <p className="text-xs">{order.pre_order_data?.payment?.sender_first_name || t("noData")}</p>
                    </div>
                  )}
                </div>

                {/* Nom - Modifiable par le client */}
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">{t("lastName")}</Label>
                  {isClient && isEditingUserInfo ? (
                    <Input
                      value={editedUserInfo.sender_last_name}
                      onChange={(e) => setEditedUserInfo({ ...editedUserInfo, sender_last_name: e.target.value })}
                      className="h-7 text-xs"
                      placeholder={t("lastNamePlaceholder")}
                    />
                  ) : (
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                      <p className="text-xs">{order.pre_order_data?.payment?.sender_last_name || t("noData")}</p>
                    </div>
                  )}
                </div>

                {/* Compte Paiement - Modifiable par le client */}
                <div className="space-y-1 col-span-2">
                  <Label className="text-xs font-medium text-muted-foreground">{t("paymentAccount")}</Label>
                  {isClient && isEditingUserInfo ? (
                    <Input
                      value={editedUserInfo.sender_account}
                      onChange={(e) => setEditedUserInfo({ ...editedUserInfo, sender_account: e.target.value })}
                      className="h-7 text-xs"
                      placeholder="@ ou email du compte"
                    />
                  ) : (
                    <div className="rounded-md border border-input bg-transparent px-3 py-1.5">
                      <p className="text-xs font-mono break-all">{order.pre_order_data?.payment?.sender_account || t("noData")}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Dialog de confirmation de suppression */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={handleCloseDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Cette action est irréversible. Pour confirmer, veuillez entrer le nom d&apos;utilisateur exact du client.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="delete-username">Nom d&apos;utilisateur</Label>
              <Input
                id="delete-username"
                value={deleteUsername}
                onChange={(e) => setDeleteUsername(e.target.value)}
                placeholder={orderClientUsername ?? username ?? 'Entrez le nom d\'utilisateur'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && deleteUsername.trim() === (orderClientUsername ?? username ?? '').trim()) {
                    handleDelete();
                  }
                }}
                disabled={isDeleting}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCloseDeleteDialog}
              disabled={isDeleting}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting || deleteUsername.trim() !== (orderClientUsername ?? username ?? '').trim()}
            >
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
        </Dialog>

        {/* Dialog pour les messages spéciaux (admin uniquement) */}
        {isAdmin && (
          <Dialog
            open={isSpecialMessageDialogOpen}
            onOpenChange={(open) => {
              if (!open) playSound("click");
              setIsSpecialMessageDialogOpen(open);
            }}
          >
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Message spécial</DialogTitle>
                <DialogDescription>
                  Créez un message formaté avec les informations nécessaires
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Type de message</Label>
                  <Select
                    value={specialMessageType}
                    onValueChange={(value) => setSpecialMessageType(value as 'cheat' | 'account' | 'language')}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Sélectionnez un type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cheat">Cheat</SelectItem>
                      <SelectItem value="account">Compte</SelectItem>
                      <SelectItem value="language">Langue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Formulaire pour Cheat */}
                {specialMessageType === 'cheat' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Lien de téléchargement</Label>
                      <Input
                        value={specialMessageData.downloadLink}
                        onChange={(e) => setSpecialMessageData({ ...specialMessageData, downloadLink: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Lien du spoofer</Label>
                      <Input
                        value={specialMessageData.spooferLink}
                        onChange={(e) => setSpecialMessageData({ ...specialMessageData, spooferLink: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Explications (Markdown)</Label>
                      <textarea
                        value={specialMessageData.explanations}
                        onChange={(e) => setSpecialMessageData({ ...specialMessageData, explanations: e.target.value })}
                        placeholder="Instructions d'installation, utilisation, etc..."
                        className="w-full min-h-[200px] rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                        rows={8}
                      />
                    </div>
                  </div>
                )}

                {/* Message pour Language */}
                {specialMessageType === 'language' && (
                  <div className="space-y-4">
                    <div className="bg-muted/50 p-4 rounded-md border">
                      <p className="text-sm text-muted-foreground">
                        {t("languageMessageInfo")
                          .replace("{{french}}", t("language.french"))
                          .replace("{{english}}", t("language.english"))
                          .replace("{{other}}", t("language.other"))}
                      </p>
                    </div>
                  </div>
                )}

                {/* Formulaire pour Account */}
                {specialMessageType === 'account' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Login</Label>
                      <div className="flex gap-2">
                        <Input
                          value={specialMessageData.login}
                          onChange={(e) => setSpecialMessageData({ ...specialMessageData, login: e.target.value })}
                          placeholder="Nom d'utilisateur"
                          className="flex-1"
                        />
                        {specialMessageData.login && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => handleCopyToClipboard(specialMessageData.login, 'login')}
                          >
                            {copiedField === 'login' ? (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Mot de passe</Label>
                      <div className="flex gap-2">
                        <Input
                          type="password"
                          value={specialMessageData.password}
                          onChange={(e) => setSpecialMessageData({ ...specialMessageData, password: e.target.value })}
                          placeholder="Mot de passe"
                          className="flex-1"
                        />
                        {specialMessageData.password && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => handleCopyToClipboard(specialMessageData.password, 'password')}
                          >
                            {copiedField === 'password' ? (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <div className="flex gap-2">
                        <Input
                          type="email"
                          value={specialMessageData.email}
                          onChange={(e) => setSpecialMessageData({ ...specialMessageData, email: e.target.value })}
                          placeholder="email@example.com"
                          className="flex-1"
                        />
                        {specialMessageData.email && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => handleCopyToClipboard(specialMessageData.email, 'email')}
                          >
                            {copiedField === 'email' ? (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    playSound("click");
                    setIsSpecialMessageDialogOpen(false);
                    setSpecialMessageType('');
                    setSpecialMessageData({
                      downloadLink: '',
                      spooferLink: '',
                      explanations: '',
                      login: '',
                      password: '',
                      email: '',
                    });
                  }}
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleSendSpecialMessage}
                  disabled={isSending || !specialMessageType}
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Envoi...
                    </>
                  ) : (
                    'Envoyer'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Dialog pour ajouter un avis (clients uniquement) */}
        {!isAdmin && (
          <Dialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{t("review.title")}</DialogTitle>
                <DialogDescription>
                  {t("review.description")}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>{t("review.rating")}</Label>
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setReviewRating(index + 1)}
                        className="focus:outline-none hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`size-6 ${index < reviewRating
                              ? "text-primary fill-primary"
                              : "text-muted-foreground"
                            }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="review-comment">{t("review.comment")}</Label>
                  <Textarea
                    id="review-comment"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={t("review.commentPlaceholder")}
                    rows={4}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="review-image">{t("review.imageLabel")}</Label>
                  <Input
                    id="review-image"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setReviewImageFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setReviewImagePreview(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="cursor-pointer"
                  />
                  {reviewImagePreview && (
                    <div className="mt-2">
                      <img src={reviewImagePreview} alt={t("review.imagePreview")} className="w-full max-w-xs h-auto object-cover rounded-md border" />
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsReviewDialogOpen(false);
                    setReviewRating(0);
                    setReviewComment('');
                    setReviewImageFile(null);
                    setReviewImagePreview(null);
                  }}
                >
                  {t("review.cancel")}
                </Button>
                <Button
                  onClick={handleSubmitReview}
                  disabled={reviewRating === 0 || submittingReview || uploadingReviewImage || !csrfToken}
                >
                  {uploadingReviewImage ? t("review.uploading") : submittingReview ? t("review.submitting") : t("review.submit")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    );
  }

  // Sinon, afficher uniquement la liste des tickets
  if (tickets.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Aucun ticket actif pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => {
        // Récupérer le username Discord depuis l'order ou utiliser un fallback
        const ticketUsername = ticket.order.user_id === userId
          ? username || 'utilisateur'
          : 'utilisateur'; // Pour les admins, on pourrait récupérer le username depuis la DB

        const ticketNumber = ticket.order.ticket_number || 1;
        
        return (
          <Card
            key={ticket.order.id}
            className={`hover:shadow-lg transition-shadow cursor-pointer ${selectedOrderId === ticket.order.id ? 'ring-2 ring-primary' : ''
              }`}
            onClick={() => handleOpenTicket(ticket.order.id, isArchived)}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <CardTitle className="truncate">ticket-{ticketUsername}-{ticketNumber}</CardTitle>
                    {ticket.unread_count && ticket.unread_count > 0 && !isArchived && (
                      <Badge variant="destructive" className="ml-2 flex-shrink-0">
                        {ticket.unread_count}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    {ticket.order.product?.name || t("product")}
                  </CardDescription>
                </div>
                <Badge variant={statusVariants[ticket.order.status] || 'default'} className="flex-shrink-0">
                  {statusLabels[ticket.order.status] || ticket.order.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" />
                  {ticket.last_message
                    ? ticket.last_message.content.slice(0, 50) + (ticket.last_message.content.length > 50 ? '...' : '')
                    : t("noMessages")}
                </span>
                {ticket.last_message && (
                  <span>
                    {new Date(ticket.last_message.created_at).toLocaleString('fr-FR')}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
