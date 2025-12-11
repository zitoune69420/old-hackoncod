import { NextRequest, NextResponse } from 'next/server';
import { getFileById } from '@/lib/database';
import { basename } from 'path';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    
    // Sanitizer l'ID pour éviter path traversal
    const sanitizedId = basename(id).replace(/[^a-zA-Z0-9._-]/g, '');
    if (sanitizedId !== id) {
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    const file = await getFileById(sanitizedId);
    
    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const supabase = getSupabaseClient();
    const { data, error } = supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .getPublicUrl(file.id);

    if (error || !data?.publicUrl) {
      console.error("Error");
      return NextResponse.json({ error: 'Failed to generate public URL' }, { status: 500 });
    }

    return NextResponse.json({ 
      id: file.id,
      name: file.name,
      size: file.size,
      type: file.type,
      url: data.publicUrl,
      createdAt: file.createdAt
    });
  } catch (error) {
    console.error("Error");
    return NextResponse.json({ error: 'Failed to fetch file' }, { status: 500 });
  }
}
