import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { getOrderById, createTicketMessage, getTicketMessages, updateOrderStatus } from '@/lib/database-shop';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const { orderId } = await params;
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

    const body = await request.json();
    const { content, type } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Le contenu du message est requis' },
        { status: 400 }
      );
    }

    // Déterminer le type de message selon l'utilisateur
    let messageType: 'system' | 'client' | 'staff' | 'admin' = 'client';
    if (isAdmin) {
      messageType = 'admin';
    } else if (isPartner) {
      messageType = 'staff';
    } else if (type) {
      messageType = type as 'system' | 'client' | 'staff' | 'admin';
    }

    const messageId = await createTicketMessage(
      orderId,
      messageType,
      content.trim(),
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
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'envoi du message' },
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
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des messages' },
      { status: 500 }
    );
  }
}

