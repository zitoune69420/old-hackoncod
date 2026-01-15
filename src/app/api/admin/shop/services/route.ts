import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { requireCsrfToken } from '@/lib/csrf';
import { getAllShopServices, createShopService, updateShopService, deleteShopService } from '@/lib/database-shop';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const services = await getAllShopServices();
    return NextResponse.json({ services });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des services' },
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
    const session = await auth();
    const userId = session?.user?.id;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = await createShopService({
      ...body,
      created_by: userId
    });
    return NextResponse.json({ id, success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la création du service' },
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
    await updateShopService(id, data);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la modification du service' },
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
    await deleteShopService(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la suppression du service' },
      { status: 500 }
    );
  }
}

