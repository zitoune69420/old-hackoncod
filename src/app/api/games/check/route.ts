import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Authentification requise pour éviter la fuite d'information
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const gameTitle = searchParams.get('title');

    if (!gameTitle || !gameTitle.trim()) {
      return NextResponse.json(
        { error: 'Game title is required' },
        { status: 400 }
      );
    }

    // Limiter la longueur pour éviter les abus
    if (gameTitle.length > 255) {
      return NextResponse.json(
        { error: 'Game title is too long' },
        { status: 400 }
      );
    }

    // Check if game exists in database (case-insensitive)
    const supabase = getSupabaseClient();
    const { data: gameData, error } = await supabase
      .from('game')
      .select('id, title')
      .ilike('title', gameTitle.trim())
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }

    const exists = !!gameData;

    return NextResponse.json({
      exists,
      game: exists ? gameData : null
    });

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
