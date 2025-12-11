import { NextRequest, NextResponse } from 'next/server';
import { basename } from 'path';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

// Endpoint public : génère un lien signé de courte durée pour un fichier
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing file ID' }, { status: 400 });
    }

    const sanitizedId = basename(id).replace(/[^a-zA-Z0-9._-]/g, '');
    if (sanitizedId !== id) {
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .createSignedUrl(sanitizedId, 60 * 5); // 5 minutes

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    console.error('Error');
    return NextResponse.json({ error: 'Failed to resolve file URL' }, { status: 500 });
  }
}


