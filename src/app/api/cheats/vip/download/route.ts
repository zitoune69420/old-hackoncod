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
    const rawId = searchParams.get('id');

    if (!rawId) {
      return NextResponse.json({ error: 'Missing file ID' }, { status: 400 });
    }

    // Décoder une éventuelle double-encodage (ex: %2520 -> %20 -> espace)
    let decodedId = rawId;
    try {
      for (let i = 0; i < 3 && decodedId.includes('%'); i++) {
        const next = decodeURIComponent(decodedId);
        if (next === decodedId) break;
        decodedId = next;
      }
    } catch {
      // garder decodedId tel quel
    }

    const baseName = basename(decodedId).replace(/[^a-zA-Z0-9._ -]/g, '');
    if (!baseName) {
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    const { data: list, error: listError } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .list('', { 
        limit: 1000,
        sortBy: { column: 'name', order: 'asc' }
      });

    if (listError) {
      console.error('Error listing files from bucket:', SUPABASE_FILES_BUCKET, listError);
      // Si on ne peut pas lister (bucket privé), on essaie directement avec le nom de fichier
      console.log(`Attempting direct VIP access with filename: "${baseName}"`);
      const storageKey = baseName;
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, 60 * 10);
      
      if (error || !data?.signedUrl) {
        console.error('Direct VIP access failed:', error);
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }
      
      return NextResponse.json({ url: data.signedUrl });
    }

    // Filtrer les dossiers (qui se terminent par /)
    const files = (list || []).filter((item) => !item.name.endsWith('/'));

    // Si la liste est vide, on essaie quand même avec le nom de fichier directement
    if (files.length === 0) {
      console.log(`Bucket "${SUPABASE_FILES_BUCKET}" appears empty. Attempting direct VIP access with filename: "${baseName}"`);
      const storageKey = baseName;
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, 60 * 10);
      
      if (error || !data?.signedUrl) {
        console.error('Direct VIP access failed:', error);
        return NextResponse.json({ error: 'File not found or bucket is empty' }, { status: 404 });
      }
      
      return NextResponse.json({ url: data.signedUrl });
    }

    // Normaliser le baseName pour la comparaison
    const normalizedBaseName = baseName.toLowerCase().trim();
    
    const match = files.find((file) => file.name.toLowerCase() === normalizedBaseName)
      || files.find((file) => file.name.toLowerCase().endsWith(normalizedBaseName))
      || files.find((file) => file.name.toLowerCase().includes(normalizedBaseName));

    if (!match) {
      console.error(`VIP file not found. Searched for: "${baseName}" (normalized: "${normalizedBaseName}"). Available files (first 10):`, files.map(f => f.name).slice(0, 10));
      // Dernière tentative : essayer directement avec le nom
      console.log(`Attempting direct VIP access with filename: "${baseName}"`);
      const storageKey = baseName;
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, 60 * 10);
      
      if (error || !data?.signedUrl) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }
      
      return NextResponse.json({ url: data.signedUrl });
    }

    const storageKey = match.name;

    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .createSignedUrl(storageKey, 60 * 10); // 10 minutes pour VIP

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


