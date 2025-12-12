import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

// Route temporaire pour lister les fichiers (sans auth pour debug)
// À supprimer en production ou ajouter une auth
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();

    const { data: list, error: listError } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .list('', { 
        limit: 1000,
        sortBy: { column: 'name', order: 'asc' }
      });

    if (listError) {
      return NextResponse.json({ 
        error: 'Failed to list files',
        details: listError,
        bucket: SUPABASE_FILES_BUCKET
      }, { status: 500 });
    }

    // Filtrer les dossiers (qui se terminent par /)
    const files = (list || []).filter((item) => !item.name.endsWith('/'));

    return NextResponse.json({ 
      bucket: SUPABASE_FILES_BUCKET,
      totalFiles: files.length,
      rawListCount: list?.length || 0,
      files: files.map(f => ({
        name: f.name,
        size: f.metadata?.size || 0,
        created: f.created_at,
        updated: f.updated_at
      })),
      // Afficher aussi les dossiers pour debug
      folders: (list || []).filter((item) => item.name.endsWith('/')).map(f => f.name),
      // Afficher les 10 premiers noms pour debug
      first10Names: files.slice(0, 10).map(f => f.name)
    });
  } catch (error) {
    console.error('Error listing files:', error);
    return NextResponse.json({ 
      error: 'Failed to list files',
      details: error instanceof Error ? error.message : 'Unknown error',
      bucket: SUPABASE_FILES_BUCKET
    }, { status: 500 });
  }
}

