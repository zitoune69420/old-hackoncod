import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { getSupabaseClient } from '@/lib/supabase';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { basename } from 'path';

// Durée très courte pour les liens VIP (2 minutes) pour éviter la réutilisation
const VIP_SIGNED_URL_DURATION = 60 * 2; // 2 minutes

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Vérifier si l'utilisateur a les permissions VIP
    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole(DISCORD_ROLES.ADMIN),
      hasRole(DISCORD_ROLES.VIP),
      hasRole(DISCORD_ROLES.PARTNER)
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json(
        { error: 'VIP access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const link = searchParams.get('link');

    if (!link) {
      return NextResponse.json(
        { error: 'File link is required' },
        { status: 400 }
      );
    }

    // Sanitizer le lien pour éviter path traversal et injection
    // On garde le chemin complet mais on nettoie les caractères dangereux
    const sanitizedLink = link
      .replace(/\.\./g, '') // Supprimer les tentatives de path traversal
      .replace(/^\/+/, '') // Supprimer les slashes en début
      .trim();

    if (!sanitizedLink || sanitizedLink.length === 0) {
      return NextResponse.json(
        { error: 'Invalid file link' },
        { status: 400 }
      );
    } 

    // Générer une URL signée pour le téléchargement avec durée très courte
    // IMPORTANT: L'URL est générée à chaque requête, pas de cache
    // Chaque URL signée est unique et expire après 2 minutes
    const supabase = getSupabaseClient();
    const BUCKET_NAME = "mods";
    
    // Générer l'URL signée avec durée très courte (2 minutes)
    // Cette URL est unique, expire rapidement et ne peut être réutilisée
    // L'URL est générée à chaque clic, pas de cache côté client
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(sanitizedLink, VIP_SIGNED_URL_DURATION);

    if (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to generate download URL:', error.message);
      }
      return NextResponse.json(
        { error: 'Failed to generate download URL' },
        { status: 500 }
      );
    }

    if (!data?.signedUrl) {
      return NextResponse.json(
        { error: 'Failed to generate download URL' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      url: data.signedUrl,
      source: 'supabase_storage',
      bucket: BUCKET_NAME,
      expiresIn: VIP_SIGNED_URL_DURATION
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to generate download URL:', error.message);
    }
    return NextResponse.json(
      { error: 'Failed to generate download URL' },
      { status: 500 }
    );
  }
}

