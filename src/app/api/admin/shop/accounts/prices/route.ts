import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { requireCsrfToken } from '@/lib/csrf';
import { createAccountPrice, getAllAccountPrices, updateAccountPrice, deleteAccountPrice } from '@/lib/database-shop';

export async function GET(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId');

    if (!accountId) {
      return NextResponse.json(
        { error: 'accountId requis' },
        { status: 400 }
      );
    }

    const prices = await getAllAccountPrices(accountId);
    return NextResponse.json({ prices });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des prix' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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
    const { accountId, prices } = body;

    if (!accountId || !prices || !Array.isArray(prices)) {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400 }
      );
    }

    const createdPrices = [];
    for (const price of prices) {
      if (!price.label || price.price === undefined) {
        continue; // Ignorer les prix invalides
      }
      const priceId = await createAccountPrice({
        account_id: accountId,
        label: price.label,
        price: price.price,
        currency: price.currency || 'EUR',
        is_active: true,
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
    const { accountId, prices } = body;

    if (!accountId || !prices || !Array.isArray(prices)) {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400 }
      );
    }

    // Récupérer les prix existants
    const existingPrices = await getAllAccountPrices(accountId);
    
    // Supprimer les prix qui ne sont plus dans la liste
    const newPriceIds = prices.map((p: any) => p.id).filter((id: string) => id);
    const pricesToDelete = existingPrices.filter(
      (ep) => !newPriceIds.includes(ep.id)
    );
    
    for (const priceToDelete of pricesToDelete) {
      await deleteAccountPrice(priceToDelete.id);
    }

    // Créer ou mettre à jour les prix
    for (const price of prices) {
      if (!price.label || price.price === undefined) {
        continue; // Ignorer les prix invalides
      }

      if (price.id) {
        // Mettre à jour
        await updateAccountPrice(price.id, {
          label: price.label,
          price: price.price,
          currency: price.currency || 'EUR',
          is_active: price.is_active !== undefined ? price.is_active : true,
        });
      } else {
        // Créer
        await createAccountPrice({
          account_id: accountId,
          label: price.label,
          price: price.price,
          currency: price.currency || 'EUR',
          is_active: true,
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

