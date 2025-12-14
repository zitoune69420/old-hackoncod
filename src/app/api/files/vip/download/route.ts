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
      console.log('❌ [API Files VIP Download] Non authentifié');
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
      console.log('❌ [API Files VIP Download] Accès VIP requis');
      return NextResponse.json(
        { error: 'VIP access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const link = searchParams.get('link');

    if (!link) {
      console.log('❌ [API Files VIP Download] Lien manquant');
      return NextResponse.json(
        { error: 'File link is required' },
        { status: 400 }
      );
    }

    console.log('🔗 [API Files VIP Download] Génération de lien signé');
    console.log('⏱️ [API Files VIP Download] Durée:', VIP_SIGNED_URL_DURATION, 'secondes (2 minutes)');
    console.log('👤 [API Files VIP Download] Utilisateur:', session.user.id);
    // Ne pas logger le lien complet (sécurité)

    // Sanitizer le lien pour éviter path traversal
    const sanitizedLink = basename(link).replace(/[^a-zA-Z0-9._-]/g, '');

    // Générer une URL signée pour le téléchargement avec durée très courte
    const supabase = getSupabaseClient();
    const BUCKET_NAME = "mods";
    
    console.log('📦 [API Files VIP Download] Bucket Supabase:', BUCKET_NAME);
    console.log('🌐 [API Files VIP Download] Supabase URL:', process.env.SUPABASE_URL);
    console.log('✅ [API Files VIP Download] Source: Supabase Storage (pas de dossier local)');
    
    // Vérifier que le fichier existe bien dans le bucket Supabase
    console.log('🔍 [API Files VIP Download] Vérification de l\'existence du fichier dans Supabase...');
    const { data: fileInfo, error: checkError } = await supabase.storage
      .from(BUCKET_NAME)
      .list('', {
        limit: 1000,
        search: link
      });
    
    if (checkError) {
      console.warn('⚠️ [API Files VIP Download] Impossible de lister les fichiers, tentative directe:', checkError.message);
    } else {
      const fileExists = fileInfo?.some(f => f.name === link || f.name.includes(link));
      console.log(`📋 [API Files VIP Download] Fichier trouvé dans Supabase: ${fileExists ? '✅ Oui' : '❌ Non'}`);
      if (fileInfo && fileInfo.length > 0) {
        console.log('📋 [API Files VIP Download] Fichiers similaires trouvés:', fileInfo.slice(0, 5).map(f => f.name));
      }
    }
    
    const startTime = Date.now();
    console.log('🚀 [API Files VIP Download] Génération du lien signé depuis Supabase Storage...');
    
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(link, VIP_SIGNED_URL_DURATION);

    const endTime = Date.now();
    const duration = endTime - startTime;
    console.log(`⏱️ [API Files VIP Download] Génération en ${duration}ms`);

    if (error) {
      console.error('❌ [API Files VIP Download] Erreur Supabase:', error.message || 'Unknown error');
      // Ne pas logger les détails complets en production
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ [API Files VIP Download] Détails (dev only):', JSON.stringify(error, null, 2));
      }
      return NextResponse.json(
        { error: 'Failed to generate download URL' },
        { status: 500 }
      );
    }

    if (!data?.signedUrl) {
      console.error('❌ [API Files VIP Download] Pas d\'URL signée retournée');
      return NextResponse.json(
        { error: 'Failed to generate download URL' },
        { status: 500 }
      );
    }

    console.log('✅ [API Files VIP Download] Lien signé généré avec succès depuis Supabase Storage');
    console.log('🔗 [API Files VIP Download] URL (tronquée):', data.signedUrl.substring(0, 50) + '...');
    console.log('✅ [API Files VIP Download] Confirmation: Fichier vient de Supabase Storage, pas d\'un dossier local');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    return NextResponse.json({ 
      url: data.signedUrl,
      source: 'supabase_storage',
      bucket: BUCKET_NAME,
      expiresIn: VIP_SIGNED_URL_DURATION
    });
  } catch (error) {
    console.error('💥 [API Files VIP Download] Erreur générale:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Files VIP Download] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { error: 'Failed to generate download URL' },
      { status: 500 }
    );
  }
}

