import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

// Route de debug pour lister tous les fichiers du bucket Supabase
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [API Admin Files Debug] GET - Liste des fichiers du bucket');
    
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const supabase = getSupabaseClient();

    const { data: list, error: listError } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .list('', { 
        limit: 1000,
        sortBy: { column: 'name', order: 'asc' }
      });

    if (listError) {
      console.error('❌ [API Admin Files Debug] Erreur Supabase:', listError.message || 'Unknown error');
      return NextResponse.json({ 
        error: 'Failed to list files',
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
        updated: f.updated_at,
        metadata: f.metadata
      })),
      // Afficher aussi les dossiers pour debug
      folders: (list || []).filter((item) => item.name.endsWith('/')).map(f => f.name)
    });
  } catch (error) {
    console.error('💥 [API Admin Files Debug] Erreur:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Admin Files Debug] Stack (dev only):', error.stack);
    }
    return NextResponse.json({ 
      error: 'Failed to list files'
    }, { status: 500 });
  }
}

