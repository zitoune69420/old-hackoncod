import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';

const SIGNED_URL_DURATION = 60 * 60; // 1 heure en secondes

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path');

    if (!path || !path.trim()) {
      return NextResponse.json({ error: 'Chemin de l\'image requis' }, { status: 400 });
    }

    // Vérifier que le chemin est dans un dossier valide (shop-cheats, shop-services, shop-accounts ou shop-reviews)
    if (!path.startsWith('shop-cheats/') && !path.startsWith('shop-services/') && !path.startsWith('shop-accounts/') && !path.startsWith('shop-reviews/')) {
      return NextResponse.json({ error: 'Chemin d\'image invalide' }, { status: 400 });
    }

    // Générer l'URL signée
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .createSignedUrl(path, SIGNED_URL_DURATION);

    if (error) {
      console.error('Error creating signed URL:', error);
      return NextResponse.json({ error: 'Échec de la génération de l\'URL' }, { status: 500 });
    }

    if (!data?.signedUrl) {
      return NextResponse.json({ error: 'Échec de la génération de l\'URL' }, { status: 500 });
    }

    return NextResponse.json({ 
      url: data.signedUrl,
      expiresIn: SIGNED_URL_DURATION
    });
  } catch (error) {
    console.error('Error in shop images route:', error);
    return NextResponse.json({ error: 'Erreur lors de la génération de l\'URL' }, { status: 500 });
  }
}

