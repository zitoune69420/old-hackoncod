import { NextRequest, NextResponse } from 'next/server';
import { getUserFromBlacklist } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 });
    }

    const isBlacklisted = await getUserFromBlacklist(userId);
    
    return NextResponse.json({ 
      isBlacklisted,
      userId
    });

  } catch (error) {
    console.error('Blacklist check API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
