import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { query } from '@/lib/database';
import { DISCORD_ROLES } from '@/lib/config/roles';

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
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.VIP),
      hasRole(DISCORD_ROLES.PARTNER)
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json(
        { error: 'VIP access required' },
        { status: 403 }
      );
    }

    // Récupérer tous les cheats VIP (requête sécurisée avec paramètres)
    const vipCheats = await query(
      'SELECT * FROM cheats WHERE vip = ? ORDER BY id DESC',
      [1]
    );

    return NextResponse.json({ cheats: vipCheats });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch VIP cheats:', error.message);
    }
    return NextResponse.json(
      { error: 'Failed to fetch VIP cheats' },
      { status: 500 }
    );
  }
}
