import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';
import { requireCsrfToken } from '@/lib/csrf';
import { addDiscordRole, clearRoleCache } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { getReviewsPaginated } from '@/lib/database';

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 48;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(
      Math.max(1, parseInt(searchParams.get('limit') || String(DEFAULT_LIMIT), 10)),
      MAX_LIMIT
    );
    const offset = Math.max(0, parseInt(searchParams.get('offset') || '0', 10));

    const { data, hasMore } = await getReviewsPaginated(limit, offset);
    return NextResponse.json({ reviews: data, hasMore }, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la récupération des avis' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier le token CSRF
    const csrfCheck = await requireCsrfToken(request);
    if (!csrfCheck.valid) {
      return NextResponse.json(
        { error: csrfCheck.error || 'CSRF token validation failed' },
        { status: 403 }
      );
    }
    
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { message, note, image } = await request.json();

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (typeof note !== 'number' || note < 1 || note > 5) {
      return NextResponse.json({ error: 'Note must be between 1 and 5' }, { status: 400 });
    }

    // Validation optionnelle de l'image
    if (image && typeof image !== 'string') {
      return NextResponse.json({ error: 'Invalid image path' }, { status: 400 });
    }

    // Limiter la longueur des champs
    if (message.length > 1000) {
      return NextResponse.json({ error: 'Message is too long (max 1000 characters)' }, { status: 400 });
    }

    // Sanitization supplémentaire : supprimer les caractères de contrôle et normaliser
    const sanitizedMessage = message.trim().replace(/[\x00-\x1F\x7F]/g, '');
    
    if (!sanitizedMessage || sanitizedMessage.length === 0) {
      return NextResponse.json({ error: 'Invalid message' }, { status: 400 });
    }


    const supabase = getSupabaseClient();

    // Récupérer l'ID Discord depuis la session pour l'ajout du rôle
    // Note: user_id dans la table review attend un UUID, pas un Discord ID
    // On met donc user_id à null pour l'instant
    const discordUserId = session?.user?.id || null;

    const roundedNote = Math.round(note);
    
    const { data, error } = await supabase
      .from('review')
      .insert({
        user_id: null, // La table attend un UUID, pas un Discord ID
        message: sanitizedMessage,
        note: roundedNote,
        image: image && image.trim() ? image.trim() : null
      })
      .select();

    if (error) {
      // Logger l'erreur pour le débogage
      console.error('Supabase error when adding review:', {
        error: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
        discordUserId,
        messageLength: sanitizedMessage.length,
        note: roundedNote
      });
      
      // Retourner un message d'erreur plus informatif en développement
      const errorMessage = process.env.NODE_ENV === 'development' 
        ? `Failed to add review: ${error.message}` 
        : 'Failed to add review';
      
      return NextResponse.json(
        { error: errorMessage },
        { status: 500 }
      );
    }

    // Ajouter automatiquement le rôle Semi-VIP si la note est 4 ou 5
    let roleAdded = false;
    if (roundedNote >= 4 && discordUserId) {
      try {
        roleAdded = await addDiscordRole(discordUserId, DISCORD_ROLES.SEMI_VIP);
        if (roleAdded) {
          // Invalider le cache des rôles pour forcer la mise à jour de la sidebar
          clearRoleCache();
        }
        // Note: On ne retourne pas d'erreur si l'ajout du rôle échoue,
        // car la review a été créée avec succès
      } catch (roleError) {
        // Logger l'erreur mais ne pas faire échouer la requête
        console.error('Failed to add Semi-VIP role after review:', roleError);
      }
    }

    return NextResponse.json({ 
      success: true,
      roleAdded 
    });
  } catch (error) {
    // Ne pas logger la stack trace en production
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
