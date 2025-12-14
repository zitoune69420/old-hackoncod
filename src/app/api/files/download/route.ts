import { NextRequest, NextResponse } from 'next/server';
import { basename } from 'path';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

// Endpoint public : génère un lien signé de courte durée pour un fichier
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawId = searchParams.get('id');

    if (!rawId) {
      return NextResponse.json({ error: 'Missing file ID' }, { status: 400 });
    }

    // Décoder une éventuelle double-encodage (ex: %2520 -> %20 -> espace)
    let decodedId = rawId;
    try {
      // On essaie de décoder plusieurs fois tant qu'il reste des %
      // pour gérer les cas MXT%25201.1.2.zip -> MXT%201.1.2.zip -> MXT 1.1.2.zip
      for (let i = 0; i < 3 && decodedId.includes('%'); i++) {
        const next = decodeURIComponent(decodedId);
        if (next === decodedId) break;
        decodedId = next;
      }
    } catch {
      // On garde decodedId tel quel si le décodage échoue
    }

    // Extraire uniquement le nom de fichier et supprimer les caractères dangereux
    const baseName = basename(decodedId).replace(/[^a-zA-Z0-9._ -]/g, '');
    if (!baseName) {
      console.error('Invalid file ID after processing:', { rawId, decodedId, baseName });
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    console.log('Looking for file:', { rawId, decodedId, baseName, bucket: SUPABASE_FILES_BUCKET });
    console.log('📦 [API Files Download] Bucket Supabase:', SUPABASE_FILES_BUCKET);
    // Ne pas logger l'URL Supabase (sécurité)
    console.log('✅ [API Files Download] Source: Supabase Storage');

    const supabase = getSupabaseClient();

    // On liste les fichiers pour retrouver la vraie clé (nom exact dans le bucket)
    // Utiliser les mêmes options que getAllFiles pour être cohérent
    const { data: list, error: listError } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .list('', { 
        limit: 1000,
        sortBy: { column: 'name', order: 'asc' }
      });

    if (listError) {
      console.error('Error listing files from bucket:', SUPABASE_FILES_BUCKET, listError);
      // Si on ne peut pas lister (bucket privé), on essaie directement avec le nom de fichier
      console.log(`Attempting direct access with filename: "${baseName}"`);
      const storageKey = baseName;
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, 60 * 5);
      
      if (error || !data?.signedUrl) {
        console.error('Direct access failed:', error);
        console.error(`File "${baseName}" not found in bucket "${SUPABASE_FILES_BUCKET}". Make sure the file exists in Supabase Storage.`);
        return NextResponse.json({ 
          error: 'File not found',
          details: `File "${baseName}" not found in bucket "${SUPABASE_FILES_BUCKET}". Please verify the file exists in Supabase Storage.`,
          searchedName: baseName,
          bucket: SUPABASE_FILES_BUCKET
        }, { status: 404 });
      }
      
      console.log('Direct access succeeded:', data.signedUrl.substring(0, 50) + '...');
      return NextResponse.json({ url: data.signedUrl });
    }

    // Filtrer les dossiers (qui se terminent par /) comme dans getAllFiles
    const files = (list || []).filter((item) => !item.name.endsWith('/'));

    console.log(`Found ${files.length} files in bucket. Searching for: "${baseName}"`);

    // Si la liste est vide, on essaie quand même avec le nom de fichier directement
    if (files.length === 0) {
      console.log(`Bucket "${SUPABASE_FILES_BUCKET}" appears empty. Attempting direct access with filename: "${baseName}"`);
      const storageKey = baseName;
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, 60 * 5);
      
      if (error || !data?.signedUrl) {
        console.error('Direct access failed:', error);
        console.error(`File "${baseName}" not found in bucket "${SUPABASE_FILES_BUCKET}". Bucket appears empty.`);
        return NextResponse.json({ 
          error: 'File not found',
          details: `File "${baseName}" not found in bucket "${SUPABASE_FILES_BUCKET}". Bucket appears empty. Please upload files to Supabase Storage.`,
          searchedName: baseName,
          bucket: SUPABASE_FILES_BUCKET,
          bucketEmpty: true
        }, { status: 404 });
      }
      
      console.log('Direct access succeeded (empty bucket):', data.signedUrl.substring(0, 50) + '...');
      return NextResponse.json({ url: data.signedUrl });
    }

    console.log(`Found ${files.length} files in bucket. Searching for: "${baseName}"`);

    // Normaliser le baseName pour la comparaison (enlever les espaces multiples, etc.)
    const normalizedBaseName = baseName.toLowerCase().trim();

    // On cherche d'abord une correspondance exacte (insensible à la casse)
    // Sinon un fichier qui se termine par baseName (insensible à la casse)
    // Sinon un fichier qui contient baseName (insensible à la casse)
    const match = files.find((file) => file.name.toLowerCase() === normalizedBaseName)
      || files.find((file) => file.name.toLowerCase().endsWith(normalizedBaseName))
      || files.find((file) => file.name.toLowerCase().includes(normalizedBaseName));

    if (!match) {
      console.error(`File not found. Searched for: "${baseName}" (normalized: "${normalizedBaseName}"). Available files (first 10):`, files.map(f => f.name).slice(0, 10));
      // Dernière tentative : essayer directement avec le nom
      console.log(`Attempting direct access with filename: "${baseName}"`);
      const storageKey = baseName;
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .createSignedUrl(storageKey, 60 * 5);
      
      if (error || !data?.signedUrl) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }
      
      return NextResponse.json({ url: data.signedUrl });
    }

    const storageKey = match.name;

    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .createSignedUrl(storageKey, 60 * 5); // 5 minutes

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    console.log('✅ [API Files Download] Lien signé généré depuis Supabase Storage');
    console.log('✅ [API Files Download] Confirmation: Fichier vient de Supabase Storage, pas d\'un dossier local');
    return NextResponse.json({ 
      url: data.signedUrl,
      source: 'supabase_storage',
      bucket: SUPABASE_FILES_BUCKET,
      expiresIn: 300 // 5 minutes
    });
  } catch (error) {
    console.error('💥 [API Files Download] Erreur:', error);
    return NextResponse.json({ error: 'Failed to resolve file URL' }, { status: 500 });
  }
}


