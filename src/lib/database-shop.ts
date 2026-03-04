import { getSupabaseClient, SUPABASE_FILES_BUCKET } from './supabase';
import { ShopCheat, ShopService, ShopAccount, ShopReview, Order, TicketMessage, Ticket, ProductType, OrderStatus, PreOrderFormData, CheatPrice, ServicePrice } from '@/types/shop';

// ===== FONCTIONS PRODUITS =====

export async function getActiveCheats(): Promise<ShopCheat[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_cheats')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    if (error) return [];
    const cheats = (data || []) as ShopCheat[];
    
    // Charger les prix pour chaque cheat
    for (const cheat of cheats) {
      cheat.prices = await getCheatPrices(cheat.id);
    }
    
    return cheats;
  } catch (error) {
    return [];
  }
}

export async function getActiveServices(): Promise<ShopService[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_services')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    if (error) return [];
    const services = (data || []) as ShopService[];
    
    // Charger les prix pour chaque service
    for (const service of services) {
      service.prices = await getServicePrices(service.id);
    }
    
    return services;
  } catch (error) {
    return [];
  }
}

export async function getActiveAccounts(): Promise<ShopAccount[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_accounts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return (data || []) as ShopAccount[];
  } catch (error) {
    return [];
  }
}

export async function getCheatBySlug(slug: string): Promise<ShopCheat | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_cheats')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();
    
    if (error || !data) return null;
    const cheat = data as ShopCheat;
    
    // Charger les prix
    cheat.prices = await getCheatPrices(cheat.id);
    
    return cheat;
  } catch (error) {
    return null;
  }
}

export async function getServiceBySlug(slug: string): Promise<ShopService | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_services')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();
    
    if (error || !data) return null;
    return data as ShopService;
  } catch (error) {
    return null;
  }
}

export async function getAccountBySlug(slug: string): Promise<ShopAccount | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_accounts')
      .select('*')
      .eq('slug', slug)
      .single();
    
    if (error || !data) return null;
    return data as ShopAccount;
  } catch (error) {
    return null;
  }
}

// ===== FONCTIONS COMMANDES =====

export async function createOrder(
  userId: string,
  productId: string,
  productType: ProductType,
  price: number,
  preOrderData: PreOrderFormData
): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    
    // Calculer le prochain numéro de ticket pour cet utilisateur
    const { data: lastOrder } = await supabase
      .from('shop_orders')
      .select('ticket_number')
      .eq('user_id', userId)
      .order('ticket_number', { ascending: false })
      .limit(1)
      .single();
    
    const nextTicketNumber = lastOrder?.ticket_number ? lastOrder.ticket_number + 1 : 1;
    
    const { data, error } = await supabase
      .from('shop_orders')
      .insert({
        user_id: userId,
        product_id: productId,
        product_type: productType,
        status: 'waiting_payment',
        price,
        pre_order_data: preOrderData,
        ticket_number: nextTicketNumber,
        archived: false
      })
      .select('id')
      .single();
    
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    throw error;
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_orders')
      .select('*')
      .eq('id', orderId)
      .single();
    
    if (error || !data) return null;
    
    // Récupérer le produit selon le type
    let product = null;
    if (data.product_type === 'cheat') {
      const { data: cheatData } = await supabase
        .from('shop_cheats')
        .select('*')
        .eq('id', data.product_id)
        .single();
      product = cheatData;
    } else if (data.product_type === 'service') {
      const { data: serviceData } = await supabase
        .from('shop_services')
        .select('*')
        .eq('id', data.product_id)
        .single();
      product = serviceData;
    } else if (data.product_type === 'account') {
      const { data: accountData } = await supabase
        .from('shop_accounts')
        .select('*')
        .eq('id', data.product_id)
        .single();
      product = accountData;
    }
    
    return { ...data, product } as Order;
  } catch (error) {
    return null;
  }
}

export async function getUserOrders(userId: string): Promise<Order[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_orders')
      .select(`
        *,
        product:shop_products(*)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return (data || []) as Order[];
  } catch (error) {
    return [];
  }
}

export async function updateOrderStatus(
  orderId: string, 
  status: OrderStatus, 
  paymentIntentId?: string,
  paymentData?: {
    payment_method?: string;
    sender_first_name?: string;
    sender_last_name?: string;
    sender_account?: string;
  }
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Récupérer la commande pour fusionner les données de paiement avec pre_order_data
    const { data: order } = await supabase
      .from('shop_orders')
      .select('pre_order_data')
      .eq('id', orderId)
      .single();
    
    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    };
    
    if (status === 'paid' && paymentIntentId) {
      updateData.payment_intent_id = paymentIntentId;
      updateData.paid_at = new Date().toISOString();
      
      // Fusionner les données de paiement avec pre_order_data
      if (paymentData) {
        updateData.pre_order_data = {
          ...(order?.pre_order_data || {}),
          payment: paymentData
        };
      }
    }
    
    const { error } = await supabase
      .from('shop_orders')
      .update(updateData)
      .eq('id', orderId);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

/**
 * Met à jour les informations utilisateur d'une commande (par le client uniquement)
 */
export async function updateOrderUserInfo(
  orderId: string,
  userInfo: {
    payment_method?: string;
    sender_first_name?: string;
    sender_last_name?: string;
    sender_account?: string;
  }
): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Récupérer la commande pour fusionner les données
    const { data: order } = await supabase
      .from('shop_orders')
      .select('pre_order_data')
      .eq('id', orderId)
      .single();
    
    // Fusionner les nouvelles informations avec les existantes
    const updatedPreOrderData = {
      ...(order?.pre_order_data || {}),
      payment: {
        ...(order?.pre_order_data?.payment || {}),
        ...(userInfo.payment_method !== undefined && { payment_method: userInfo.payment_method }),
        sender_first_name: userInfo.sender_first_name ?? order?.pre_order_data?.payment?.sender_first_name,
        sender_last_name: userInfo.sender_last_name ?? order?.pre_order_data?.payment?.sender_last_name,
        sender_account: userInfo.sender_account ?? order?.pre_order_data?.payment?.sender_account,
      }
    };
    
    const { error } = await supabase
      .from('shop_orders')
      .update({
        pre_order_data: updatedPreOrderData,
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS TICKETS =====

/**
 * Marque les messages d'un ticket comme lus pour un utilisateur
 */
export async function markTicketAsRead(orderId: string, userId: string, isAdminOrPartner: boolean = false): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Utiliser upsert pour créer ou mettre à jour la date de lecture
    // On stocke dans une table shop_ticket_reads (order_id, user_id, last_read_at)
    // Si la table n'existe pas encore, on la créera via SQL
    const { error } = await supabase
      .from('shop_ticket_reads')
      .upsert({
        order_id: orderId,
        user_id: userId,
        last_read_at: new Date().toISOString(),
        is_admin_or_partner: isAdminOrPartner
      }, {
        onConflict: 'order_id,user_id',
        ignoreDuplicates: false
      });
    
    if (error) {
      // do nothing
    }
  } catch (error) {
    // do nothing
  }
}

export async function getUserTickets(userId: string, isAdminOrPartner: boolean = false, includeArchived: boolean = false): Promise<Ticket[]> {
  try {
    const supabase = getSupabaseClient();
    
    // Récupérer les commandes avec statut paid ou plus
    let query = supabase
      .from('shop_orders')
      .select('*')
      .in('status', ['paid', 'in_progress', 'waiting_client', 'completed']);
    
    // Si l'utilisateur n'est pas admin/partenaire, filtrer par user_id
    if (!isAdminOrPartner) {
      query = query.eq('user_id', userId);
    }
    
    // Filtrer les tickets archivés selon le paramètre
    if (includeArchived) {
      // Si on veut les archivés, on filtre pour avoir seulement les archivés
      query = query.eq('archived', true);
    } else {
      // Sinon, on filtre pour avoir seulement les non archivés
      query = query.eq('archived', false);
    }
    
    const { data: orders, error: ordersError } = await query.order('created_at', { ascending: false });
    
    if (ordersError) return [];
    
    // Pour chaque commande, récupérer le produit et le dernier message
    const tickets: Ticket[] = [];
    
    for (const order of orders || []) {
      // Récupérer le produit selon le type
      let product = null;
      if (order.product_type === 'cheat') {
        const { data: cheatData } = await supabase
          .from('shop_cheats')
          .select('*')
          .eq('id', order.product_id)
          .single();
        product = cheatData;
      } else if (order.product_type === 'service') {
        const { data: serviceData } = await supabase
          .from('shop_services')
          .select('*')
          .eq('id', order.product_id)
          .single();
        product = serviceData;
      } else if (order.product_type === 'account') {
        const { data: accountData } = await supabase
          .from('shop_accounts')
          .select('*')
          .eq('id', order.product_id)
          .single();
        product = accountData;
      }
      
      const { data: lastMessage } = await supabase
        .from('shop_ticket_messages')
        .select('*')
        .eq('order_id', order.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      // Compter les messages non lus
      // Pour un client : messages admin/staff non lus (envoyés après la dernière lecture)
      // Pour admin/partenaire : messages client non lus (envoyés après la dernière lecture)
      let unreadCount = 0;
      if (lastMessage) {
        // Récupérer la date de dernière lecture
        const { data: readData } = await supabase
          .from('shop_ticket_reads')
          .select('last_read_at')
          .eq('order_id', order.id)
          .eq('user_id', userId)
          .single();
        
        const lastReadTime = readData?.last_read_at;
        
        const { data: allMessages } = await supabase
          .from('shop_ticket_messages')
          .select('*')
          .eq('order_id', order.id)
          .order('created_at', { ascending: false });
        
        if (allMessages && allMessages.length > 0) {
          if (lastReadTime) {
            // Compter les messages non lus (messages de l'autre partie après la dernière lecture)
            unreadCount = allMessages.filter(msg => {
              const isFromOtherParty = isAdminOrPartner 
                ? msg.type === 'client'
                : (msg.type === 'admin' || msg.type === 'staff');
              
              return isFromOtherParty && new Date(msg.created_at) > new Date(lastReadTime);
            }).length;
          } else {
            // Si pas de date de lecture, utiliser l'ancien système (dernier message de l'utilisateur)
            let lastUserMessageTime: string | null = null;
            for (const msg of allMessages) {
              if (isAdminOrPartner) {
                if (msg.type === 'admin' || msg.type === 'staff') {
                  lastUserMessageTime = msg.created_at;
                  break;
                }
              } else {
                if (msg.type === 'client' && msg.sent_by === userId) {
                  lastUserMessageTime = msg.created_at;
                  break;
                }
              }
            }
            
            if (lastUserMessageTime) {
              unreadCount = allMessages.filter(msg => {
                const isFromOtherParty = isAdminOrPartner 
                  ? msg.type === 'client'
                  : (msg.type === 'admin' || msg.type === 'staff');
                
                return isFromOtherParty && new Date(msg.created_at) > new Date(lastUserMessageTime!);
              }).length;
            } else {
              // Si aucun message de l'utilisateur, tous les messages de l'autre partie sont non lus
              unreadCount = allMessages.filter(msg => {
                if (isAdminOrPartner) {
                  return msg.type === 'client';
                } else {
                  return msg.type === 'admin' || msg.type === 'staff';
                }
              }).length;
            }
          }
        }
      }
      
      tickets.push({
        order: { ...order, product } as Order,
        last_message: lastMessage as TicketMessage | null,
        unread_count: unreadCount
      });
    }
    
    return tickets;
  } catch (error) {
    return [];
  }
}

/**
 * Archive ou désarchive un ticket
 */
export async function archiveTicket(orderId: string, archived: boolean): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_orders')
      .update({ archived })
      .eq('id', orderId);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function getActiveTicketsCount(userId: string): Promise<number> {
  try {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('shop_orders')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['paid', 'in_progress', 'waiting_client']);
    
    if (error) {
      // Si la table n'existe pas encore, retourner 0 sans erreur
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return 0;
      }
      console.error('Error getting active tickets count:', error);
      return 0;
    }
    return count || 0;
  } catch (error: any) {
    // Gérer gracieusement les erreurs (table inexistante, etc.)
    if (error?.code === '42P01' || error?.message?.includes('does not exist')) {
      return 0;
    }
    console.error('Error getting active tickets count:', error);
    return 0;
  }
}

export async function getTicketMessages(orderId: string): Promise<TicketMessage[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_ticket_messages')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });
    
    if (error) return [];
    return (data || []) as TicketMessage[];
  } catch (error) {
    return [];
  }
}

export async function createTicketMessage(
  orderId: string,
  type: 'system' | 'client' | 'staff' | 'admin',
  content: string,
  sentBy?: string
): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_ticket_messages')
      .insert({
        order_id: orderId,
        type,
        content,
        sent_by: sentBy || null
      })
      .select('id')
      .single();
    
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    throw error;
  }
}

/**
 * Fonction utilitaire pour envoyer un MP Discord (sans vérification admin)
 */
async function sendDiscordDM(userId: string, content: string): Promise<void> {
  try {
    const botToken = process.env.DISCORD_BOT_TOKEN;
    
    if (!botToken) {
      console.error('Discord bot token not configured');
      return;
    }

    // Valider le format du Discord ID
    const discordIdRegex = /^\d{17,19}$/;
    if (!discordIdRegex.test(userId.trim())) {
      console.error('Invalid Discord user ID format:', userId);
      return;
    }

    const sanitizedUserId = userId.trim();
    const DISCORD_API_BASE = 'https://discord.com/api/v10';

    // Étape 1: Créer un DM channel avec l'utilisateur
    const createDMResponse = await fetch(`${DISCORD_API_BASE}/users/@me/channels`, {
      method: 'POST',
      headers: {
        'Authorization': `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient_id: sanitizedUserId
      }),
    });

    if (!createDMResponse.ok) {
      const errorText = await createDMResponse.text();
      console.error('Failed to create DM channel:', errorText);
      return;
    }

    const dmChannel = await createDMResponse.json();
    const channelId = dmChannel.id;

    // Étape 2: Envoyer le message dans le DM channel
    const sendMessageResponse = await fetch(`${DISCORD_API_BASE}/channels/${channelId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: content
      }),
    });

    if (!sendMessageResponse.ok) {
      const errorText = await sendMessageResponse.text();
      console.error('Failed to send Discord DM:', errorText);
      return;
    }
  } catch (error) {
    console.error('Error sending Discord DM:', error);
    // Ne pas faire échouer la fonction principale si l'envoi du MP échoue
  }
}

export async function initializeTicket(orderId: string, preOrderData: PreOrderFormData): Promise<void> {
  try {
    // Récupérer les informations de la commande
    const order = await getOrderById(orderId);
    if (!order) {
      throw new Error('Commande introuvable');
    }

    // Récupérer le produit
    let productName = 'Produit';
    let productCreatedBy: string | null = null;
    if (order.product) {
      productName = order.product.name || 'Produit';
      // Récupérer le created_by du produit selon son type
      if (order.product_type === 'cheat' && 'created_by' in order.product) {
        productCreatedBy = (order.product as ShopCheat).created_by;
      } else if (order.product_type === 'service' && 'created_by' in order.product) {
        productCreatedBy = (order.product as ShopService).created_by;
      } else if (order.product_type === 'account' && 'created_by' in order.product) {
        productCreatedBy = (order.product as ShopAccount).created_by;
      }
    }

    // Construire le message système initial
    let message = `**Commande reçue - Traitement en cours**\n\n`;
    message += `Bonjour,\n\n`;
    message += `Votre commande a été reçue et est actuellement en cours de traitement par notre équipe.\n\n`;
    message += `**Informations de votre commande :**\n`;
    message += `- Produit : ${productName}\n`;
    message += `- Prix : ${order.price} ${preOrderData?.currency || 'EUR'}\n`;
    message += `- Statut : En attente de traitement\n\n`;

    // Ajouter les informations de pré-commande si disponibles
    if (preOrderData && Object.keys(preOrderData).length > 0) {
      message += `**Détails de votre commande :**\n`;
      
      if (preOrderData.game_id) {
        message += `- Jeu demandé : ${preOrderData.game_id}\n`;
      }
      if (preOrderData.platform) {
        message += `- Plateforme : ${preOrderData.platform}\n`;
      }
      if (preOrderData.status) {
        message += `- Statut du compte : ${preOrderData.status}\n`;
      }
      if (preOrderData.notes) {
        message += `- Notes supplémentaires : ${preOrderData.notes}\n`;
      }
      if (preOrderData.payment?.payment_method) {
        message += `- Méthode de paiement : ${preOrderData.payment.payment_method}\n`;
      }
      
      message += `\n`;
    }

    message += `**Veuillez patienter, notre équipe va traiter votre commande et vous répondre dans les plus brefs délais.**\n\n`;
    message += `Vous recevrez une notification dès qu'un membre de notre équipe vous répondra.\n\n`;
    message += `Merci de votre confiance !\n\n`;
    message += `---\n\n`;
    message += `**Rappel important :** Pour une communication respectueuse, veuillez inclure les mots de politesse suivants dans vos messages : **bonjour**, **svp**, **merci**, **au revoir**. Merci de votre compréhension !`;
    
    await createTicketMessage(orderId, 'system', message);

    // Message "client" pour que les admins voient une notif (unread) à l'ouverture du ticket
    await createTicketMessage(orderId, 'client', 'Commande passée - en attente de traitement.', order.user_id);

    // Envoyer un MP Discord au créateur du produit si il existe
    if (productCreatedBy) {
      const dmMessage = `🔔 **Nouveau ticket créé**\n\n` +
        `Un nouveau ticket a été créé pour le produit **${productName}**.\n\n` +
        `**Informations du ticket :**\n` +
        `- Numéro de ticket : #${order.ticket_number || 'N/A'}\n` +
        `- Produit : ${productName}\n` +
        `- Prix : ${order.price} ${preOrderData?.currency || 'EUR'}\n` +
        `- Statut : En attente de traitement\n\n` +
        `Veuillez traiter ce ticket dans les plus brefs délais.`;
      
      await sendDiscordDM(productCreatedBy, dmMessage);
    }
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS ADMIN =====

export async function getAllShopCheats(): Promise<ShopCheat[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_cheats')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    const cheats = (data || []) as ShopCheat[];
    
    // Charger les prix pour chaque cheat
    for (const cheat of cheats) {
      cheat.prices = await getAllCheatPrices(cheat.id);
    }
    
    return cheats;
  } catch (error) {
    return [];
  }
}

export async function getAllShopServices(): Promise<ShopService[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_services')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    const services = (data || []) as ShopService[];
    
    // Charger les prix pour chaque service
    for (const service of services) {
      service.prices = await getServicePrices(service.id);
    }
    
    return services;
  } catch (error) {
    return [];
  }
}

export async function getAllShopAccounts(): Promise<ShopAccount[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_accounts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return (data || []) as ShopAccount[];
  } catch (error) {
    return [];
  }
}

export async function getAllShopReviews(): Promise<ShopReview[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_reviews')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('[getAllShopReviews] Supabase error:', error);
      console.error('[getAllShopReviews] Error details:', JSON.stringify(error, null, 2));
      return [];
    }
        
    return (data || []) as ShopReview[];
  } catch (error) {
    console.error('[getAllShopReviews] Exception:', error);
    return [];
  }
}

export async function getUserShopReview(
  userId: string,
  productType: string,
  productId: string
): Promise<ShopReview | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_reviews')
      .select('*')
      .eq('user_id', userId)
      .eq('product_type', productType)
      .eq('product_id', productId)
      .maybeSingle();
    
    if (error) return null;
    return data as ShopReview | null;
  } catch (error) {
    return null;
  }
}

export async function createShopCheat(cheat: Omit<ShopCheat, 'id' | 'created_at' | 'updated_at' | 'prices'>): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_cheats')
      .insert({
        slug: cheat.slug,
        name: cheat.name,
        description: cheat.description,
        game: cheat.game,
        platform: cheat.platform,
        status: cheat.status,
        image: cheat.image,
        requires_spoofer: cheat.requires_spoofer,
        requires_chat: cheat.requires_chat,
        is_active: cheat.is_active,
        created_by: cheat.created_by || null,
      })
      .select('id')
      .single();
    
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    throw error;
  }
}

export async function updateShopCheat(id: string, cheat: Partial<Omit<ShopCheat, 'id' | 'created_at' | 'updated_at' | 'prices'>>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_cheats')
      .update({
        ...cheat,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function deleteShopCheat(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Récupérer le cheat avant suppression pour avoir l'image
    const { data: cheat, error: fetchError } = await supabase
      .from('shop_cheats')
      .select('image')
      .eq('id', id)
      .single();
    
    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 = no rows returned, on continue quand même
      throw fetchError;
    }
    
    // Supprimer tous les prix associés au cheat
    await deleteAllCheatPrices(id);
    
    // Supprimer l'image du storage si elle existe
    if (cheat?.image && cheat.image.startsWith('shop-cheats/')) {
      try {
        const { error: deleteImageError } = await supabase.storage
          .from(SUPABASE_FILES_BUCKET)
          .remove([cheat.image]);
        
        if (deleteImageError) {
          console.error('Erreur lors de la suppression de l\'image:', deleteImageError);
          // On continue quand même car la suppression du cheat est plus importante
        }
      } catch (imageError) {
        console.error('Erreur lors de la suppression de l\'image:', imageError);
        // On continue quand même
      }
    }
    
    // Supprimer le cheat
    const { error } = await supabase
      .from('shop_cheats')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS PRIX CHEATS =====

export async function getCheatPrices(cheatId: string): Promise<CheatPrice[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cheat_prices')
      .select('*')
      .eq('cheat_id', cheatId)
      .eq('is_active', true)
      .order('duration_days', { ascending: true });
    
    if (error) return [];
    return (data || []) as CheatPrice[];
  } catch (error) {
    console.error('Error in getCheatPrices:', error);
    return [];
  }
}

export async function getAllCheatPrices(cheatId: string): Promise<CheatPrice[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cheat_prices')
      .select('*')
      .eq('cheat_id', cheatId)
      .order('duration_days', { ascending: true });
    
    if (error) return [];
    return (data || []) as CheatPrice[];
  } catch (error) {
    console.error('Error in getAllCheatPrices:', error);
    return [];
  }
}

export async function createCheatPrice(price: Omit<CheatPrice, 'id' | 'created_at'>): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cheat_prices')
      .insert(price)
      .select('id')
      .single();
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    console.error('Error in createCheatPrice:', error);
    throw error;
  }
}

export async function updateCheatPrice(id: string, price: Partial<Omit<CheatPrice, 'id' | 'created_at'>>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('cheat_prices')
      .update(price)
      .eq('id', id);
    if (error) throw error;
  } catch (error) {
    console.error('Error in updateCheatPrice:', error);
    throw error;
  }
}

export async function deleteCheatPrice(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('cheat_prices')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (error) {
    console.error('Error in deleteCheatPrice:', error);
    throw error;
  }
}

export async function deleteAllCheatPrices(cheatId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('cheat_prices')
      .delete()
      .eq('cheat_id', cheatId);
    if (error) throw error;
  } catch (error) {
    console.error('Error in deleteAllCheatPrices:', error);
    throw error;
  }
}

export async function createShopService(service: Omit<ShopService, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_services')
      .insert({
        slug: service.slug,
        name: service.name,
        description: service.description,
        image: service.image,
        platform: service.platform,
        game: service.game,
        is_active: service.is_active,
        delivery_type: service.delivery_type,
        estimated_delivery_minutes: service.estimated_delivery_minutes,
        requires_chat: service.requires_chat,
        created_by: service.created_by || null,
      })
      .select('id')
      .single();
    
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    throw error;
  }
}

export async function updateShopService(id: string, service: Partial<ShopService>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_services')
      .update({
        ...service,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function deleteShopService(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Récupérer le service avant suppression pour avoir l'image
    const { data: service, error: fetchError } = await supabase
      .from('shop_services')
      .select('image')
      .eq('id', id)
      .single();
    
    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 = no rows returned, on continue quand même
      throw fetchError;
    }
    
    // Supprimer tous les prix associés au service
    await deleteAllServicePrices(id);
    
    // Supprimer l'image du storage si elle existe
    if (service?.image && service.image.startsWith('shop-services/')) {
      try {
        const { error: deleteImageError } = await supabase.storage
          .from(SUPABASE_FILES_BUCKET)
          .remove([service.image]);
        
        if (deleteImageError) {
          console.error('Erreur lors de la suppression de l\'image:', deleteImageError);
          // On continue quand même car la suppression du service est plus importante
        }
      } catch (imageError) {
        console.error('Erreur lors de la suppression de l\'image:', imageError);
        // On continue quand même
      }
    }
    
    // Supprimer le service
    const { error } = await supabase
      .from('shop_services')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS PRIX SERVICES =====

export async function getServicePrices(serviceId: string): Promise<ServicePrice[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('service_prices')
      .select('*')
      .eq('service_id', serviceId)
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    
    if (error) return [];
    return (data || []) as ServicePrice[];
  } catch (error) {
    console.error('Error in getServicePrices:', error);
    return [];
  }
}

export async function getAllServicePrices(serviceId: string): Promise<ServicePrice[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('service_prices')
      .select('*')
      .eq('service_id', serviceId)
      .order('created_at', { ascending: true });
    
    if (error) return [];
    return (data || []) as ServicePrice[];
  } catch (error) {
    console.error('Error in getAllServicePrices:', error);
    return [];
  }
}

export async function createServicePrice(price: Omit<ServicePrice, 'id' | 'created_at'>): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('service_prices')
      .insert(price)
      .select('id')
      .single();
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    console.error('Error in createServicePrice:', error);
    throw error;
  }
}

export async function updateServicePrice(id: string, price: Partial<Omit<ServicePrice, 'id' | 'created_at'>>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('service_prices')
      .update(price)
      .eq('id', id);
    if (error) throw error;
  } catch (error) {
    console.error('Error in updateServicePrice:', error);
    throw error;
  }
}

export async function deleteServicePrice(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('service_prices')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (error) {
    console.error('Error in deleteServicePrice:', error);
    throw error;
  }
}

export async function deleteAllServicePrices(serviceId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('service_prices')
      .delete()
      .eq('service_id', serviceId);
    if (error) throw error;
  } catch (error) {
    console.error('Error in deleteAllServicePrices:', error);
    throw error;
  }
}


export async function createShopAccount(account: Omit<ShopAccount, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_accounts')
      .insert({
        slug: account.slug,
        name: account.name,
        description: account.description,
        image: account.image,
        games: account.games,
        region: account.region,
        login: account.login,
        email: account.email,
        password: account.password,
        two_fa: account.two_fa,
        level: account.level,
        is_ranked: account.is_ranked,
        last_activity: account.last_activity,
        price: account.price,
        currency: account.currency,
        requires_chat: account.requires_chat,
        created_by: account.created_by || null,
      })
      .select('id')
      .single();
    
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    throw error;
  }
}

export async function updateShopAccount(id: string, account: Partial<ShopAccount>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_accounts')
      .update({
        ...account,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function deleteShopAccount(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    
    // Récupérer le compte avant suppression pour avoir l'image
    const { data: account, error: fetchError } = await supabase
      .from('shop_accounts')
      .select('image')
      .eq('id', id)
      .single();
    
    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 = no rows returned, on continue quand même
      throw fetchError;
    }
    
    // Supprimer l'image du storage si elle existe
    if (account?.image && account.image.startsWith('shop-accounts/')) {
      try {
        const { error: deleteImageError } = await supabase.storage
          .from(SUPABASE_FILES_BUCKET)
          .remove([account.image]);
        
        if (deleteImageError) {
          console.error('Erreur lors de la suppression de l\'image:', deleteImageError);
          // On continue quand même car la suppression du compte est plus importante
        }
      } catch (imageError) {
        console.error('Erreur lors de la suppression de l\'image:', imageError);
        // On continue quand même
      }
    }
    
    // Supprimer le compte
    const { error } = await supabase
      .from('shop_accounts')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function addShopReview(review: Omit<ShopReview, 'id' | 'created_at'>): Promise<ShopReview> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_reviews')
      .insert({
        product_type: review.product_type,
        product_id: review.product_id,
        user_id: review.user_id,
        rating: review.rating,
        comment: review.comment || null,
        is_visible: review.is_visible ?? false,
        image: review.image || null,
      })
      .select()
      .single();
    
    if (error) throw error;
    return data as ShopReview;
  } catch (error) {
    throw error;
  }
}

export async function updateShopReview(id: string, review: Partial<ShopReview>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_reviews')
      .update(review)
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function deleteShopReview(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_reviews')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

// ===== FONCTIONS PRIX COMPTES =====

export async function getAccountPrices(accountId: string): Promise<ServicePrice[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_account_prices')
      .select('*')
      .eq('account_id', accountId)
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    
    if (error) return [];
    return (data || []) as ServicePrice[];
  } catch (error) {
    return [];
  }
}

export async function getAllAccountPrices(accountId: string): Promise<ServicePrice[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_account_prices')
      .select('*')
      .eq('account_id', accountId)
      .order('created_at', { ascending: true });
    
    if (error) return [];
    return (data || []) as ServicePrice[];
  } catch (error) {
    return [];
  }
}

export async function createAccountPrice(price: { account_id: string; label: string; price: number; currency: string; is_active: boolean }): Promise<string> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_account_prices')
      .insert({
        account_id: price.account_id,
        label: price.label,
        price: price.price,
        currency: price.currency,
        is_active: price.is_active,
      })
      .select('id')
      .single();
    
    if (error || !data) throw error;
    return data.id;
  } catch (error) {
    throw error;
  }
}

export async function updateAccountPrice(id: string, price: Partial<Omit<ServicePrice, 'id' | 'created_at'>>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const updateData: any = {};
    
    if (price.label !== undefined) updateData.label = price.label;
    if (price.price !== undefined) updateData.price = price.price;
    if (price.currency !== undefined) updateData.currency = price.currency;
    if (price.is_active !== undefined) updateData.is_active = price.is_active;
    
    const { error } = await supabase
      .from('shop_account_prices')
      .update(updateData)
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}

export async function deleteAccountPrice(id: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('shop_account_prices')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    throw error;
  }
}
