import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { getAllShopCheats, createShopCheat, updateShopCheat, deleteShopCheat } from '@/lib/database-shop';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const cheats = await getAllShopCheats();
    return NextResponse.json({ cheats });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des cheats' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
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
    const id = await createShopCheat({
      ...body,
      created_by: userId
    });
    return NextResponse.json({ id, success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la création du cheat' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { id, ...data } = body;
    await updateShopCheat(id, data);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la modification du cheat' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID requis' }, { status: 400 });
    }
    await deleteShopCheat(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la suppression du cheat' },
      { status: 500 }
    );
  }
}

