import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-utils';
import { getOrderById } from '@/lib/database-shop';
import { getSupabaseClient } from '@/lib/supabase';
import { requireCsrfToken } from '@/lib/csrf';

export async function DELETE(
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
    const order = await getOrderById(orderId);
    
    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    const supabase = getSupabaseClient();
    const errors: string[] = [];

    // 1. Supprimer les messages du ticket
    const { error: messagesError } = await supabase
      .from('shop_ticket_messages')
      .delete()
      .eq('order_id', orderId);

    if (messagesError) {
      console.error('Erreur lors de la suppression des messages:', messagesError);
      errors.push(`Erreur suppression messages: ${messagesError.message}`);
    } else {
      console.log(`Messages supprimés pour le ticket ${orderId}`);
    }

    // 2. Supprimer les lectures du ticket
    const { error: readsError } = await supabase
      .from('shop_ticket_reads')
      .delete()
      .eq('order_id', orderId);

    if (readsError) {
      console.error('Erreur lors de la suppression des lectures:', readsError);
      errors.push(`Erreur suppression lectures: ${readsError.message}`);
    } else {
      console.log(`Lectures supprimées pour le ticket ${orderId}`);
    }

    // 3. Supprimer les reviews associées à cette commande (si elles existent)
    // Note: Les reviews peuvent être liées via product_id et product_type
    // On vérifie d'abord si la table existe et si elle a une relation avec orders
    try {
      const { error: reviewsError } = await supabase
        .from('shop_reviews')
        .delete()
        .eq('product_id', order.product_id)
        .eq('product_type', order.product_type);

      if (reviewsError) {
        // Si la table n'existe pas ou n'a pas de relation, on ignore l'erreur
        console.warn('Avertissement lors de la suppression des reviews (peut être normal):', reviewsError);
      } else {
        console.log(`Reviews supprimées pour le produit ${order.product_id}`);
      }
    } catch (reviewsErr) {
      // Ignorer si la table n'existe pas ou n'a pas de relation avec orders
      console.warn('Impossible de supprimer les reviews (peut être normal):', reviewsErr);
    }

    // 4. Supprimer la commande elle-même (en dernier)
    const { error: orderError } = await supabase
      .from('shop_orders')
      .delete()
      .eq('id', orderId);

    if (orderError) {
      console.error('Erreur lors de la suppression de la commande:', orderError);
      errors.push(`Erreur suppression commande: ${orderError.message}`);
      throw orderError;
    } else {
      console.log(`Commande ${orderId} supprimée avec succès`);
    }

    // Si des erreurs mineures se sont produites mais que la commande est supprimée, on retourne un succès avec avertissement
    if (errors.length > 0) {
      console.warn('Suppression partielle réussie avec des erreurs mineures:', errors);
      return NextResponse.json({ 
        success: true, 
        warnings: errors,
        message: 'Ticket supprimé, mais certaines données associées n\'ont pas pu être supprimées'
      });
    }

    return NextResponse.json({ 
      success: true,
      message: 'Ticket et toutes les données associées supprimés avec succès'
    });
  } catch (error: any) {
    console.error('Erreur lors de la suppression du ticket:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la suppression' },
      { status: 500 }
    );
  }
}

