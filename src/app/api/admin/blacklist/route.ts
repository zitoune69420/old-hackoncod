import { NextRequest, NextResponse } from 'next/server';
import { getSpecialUsers, addOrUpdateSpecialUser, removeSpecialUser } from '@/lib/database';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';
import { generateFingerprint, extractIP } from '@/lib/fingerprint';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    await auth(); // Vérification de l'authentification via requireAdmin

    const users = await getSpecialUsers();
    return NextResponse.json({ users });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json({ error: 'Failed to fetch special users' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { discord_id, status, reason } = body;

    if (!discord_id || !status) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Valider le format du Discord ID
    const discordIdRegex = /^\d{17,19}$/;
    if (!discordIdRegex.test(String(discord_id).trim())) {
      return NextResponse.json(
        { error: 'Invalid Discord ID format' },
        { status: 400 }
      );
    }

    if (!['black', 'white'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status. Must be "black" or "white"' },
        { status: 400 }
      );
    }

    // Limiter la longueur de la raison
    const sanitizedReason = reason && reason.trim().length > 500 
      ? reason.trim().substring(0, 500) 
      : reason?.trim() || null;

    const sanitizedDiscordId = String(discord_id).trim();

    // Capturer le fingerprint et l'IP pour le ban
    const fingerprint = await generateFingerprint(request.headers);
    const ip = extractIP(request.headers);

    await addOrUpdateSpecialUser({
      discord_id: sanitizedDiscordId,
      status,
      reason: sanitizedReason,
      added_by: session.user.id
    }, fingerprint, ip);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: status === 'black' ? SecurityActions.BLACKLIST_ADD : SecurityActions.BLACKLIST_REMOVE,
      discord_id: session.user.id,
      extra: { target_discord_id: sanitizedDiscordId, reason: sanitizedReason }
    }, request);

    return NextResponse.json({ success: true, message: 'User added/updated successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to add/update user' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const discord_id = searchParams.get('discord_id');

    if (!discord_id) {
      return NextResponse.json(
        { error: 'Missing discord_id parameter' },
        { status: 400 }
      );
    }

    // Valider le format du Discord ID
    const discordIdRegex = /^\d{17,19}$/;
    if (!discordIdRegex.test(discord_id.trim())) {
      return NextResponse.json(
        { error: 'Invalid Discord ID format' },
        { status: 400 }
      );
    }

    const sanitizedDiscordId = discord_id.trim();
    await removeSpecialUser(sanitizedDiscordId);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.BLACKLIST_REMOVE,
      discord_id: session.user.id,
      extra: { target_discord_id: sanitizedDiscordId }
    }, request);

    return NextResponse.json({ success: true, message: 'User removed successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to remove user' },
      { status: 500 }
    );
  }
}