import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { getSupabaseClient } from '@/lib/supabase';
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

    // Vérifier si l'utilisateur a les permissions Semi-VIP
    const [isAdmin, isSemiVip, isVip, isPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.SEMI_VIP),
      hasRole(DISCORD_ROLES.VIP),
      hasRole(DISCORD_ROLES.PARTNER)
    ]);

    if (!isAdmin && !isSemiVip && !isVip && !isPartner) {
      return NextResponse.json(
        { error: 'Semi-VIP access required' },
        { status: 403 }
      );
    }

    // Récupérer tous les cheats Semi-VIP depuis Supabase
    const supabase = getSupabaseClient();
    const { data: semiVipCheats, error } = await supabase
      .from('cheat')
      .select('*')
      .eq('semi_vip', true)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch Semi-VIP cheats' },
        { status: 500 }
      );
    }

    return NextResponse.json({ cheats: semiVipCheats || [] });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to fetch Semi-VIP cheats' },
      { status: 500 }
    );
  }
}

