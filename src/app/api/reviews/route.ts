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

    const { user_name, message, note, date_created } = await request.json();

    if (!user_name || !user_name.trim()) {
      return NextResponse.json({ error: 'User name is required' }, { status: 400 });
    }

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (typeof note !== 'number' || note < 1 || note > 5) {
      return NextResponse.json({ error: 'Note must be between 1 and 5' }, { status: 400 });
    }

    if (!date_created) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }

    // Valider que la date est valide
    const reviewDate = new Date(date_created);
    if (isNaN(reviewDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    // Limiter la longueur des champs
    if (user_name.length > 100) {
      return NextResponse.json({ error: 'User name is too long (max 100 characters)' }, { status: 400 });
    }

    if (message.length > 1000) {
      return NextResponse.json({ error: 'Message is too long (max 1000 characters)' }, { status: 400 });
    }

    // Sanitization supplémentaire : supprimer les caractères de contrôle et normaliser
    const sanitizedUserName = user_name.trim().replace(/[\x00-\x1F\x7F]/g, '');
    const sanitizedMessage = message.trim().replace(/[\x00-\x1F\x7F]/g, '');
    
    if (!sanitizedUserName || sanitizedUserName.length === 0) {
      return NextResponse.json({ error: 'Invalid user name' }, { status: 400 });
    }
    
    if (!sanitizedMessage || sanitizedMessage.length === 0) {
      return NextResponse.json({ error: 'Invalid message' }, { status: 400 });
    }

    console.log('📝 [API Reviews] Ajout d\'un review');
    console.log('👤 [API Reviews] User:', user_name);
    console.log('⭐ [API Reviews] Note:', note);
    console.log('📅 [API Reviews] Date:', reviewDate.toISOString());

    const supabase = getSupabaseClient();
    console.log('🔌 [API Reviews] Client Supabase créé');

    const { error } = await supabase
      .from('avis')
      .insert({
        user_name: sanitizedUserName,
        message: sanitizedMessage,
        note: Math.round(note),
        date_created: reviewDate.toISOString()
      });

    if (error) {
      console.error('❌ [API Reviews] Erreur Supabase:', error.message || 'Unknown error');
      // Ne pas logger les détails complets en production
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ [API Reviews] Détails (dev only):', JSON.stringify(error, null, 2));
      }
      return NextResponse.json(
        { error: 'Failed to add review' },
        { status: 500 }
      );
    }

    console.log('✅ [API Reviews] Review ajouté avec succès');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('💥 [API Reviews] Erreur générale:', error instanceof Error ? error.message : 'Unknown error');
    // Ne pas logger la stack trace en production
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('💥 [API Reviews] Stack (dev only):', error.stack);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
