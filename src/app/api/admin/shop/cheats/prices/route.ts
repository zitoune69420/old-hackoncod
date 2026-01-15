import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { createCheatPrice, getAllCheatPrices, updateCheatPrice, deleteCheatPrice } from '@/lib/database-shop';

export async function POST(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { cheatId, prices } = body;

    if (!cheatId || !prices || !Array.isArray(prices)) {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400 }
      );
    }

    const createdPrices = [];
    for (const price of prices) {
      const priceId = await createCheatPrice({
        cheat_id: cheatId,
        label: price.label,
        duration_days: price.duration_days,
        price: price.price,
        currency: price.currency || 'EUR',
        is_active: true,
        is_default: false,
      });
      createdPrices.push(priceId);
    }

    return NextResponse.json({ success: true, prices: createdPrices });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la création des prix' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { cheatId, prices } = body;

    if (!cheatId || !prices || !Array.isArray(prices)) {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400 }
      );
    }

    // Récupérer les prix existants
    const existingPrices = await getAllCheatPrices(cheatId);
    
    // Supprimer les prix qui ne sont plus dans la liste
    const newPriceKeys = prices.map((p: any) => `${p.duration_days || 'lifetime'}`);
    const pricesToDelete = existingPrices.filter(
      (ep) => !newPriceKeys.includes(`${ep.duration_days || 'lifetime'}`)
    );
    
    for (const priceToDelete of pricesToDelete) {
      await deleteCheatPrice(priceToDelete.id);
    }

    // Créer ou mettre à jour les prix
    for (const price of prices) {
      const existingPrice = existingPrices.find(
        (ep) => ep.duration_days === price.duration_days
      );

      if (existingPrice) {
        // Mettre à jour
        await updateCheatPrice(existingPrice.id, {
          label: price.label,
          price: price.price,
          currency: price.currency || 'EUR',
          is_active: price.is_active !== undefined ? price.is_active : true,
        });
      } else {
        // Créer
        await createCheatPrice({
          cheat_id: cheatId,
          label: price.label,
          duration_days: price.duration_days,
          price: price.price,
          currency: price.currency || 'EUR',
          is_active: price.is_active !== undefined ? price.is_active : true,
          is_default: false,
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la mise à jour des prix' },
      { status: 500 }
    );
  }
}

