import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { getOrderById, createTicketMessage, getTicketMessages, updateOrderStatus } from '@/lib/database-shop';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { requireCsrfToken } from '@/lib/csrf';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  // Vérifier le token CSRF
  const csrfCheck = await requireCsrfToken(request);
  if (!csrfCheck.valid) {
    return NextResponse.json(
      { error: csrfCheck.error || 'Token CSRF invalide' },
      { status: 403 }
    );
  }

  try {
    const { orderId } = await params;
    
    // Valider le format de l'orderId (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(orderId)) {
      return NextResponse.json(
        { error: 'Format de commande invalide' },
        { status: 400 }
      );
    }
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur est admin ou partenaire
    const [isAdmin, isPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.PARTNER)
    ]);

    const order = await getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    // Vérifier les permissions : utilisateur qui a créé le ticket, admin ou partenaire
    const canAccess = order.user_id === userId || isAdmin || isPartner;
    
    if (!canAccess) {
      return NextResponse.json(
        { error: 'Accès refusé' },
        { status: 403 }
      );
    }

    // Vérifier que la commande est payée ou plus
    if (!['paid', 'in_progress', 'waiting_client', 'completed'].includes(order.status)) {
      return NextResponse.json(
        { error: 'Cette commande doit être payée pour accéder au chat' },
        { status: 400 }
      );
    }

    // Empêcher l'envoi de messages si le ticket est archivé (sauf pour les admins/partners)
    if (order.archived && !isAdmin && !isPartner) {
      return NextResponse.json(
        { error: 'Impossible d\'envoyer un message : ce ticket est archivé' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { content, type } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Le contenu du message est requis' },
        { status: 400 }
      );
    }

    // Valider la longueur du message (max 10000 caractères)
    const trimmedContent = content.trim();
    if (trimmedContent.length > 10000) {
      return NextResponse.json(
        { error: 'Le message est trop long (maximum 10000 caractères)' },
        { status: 400 }
      );
    }

    if (trimmedContent.length === 0) {
      return NextResponse.json(
        { error: 'Le contenu du message ne peut pas être vide' },
        { status: 400 }
      );
    }

    // Déterminer le type de message selon l'utilisateur
    // IMPORTANT: Les clients ne peuvent PAS créer des messages system/admin
    let messageType: 'system' | 'client' | 'staff' | 'admin' = 'client';
    if (isAdmin) {
      messageType = 'admin';
      // Les admins peuvent spécifier un type, mais pas 'system' (réservé au système)
      if (type && type !== 'system' && ['client', 'staff', 'admin'].includes(type)) {
        messageType = type as 'client' | 'staff' | 'admin';
      }
    } else if (isPartner) {
      messageType = 'staff';
      // Les partenaires peuvent spécifier 'client' ou 'staff', mais pas 'admin' ou 'system'
      if (type && ['client', 'staff'].includes(type)) {
        messageType = type as 'client' | 'staff';
      }
    }
    // Les clients ne peuvent créer que des messages de type 'client' (ignorer le type fourni)

    const messageId = await createTicketMessage(
      orderId,
      messageType,
      trimmedContent,
      userId
    );

    // Récupérer le message créé
    const supabase = (await import('@/lib/supabase')).getSupabaseClient();
    const { data: message } = await supabase
      .from('shop_ticket_messages')
      .select('*')
      .eq('id', messageId)
      .single();

    return NextResponse.json({ message });
  } catch (error: any) {
    console.error('Erreur lors de l\'envoi du message:', error);
    // Ne pas exposer les détails de l'erreur en production
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Erreur lors de l\'envoi du message'
      : error.message || 'Erreur lors de l\'envoi du message';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const { orderId } = await params;
    
    // Valider le format de l'orderId (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(orderId)) {
      return NextResponse.json(
        { error: 'Format de commande invalide' },
        { status: 400 }
      );
    }
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur est admin ou partenaire
    const [isAdmin, isPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.PARTNER)
    ]);

    const order = await getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    // Vérifier les permissions : utilisateur qui a créé le ticket, admin ou partenaire
    const canAccess = order.user_id === userId || isAdmin || isPartner;
    
    if (!canAccess) {
      return NextResponse.json(
        { error: 'Accès refusé' },
        { status: 403 }
      );
    }

    // Récupérer les messages du ticket
    const messages = await getTicketMessages(orderId);

    return NextResponse.json({ messages });
  } catch (error: any) {
    console.error('Erreur lors de la récupération des messages:', error);
    // Ne pas exposer les détails de l'erreur en production
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Erreur lors de la récupération des messages'
      : error.message || 'Erreur lors de la récupération des messages';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

