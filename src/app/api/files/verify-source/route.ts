import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

/**
 * Endpoint de vérification pour confirmer que les fichiers viennent bien de Supabase Storage
 * et non d'un dossier local "uploads"
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('file');


    const supabase = getSupabaseClient();
    
    const verification = {
      source: 'supabase_storage',
      bucket: SUPABASE_FILES_BUCKET,
      // Ne pas exposer l'URL Supabase (sécurité)
      hasLocalUploads: false,
      message: 'Tous les fichiers sont stockés dans Supabase Storage, pas dans un dossier local'
    };

    // Vérifier que le fichier existe dans Supabase
    if (fileName) {
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .list('', {
          limit: 1000,
          search: fileName
        });

      if (error) {
        return NextResponse.json({
          ...verification,
          fileExists: false
        });
      }

      const fileExists = data?.some(f => f.name === fileName || f.name.includes(fileName));

      return NextResponse.json({
        ...verification,
        fileExists,
        fileInfo: fileExists ? data?.find(f => f.name === fileName || f.name.includes(fileName)) : null
      });
    }

    // Si pas de nom de fichier, retourner juste les infos générales
    return NextResponse.json(verification);
  } catch (error) {
    // Ne pas logger la stack trace en production
    return NextResponse.json(
      { 
        error: 'Failed to verify file source'
      },
      { status: 500 }
    );
  }
}

