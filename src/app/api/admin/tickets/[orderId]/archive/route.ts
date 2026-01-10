import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-utils';
import { archiveTicket, getOrderById } from '@/lib/database-shop';
import { requireCsrfToken } from '@/lib/csrf';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authError = await requireAdmin(request);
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

    return NextResponse.json({ success: true, archived });
  } catch (error: any) {
    console.error('Erreur lors de l\'archivage du ticket:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'archivage' },
      { status: 500 }
    );
  }
}

