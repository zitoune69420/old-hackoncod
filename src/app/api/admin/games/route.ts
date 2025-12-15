import { NextRequest, NextResponse } from 'next/server';
import { getAllGames, addGame, updateGame, deleteGame } from '@/lib/database';
import { Game } from '@/types/game';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const games = await getAllGames();
    return NextResponse.json({ games });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch games:', error.message);
    }
    return NextResponse.json({ error: 'Failed to fetch games' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const gameData: Omit<Game, 'id' | 'created_at' | 'updated_at'> = await request.json();
    
    // Validation des champs requis
    if (!gameData.title || !gameData.title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Validation des URLs
    const urlFields = ['steam_link', 'download_link', 'client_link', 'img'];
    for (const field of urlFields) {
      const url = (gameData as any)[field];
      if (url && url.trim()) {
        try {
          new URL(url);
        } catch {
          return NextResponse.json({ error: `Invalid URL format for ${field}` }, { status: 400 });
        }
      }
    }

    await addGame(gameData);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.GAME_ADD,
      discord_id: session.user.id,
      extra: { game_title: gameData.title }
    }, request);

    return NextResponse.json({ message: 'Game added successfully' }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to add game:', error.message);
    }
    return NextResponse.json({ error: 'Failed to add game' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id, ...gameData }: { id: number } & Omit<Game, 'id' | 'created_at' | 'updated_at'> = await request.json();
    
    if (!id || isNaN(Number(id)) || Number(id) <= 0) {
      return NextResponse.json({ error: 'Valid game ID is required' }, { status: 400 });
    }

    if (!gameData.title || !gameData.title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Validation des URLs
    const urlFields = ['steam_link', 'download_link', 'client_link', 'img'];
    for (const field of urlFields) {
      const url = (gameData as any)[field];
      if (url && url.trim()) {
        try {
          new URL(url);
        } catch {
          return NextResponse.json({ error: `Invalid URL format for ${field}` }, { status: 400 });
        }
      }
    }

    await updateGame(Number(id), gameData);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.GAME_EDIT,
      discord_id: session.user.id,
      extra: { game_id: id, game_title: gameData.title }
    }, request);

    return NextResponse.json({ message: 'Game updated successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to update game:', error.message);
    }
    return NextResponse.json({ error: 'Failed to update game' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(Number(id)) || Number(id) <= 0) {
      return NextResponse.json({ error: 'Valid game ID is required' }, { status: 400 });
    }

    await deleteGame(Number(id));

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.GAME_DELETE,
      discord_id: session.user.id,
      extra: { game_id: id }
    }, request);

    return NextResponse.json({ message: 'Game deleted successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to delete game:', error.message);
    }
    return NextResponse.json({ error: 'Failed to delete game' }, { status: 500 });
  }
}
