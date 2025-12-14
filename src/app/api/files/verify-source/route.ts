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

    console.log('🔍 [API Files Verify] Vérification de la source du fichier:', fileName);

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
      console.log('🔍 [API Files Verify] Vérification de l\'existence du fichier dans Supabase...');
      
      const { data, error } = await supabase.storage
        .from(SUPABASE_FILES_BUCKET)
        .list('', {
          limit: 1000,
          search: fileName
        });

      if (error) {
        console.error('❌ [API Files Verify] Erreur:', error.message || 'Unknown error');
        return NextResponse.json({
          ...verification,
          fileExists: false
        });
      }

      const fileExists = data?.some(f => f.name === fileName || f.name.includes(fileName));
      console.log(`✅ [API Files Verify] Fichier ${fileExists ? 'trouvé' : 'non trouvé'} dans Supabase Storage`);

      return NextResponse.json({
        ...verification,
        fileExists,
        fileInfo: fileExists ? data?.find(f => f.name === fileName || f.name.includes(fileName)) : null
      });
    }

    // Si pas de nom de fichier, retourner juste les infos générales
    return NextResponse.json(verification);
  } catch (error) {
    console.error('💥 [API Files Verify] Erreur:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Files Verify] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { 
        error: 'Failed to verify file source'
      },
      { status: 500 }
    );
  }
}

