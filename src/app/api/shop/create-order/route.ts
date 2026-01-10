import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { createOrder } from '@/lib/database-shop';
import { ProductType } from '@/types/shop';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { productId, productType, price, preOrderData } = body;

    if (!productId || !productType || !price) {
      return NextResponse.json(
        { error: 'Données manquantes' },
        { status: 400 }
      );
    }

    const orderId = await createOrder(
      userId,
      productId,
      productType as ProductType,
      price,
      preOrderData || {}
    );

    return NextResponse.json({ orderId });
  } catch (error: any) {
    console.error('Erreur lors de la création de la commande:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la création de la commande' },
      { status: 500 }
    );
  }
}

