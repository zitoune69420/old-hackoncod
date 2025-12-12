import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

const ADMIN_ROLE_ID = '1182229673405599744';

// Route de debug pour lister tous les fichiers du bucket Supabase
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      console.log('Debug route: User is not admin', {
        userId: session.user.id,
        userEmail: session.user.email,
        adminRoleId: ADMIN_ROLE_ID
      });
      return NextResponse.json({ 
        error: 'Forbidden',
        debug: {
          userId: session.user.id,
          userEmail: session.user.email,
          adminRoleId: ADMIN_ROLE_ID
        }
      }, { status: 403 });
    }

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
        updated: f.updated_at,
        metadata: f.metadata
      })),
      // Afficher aussi les dossiers pour debug
      folders: (list || []).filter((item) => item.name.endsWith('/')).map(f => f.name)
    });
  } catch (error) {
    console.error('Error');
    return NextResponse.json({ 
      error: 'Failed to list files',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

