import { NextRequest, NextResponse } from 'next/server';
import { getAllShopReviews, addShopReview } from '@/lib/database-shop';
import { auth } from '@/auth';
import { requireCsrfToken } from '@/lib/csrf';
import { getSupabaseClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const reviews = await getAllShopReviews();
    // Filtrer uniquement les reviews visibles
    const visibleReviews = reviews.filter(review => review.is_visible);
    return NextResponse.json({ reviews: visibleReviews });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des avis' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier le token CSRF
    const csrfCheck = await requireCsrfToken(request);
    if (!csrfCheck.valid) {
      return NextResponse.json(
        { error: csrfCheck.error || 'CSRF token validation failed' },
        { status: 403 }
      );
    }
    
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { product_type, product_id, rating, comment, image } = await request.json();

    if (!product_type || !product_id) {
      return NextResponse.json({ error: 'product_type et product_id sont requis' }, { status: 400 });
    }

    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'La note doit être entre 1 et 5' }, { status: 400 });
    }

    // Validation optionnelle de l'image
    if (image && typeof image !== 'string') {
      return NextResponse.json({ error: 'Invalid image path' }, { status: 400 });
    }

    // Limiter la longueur du commentaire
    if (comment && comment.length > 1000) {
      return NextResponse.json({ error: 'Le commentaire est trop long (max 1000 caractères)' }, { status: 400 });
    }

    // Vérifier si l'utilisateur a déjà envoyé un avis pour ce produit
    const supabase = getSupabaseClient();
    const { data: existingReview } = await supabase
      .from('shop_reviews')
      .select('id')
      .eq('product_type', product_type)
      .eq('product_id', product_id)
      .eq('user_id', session.user.id)
      .maybeSingle();
    
    if (existingReview) {
      return NextResponse.json({ 
        error: 'Vous avez déjà envoyé un avis pour ce produit' 
      }, { status: 400 });
    }
    
    // Sanitization du commentaire
    const sanitizedComment = comment ? comment.trim().replace(/[\x00-\x1F\x7F]/g, '') : null;
    
    // Utiliser le Discord ID directement (user_id est maintenant de type texte)
    const review = await addShopReview({
      product_type,
      product_id,
      user_id: session.user.id, // Discord ID
      rating: Math.round(rating),
      comment: sanitizedComment || null,
      is_visible: true, // Par défaut, les avis sont visibles
      image: image && image.trim() ? image.trim() : null,
    });

    return NextResponse.json({ 
      success: true,
      review
    });
  } catch (error: any) {
    console.error('Error creating shop review:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la création de l\'avis' },
      { status: 500 }
    );
  }
}
