import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { auth } from '@/auth';
import { getSupabaseClient } from '@/lib/supabase';
import { createTicketMessage } from '@/lib/database-shop';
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
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    const { orderId } = await params;
    
    // Valider le format de l'orderId (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(orderId)) {
      return NextResponse.json(
        { error: 'Format de commande invalide' },
        { status: 400 }
      );
    }
    const body = await request.json();
    const { language } = body;

    if (!language || !['french', 'english', 'other'].includes(language)) {
      return NextResponse.json(
        { error: 'Langue invalide' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    // Vérifier que la commande existe et appartient bien au client
    const { data: order, error: orderError } = await supabase
      .from('shop_orders')
      .select('user_id')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    // Vérifier que c'est bien le client qui fait la requête
    if (order.user_id !== userId) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403 }
      );
    }

    // Mettre à jour la langue
    const { error: updateError } = await supabase
      .from('shop_orders')
      .update({ language })
      .eq('id', orderId);

    if (updateError) {
      console.error('Erreur lors de la mise à jour de la langue:', updateError);
      return NextResponse.json(
        { error: 'Erreur lors de la mise à jour de la langue' },
        { status: 500 }
      );
    }

    // Créer un message système pour indiquer le changement de langue
    const languageNames: Record<string, string> = {
      french: 'Français',
      english: 'English',
      other: 'Autre'
    };
    
    const languageName = languageNames[language] || language;
    const systemMessage = `Langue définie sur ${languageName}`;
    
    try {
      await createTicketMessage(orderId, 'system', systemMessage);
    } catch (messageError) {
      // Si l'envoi du message système échoue, on continue quand même
      console.error('Erreur lors de l\'envoi du message système:', messageError);
    }

    return NextResponse.json({ success: true, language });
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la langue:', error);
    // Ne pas exposer les détails de l'erreur en production
    const errorMessage = process.env.NODE_ENV === 'production' 
      ? 'Erreur lors de la mise à jour de la langue'
      : error.message || 'Erreur lors de la mise à jour de la langue';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
