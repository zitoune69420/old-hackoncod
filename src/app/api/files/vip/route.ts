import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { getSupabaseClient } from '@/lib/supabase';
import { DISCORD_ROLES } from '@/lib/config/roles';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      console.log('❌ [API Files VIP] Non authentifié');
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
      console.log('❌ [API Files VIP] Accès VIP requis');
      return NextResponse.json(
        { error: 'VIP access required' },
        { status: 403 }
      );
    }

    console.log('📖 [API Files VIP] Récupération des fichiers');
    console.log('👤 [API Files VIP] Utilisateur:', session.user.id);

    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('files')
      .select('*')
      .order('date_creation', { ascending: false });

    if (error) {
      console.error('❌ [API Files VIP] Erreur Supabase:', error.message || 'Unknown error');
      return NextResponse.json(
        { error: 'Failed to fetch files' },
        { status: 500 }
      );
    }

    console.log('✅ [API Files VIP] Fichiers récupérés:', data?.length || 0);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    return NextResponse.json({ files: data || [] });
  } catch (error) {
    console.error('💥 [API Files VIP] Erreur générale:', error instanceof Error ? error.message : 'Unknown error');
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Files VIP] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    );
  }
}

