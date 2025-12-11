import { NextRequest, NextResponse } from 'next/server';
import { basename } from 'path';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur a les permissions VIP (ou plus)
    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.VIP),
      hasRole(DISCORD_ROLES.PARTNER),
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json(
        { error: 'VIP access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing file ID' }, { status: 400 });
    }

    const sanitizedId = basename(id).replace(/[^a-zA-Z0-9._-]/g, '');
    if (sanitizedId !== id) {
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .createSignedUrl(sanitizedId, 60 * 10); // 10 minutes pour VIP

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    console.error('Error');
    return NextResponse.json(
      { error: 'Failed to generate VIP download URL' },
      { status: 500 }
    );
  }
}


