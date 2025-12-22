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

    const supabase = getSupabaseClient();
    
    // Récupérer les fichiers depuis Supabase Storage
    const { data, error } = await supabase.storage
      .from(process.env.SUPABASE_BUCKET || 'uploads')
      .list('', {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      });

    if (error) {
      if (process.env.NODE_ENV === 'development') {
      }
      return NextResponse.json(
        { error: 'Failed to fetch files' },
        { status: 500 }
      );
    }

    // Transformer les données pour correspondre au format attendu
    const files = (data || [])
      .filter((item) => !item.name.endsWith('/'))
      .map((item) => ({
        id: item.name,
        name: item.name.replace(/^\d+-/, ''),
        link: item.name,
        extension: item.name.split('.').pop() || '',
        date_creation: item.created_at || new Date().toISOString()
      }));

    return NextResponse.json({ files });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    );
  }
}

