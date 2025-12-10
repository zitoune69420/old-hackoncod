import { NextRequest, NextResponse } from 'next/server';
import { getAllGames, addGame, updateGame, deleteGame } from '@/lib/database';
import { Game } from '@/types/game';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const games = await getAllGames();
    return NextResponse.json({ games });
  } catch (error) {
    console.error('Error fetching games:', error);
    return NextResponse.json({ error: 'Failed to fetch games' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error adding game:', error);
    return NextResponse.json({ error: 'Failed to add game' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error updating game:', error);
    return NextResponse.json({ error: 'Failed to update game' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error deleting game:', error);
    return NextResponse.json({ error: 'Failed to delete game' }, { status: 500 });
  }
}
