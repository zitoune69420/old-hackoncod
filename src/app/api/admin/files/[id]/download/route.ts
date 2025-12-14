import { NextRequest, NextResponse } from 'next/server';
import { getFileById } from '@/lib/database';
import { basename } from 'path';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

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
  const { data } = supabase.storage
    .from(SUPABASE_FILES_BUCKET)
    .getPublicUrl(file.id);

  if (!data?.publicUrl) {
    console.error("Error");
    return NextResponse.json({ error: 'Failed to generate file URL' }, { status: 500 });
  }

  // On redirige directement vers l'URL publique Supabase
  return NextResponse.redirect(data.publicUrl, { status: 302 });
  } catch (error) {
    console.error("Error");
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 });
  }
}
