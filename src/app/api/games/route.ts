import { NextRequest, NextResponse } from 'next/server';
import { getGames } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const games = await getGames();
    return NextResponse.json({ games });
  } catch (error) {
    console.error('Error fetching games:', error);
    return NextResponse.json({ error: 'Failed to fetch games' }, { status: 500 });
  }
}
