import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { getOrderById, updateOrderStatus, initializeTicket } from '@/lib/database-shop';
import { auth } from '@/auth';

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

    const order = await getOrderById(orderId);

    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    if (order.user_id !== userId) {
      return NextResponse.json(
        { error: 'Accès refusé' },
        { status: 403 }
      );
    }

    if (order.status !== 'waiting_payment') {
      return NextResponse.json(
        { error: 'Cette commande a déjà été traitée' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { paymentMethod, senderFirstName, senderLastName, senderAccount } = body;

    if (!paymentMethod || !senderFirstName || !senderLastName || !senderAccount) {
      return NextResponse.json(
        { error: 'Données de paiement incomplètes' },
        { status: 400 }
      );
    }

    // Simuler un paiement réussi - À remplacer par un vrai système de paiement
    const paymentIntentId = `pi_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    // Mettre à jour le statut de la commande avec les données de paiement
    await updateOrderStatus(orderId, 'paid', paymentIntentId, {
      payment_method: paymentMethod,
      sender_first_name: senderFirstName,
      sender_last_name: senderLastName,
      sender_account: senderAccount,
    });

    // Initialiser le ticket avec le message système
    await initializeTicket(orderId, order.pre_order_data || {});

    // TODO: Envoyer une notification au staff

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erreur lors du paiement:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors du paiement' },
      { status: 500 }
    );
  }
}

