import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { auth } from '@/auth';
import { getOrderById, updateOrderUserInfo } from '@/lib/database-shop';
import { requireCsrfToken } from '@/lib/csrf';

export async function PATCH(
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

    const order = await getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    // Seul le client (propriétaire du ticket) peut modifier ses informations
    if (order.user_id !== userId) {
      return NextResponse.json(
        { error: 'Seul le client peut modifier ses informations' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { payment_method, sender_first_name, sender_last_name, sender_account } = body;

    // Valider que l'ID utilisateur correspond bien (double vérification)
    if (order.user_id !== userId) {
      console.error(`Tentative de modification par un utilisateur non autorisé. Order user_id: ${order.user_id}, Current user_id: ${userId}`);
      return NextResponse.json(
        { error: 'Accès refusé : vous n\'êtes pas autorisé à modifier ces informations' },
        { status: 403 }
      );
    }

    // Valider les données
    if (!payment_method?.trim() && !sender_first_name?.trim() && !sender_last_name?.trim() && !sender_account?.trim()) {
      return NextResponse.json(
        { error: 'Au moins un champ doit être renseigné' },
        { status: 400 }
      );
    }

    // Valider la méthode de paiement si fournie
    if (payment_method && !['PayPal', 'Revolut'].includes(payment_method)) {
      return NextResponse.json(
        { error: 'Méthode de paiement invalide' },
        { status: 400 }
      );
    }

    // Mettre à jour les informations
    await updateOrderUserInfo(orderId, {
      payment_method: payment_method?.trim() || undefined,
      sender_first_name: sender_first_name?.trim() || '',
      sender_last_name: sender_last_name?.trim() || '',
      sender_account: sender_account?.trim() || '',
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour des informations utilisateur:', error);
    // Ne pas exposer les détails de l'erreur en production
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Erreur lors de la mise à jour'
      : error.message || 'Erreur lors de la mise à jour';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

