import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { markTicketAsRead } from '@/lib/database-shop';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getOrderById } from '@/lib/database-shop';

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

    // Marquer le ticket comme lu
    await markTicketAsRead(orderId, userId, isAdmin || isPartner);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erreur lors du marquage du ticket comme lu:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors du marquage du ticket comme lu' },
      { status: 500 }
    );
  }
}

