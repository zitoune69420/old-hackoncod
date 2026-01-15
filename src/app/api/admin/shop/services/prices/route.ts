import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { requireCsrfToken } from '@/lib/csrf';
import { createServicePrice, getAllServicePrices, updateServicePrice, deleteServicePrice } from '@/lib/database-shop';

export async function GET(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const serviceId = searchParams.get('serviceId');

    if (!serviceId) {
      return NextResponse.json(
        { error: 'serviceId requis' },
        { status: 400 }
      );
    }

    const prices = await getAllServicePrices(serviceId);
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
    const { serviceId, prices } = body;

    if (!serviceId || !prices || !Array.isArray(prices)) {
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
      const priceId = await createServicePrice({
        service_id: serviceId,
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
    const { serviceId, prices } = body;

    if (!serviceId || !prices || !Array.isArray(prices)) {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400 }
      );
    }

    // Récupérer les prix existants
    const existingPrices = await getAllServicePrices(serviceId);
    
    // Supprimer les prix qui ne sont plus dans la liste (par ID)
    const newPriceIds = prices.filter((p: any) => p.id).map((p: any) => p.id);
    const pricesToDelete = existingPrices.filter(
      (ep) => !newPriceIds.includes(ep.id)
    );
    
    for (const priceToDelete of pricesToDelete) {
      await deleteServicePrice(priceToDelete.id);
    }

    // Créer ou mettre à jour les prix
    for (const price of prices) {
      if (!price.label || price.price === undefined) {
        continue; // Ignorer les prix invalides
      }

      if (price.id) {
        // Mettre à jour un prix existant
        const existingPrice = existingPrices.find((ep) => ep.id === price.id);
        if (existingPrice) {
          await updateServicePrice(price.id, {
            label: price.label,
            price: price.price,
            currency: price.currency || 'EUR',
            is_active: price.is_active !== undefined ? price.is_active : true,
          });
        }
      } else {
        // Créer un nouveau prix
        await createServicePrice({
          service_id: serviceId,
          label: price.label,
          price: price.price,
          currency: price.currency || 'EUR',
          is_active: price.is_active !== undefined ? price.is_active : true,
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

