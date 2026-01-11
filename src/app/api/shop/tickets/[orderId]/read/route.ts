import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { markTicketAsRead } from '@/lib/database-shop';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getOrderById } from '@/lib/database-shop';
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

    // Marquer le ticket comme lu
    await markTicketAsRead(orderId, userId, isAdmin || isPartner);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erreur lors du marquage du ticket comme lu:', error);
    // Ne pas exposer les détails de l'erreur en production
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Erreur lors du marquage du ticket comme lu'
      : error.message || 'Erreur lors du marquage du ticket comme lu';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

