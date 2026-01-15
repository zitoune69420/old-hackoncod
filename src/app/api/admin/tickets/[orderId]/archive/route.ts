import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { archiveTicket, getOrderById, createTicketMessage } from '@/lib/database-shop';
import { requireCsrfToken } from '@/lib/csrf';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authError = await requireAdminOrPartner(request);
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
    const body = await request.json();
    const { archived } = body;

    if (typeof archived !== 'boolean') {
      return NextResponse.json(
        { error: 'Le paramètre archived doit être un booléen' },
        { status: 400 }
      );
    }

    const order = await getOrderById(orderId);
    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    await archiveTicket(orderId, archived);

    // Créer un message système pour indiquer l'archivage/désarchivage
    // Format spécial: [TICKET_ARCHIVED:true/false] qui sera traduit côté client
    const systemMessage = archived ? `[TICKET_ARCHIVED:true]` : `[TICKET_ARCHIVED:false]`;
    
    try {
      await createTicketMessage(orderId, 'system', systemMessage);
    } catch (messageError) {
      // Si l'envoi du message système échoue, on continue quand même
      console.error('Erreur lors de l\'envoi du message système:', messageError);
    }

    return NextResponse.json({ success: true, archived });
  } catch (error: any) {
    console.error('Erreur lors de l\'archivage du ticket:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'archivage' },
      { status: 500 }
    );
  }
}

