import { NextRequest, NextResponse } from 'next/server';
import { getCheatsByGame } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const game = searchParams.get('game');

    if (!game) {
      return NextResponse.json(
        { error: 'Game parameter is required' },
        { status: 400 }
      );
    }

    const cheats = await getCheatsByGame(game);
    return NextResponse.json({ cheats });
  } catch (error) {
    console.error('Error fetching cheats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cheats' },
      { status: 500 }
    );
  }
}
