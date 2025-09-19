import { NextRequest, NextResponse } from 'next/server';
import { getAllGames, addGame, updateGame, deleteGame } from '@/lib/database';
import { Game } from '@/types/game';

export async function GET() {
  try {
    const games = await getAllGames();
    return NextResponse.json({ games });
  } catch (error) {
    console.error('Error fetching games:', error);
    return NextResponse.json({ error: 'Failed to fetch games' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const gameData: Omit<Game, 'id' | 'created_at' | 'updated_at'> = await request.json();
    await addGame(gameData);
    return NextResponse.json({ message: 'Game added successfully' }, { status: 201 });
  } catch (error) {
    console.error('Error adding game:', error);
    return NextResponse.json({ error: 'Failed to add game' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...gameData }: { id: number } & Omit<Game, 'id' | 'created_at' | 'updated_at'> = await request.json();
    if (!id) {
      return NextResponse.json({ error: 'Game ID is required' }, { status: 400 });
    }
    await updateGame(id, gameData);
    return NextResponse.json({ message: 'Game updated successfully' });
  } catch (error) {
    console.error('Error updating game:', error);
    return NextResponse.json({ error: 'Failed to update game' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Game ID is required' }, { status: 400 });
    }

    await deleteGame(Number(id));
    return NextResponse.json({ message: 'Game deleted successfully' });
  } catch (error) {
    console.error('Error deleting game:', error);
    return NextResponse.json({ error: 'Failed to delete game' }, { status: 500 });
  }
}
