import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { requireCsrfToken } from '@/lib/csrf';
import { getAllShopReviews, addShopReview, updateShopReview, deleteShopReview } from '@/lib/database-shop';
import { ShopReview } from '@/types/shop';

export async function GET(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const reviews = await getAllShopReviews();
    return NextResponse.json({ reviews });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des avis' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  const csrfCheck = await requireCsrfToken(request);
  if (!csrfCheck.valid) {
    return NextResponse.json(
      { error: csrfCheck.error || 'Token CSRF invalide' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { product_type, product_id, user_id, rating, comment, is_visible, image } = body;

    if (!product_type || !product_id) {
      return NextResponse.json(
        { error: 'product_type et product_id sont requis' },
        { status: 400 }
      );
    }
    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'La note doit être entre 1 et 5' },
        { status: 400 }
      );
    }

    const review = await addShopReview({
      product_type: String(product_type),
      product_id: String(product_id),
      user_id: user_id ? String(user_id) : null,
      rating: Math.round(rating),
      comment: comment != null ? String(comment).trim() || null : null,
      is_visible: Boolean(is_visible ?? true),
      image: image != null ? String(image).trim() || null : null,
    });
    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'ajout de l\'avis' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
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
    const body = await request.json();
    const { id, ...data } = body;
    
    if (!id) {
      return NextResponse.json({ error: 'ID requis' }, { status: 400 });
    }

    // Validation des champs
    if (data.rating !== undefined && (typeof data.rating !== 'number' || data.rating < 1 || data.rating > 5)) {
      return NextResponse.json({ error: 'La note doit être entre 1 et 5' }, { status: 400 });
    }

    await updateShopReview(id, data);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la modification de l\'avis' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID requis' }, { status: 400 });
    }
    await deleteShopReview(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la suppression de l\'avis' },
      { status: 500 }
    );
  }
}
