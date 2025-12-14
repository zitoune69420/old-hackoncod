import { NextRequest, NextResponse } from 'next/server';
import { basename } from 'path';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    console.log('🔗 [API Cheats VIP Download] Requête reçue');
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
      console.log('❌ [API Cheats VIP Download] ID manquant');
      return NextResponse.json({ error: 'Missing file ID' }, { status: 400 });
    }

    console.log('🔍 [API Cheats VIP Download] ID reçu:', rawId);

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
    
    console.log('📦 [API Cheats VIP Download] Bucket Supabase:', SUPABASE_FILES_BUCKET);
    // Ne pas logger l'URL Supabase (sécurité)
    console.log('✅ [API Cheats VIP Download] Source: Supabase Storage (pas de dossier local)');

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
      
      // Durée très courte pour VIP (2 minutes) pour éviter la réutilisation
      const VIP_SIGNED_URL_DURATION = 60 * 2; // 2 minutes
      console.log(`🔗 [API Cheats VIP Download] Génération lien signé (${VIP_SIGNED_URL_DURATION}s) pour: ${storageKey}`);
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, VIP_SIGNED_URL_DURATION);
      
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
      
      // Durée très courte pour VIP (2 minutes) pour éviter la réutilisation
      const VIP_SIGNED_URL_DURATION = 60 * 2; // 2 minutes
      console.log(`🔗 [API Cheats VIP Download] Génération lien signé (${VIP_SIGNED_URL_DURATION}s) pour: ${storageKey}`);
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, VIP_SIGNED_URL_DURATION);
      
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
      
      // Durée très courte pour VIP (2 minutes) pour éviter la réutilisation
      const VIP_SIGNED_URL_DURATION = 60 * 2; // 2 minutes
      console.log(`🔗 [API Cheats VIP Download] Génération lien signé (${VIP_SIGNED_URL_DURATION}s) pour: ${storageKey}`);
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, VIP_SIGNED_URL_DURATION);
      
      if (error || !data?.signedUrl) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }
      
      return NextResponse.json({ url: data.signedUrl });
    }

    const storageKey = match.name;

    // Durée très courte pour VIP (2 minutes) pour éviter la réutilisation
    const VIP_SIGNED_URL_DURATION = 60 * 2; // 2 minutes
    console.log(`🔗 [API Cheats VIP Download] Génération lien signé (${VIP_SIGNED_URL_DURATION}s) pour: ${storageKey}`);
    
    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .createSignedUrl(storageKey, VIP_SIGNED_URL_DURATION);

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    console.log('✅ [API Cheats VIP Download] Lien signé généré avec succès depuis Supabase Storage');
    console.log('🔗 [API Cheats VIP Download] URL (tronquée):', data.signedUrl.substring(0, 50) + '...');
    console.log('✅ [API Cheats VIP Download] Confirmation: Fichier vient de Supabase Storage, pas d\'un dossier local');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    return NextResponse.json({ 
      url: data.signedUrl,
      source: 'supabase_storage',
      bucket: SUPABASE_FILES_BUCKET,
      expiresIn: VIP_SIGNED_URL_DURATION
    });
  } catch (error) {
    console.error('💥 [API Cheats VIP Download] Erreur générale:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Cheats VIP Download] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { error: 'Failed to generate VIP download URL' },
      { status: 500 }
    );
  }
}


