import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';
import { requireCsrfToken } from '@/lib/csrf';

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

    const { message, note } = await request.json();

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (typeof note !== 'number' || note < 1 || note > 5) {
      return NextResponse.json({ error: 'Note must be between 1 and 5' }, { status: 400 });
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

    // Récupérer l'ID utilisateur depuis la session si disponible
    const userId = session?.user?.id || null;

    const { error } = await supabase
      .from('review')
      .insert({
        user_id: userId,
        message: sanitizedMessage,
        note: Math.round(note)
      });

    if (error) {
      // Ne pas logger les détails complets en production
      return NextResponse.json(
        { error: 'Failed to add review' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    // Ne pas logger la stack trace en production
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
