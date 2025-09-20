import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { query } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur a les permissions VIP
    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole('1182229673405599744'), // Admin
      hasRole('1410028698136084571'), // VIP
      hasRole('1315002620036775957')  // Partner
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json(
        { error: 'VIP access required' },
        { status: 403 }
      );
    }

    // Récupérer tous les cheats VIP
    const vipCheats = await query(
      'SELECT * FROM cheats WHERE vip = 1 ORDER BY id DESC'
    );

    return NextResponse.json({ cheats: vipCheats });
  } catch (error) {
    console.error('Error fetching VIP cheats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch VIP cheats' },
      { status: 500 }
    );
  }
}
