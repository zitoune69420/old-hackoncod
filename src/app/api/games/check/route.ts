import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const gameTitle = searchParams.get('title');

    if (!gameTitle) {
      return NextResponse.json(
        { error: 'Game title is required' },
        { status: 400 }
      );
    }

    // Check if game exists in database (case-insensitive, trim spaces)
    const [rows] = await db.execute(
      'SELECT id, title FROM games WHERE LOWER(TRIM(title)) = LOWER(TRIM(?))',
      [gameTitle]
    ) as [any[], any];

    const exists = Array.isArray(rows) && rows.length > 0;

    return NextResponse.json({
      exists,
      game: exists ? rows[0] : null
    });

  } catch (error) {
    console.error('Error checking game:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

