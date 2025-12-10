import { NextRequest, NextResponse } from 'next/server';
import { getSpecialUsers, addOrUpdateSpecialUser, removeSpecialUser } from '@/lib/database';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const users = await getSpecialUsers();
    return NextResponse.json({ users });
  } catch (error) {
    console.error('Error fetching special users:', error);
    return NextResponse.json({ error: 'Failed to fetch special users' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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

    await addOrUpdateSpecialUser({
      discord_id: sanitizedDiscordId,
      status,
      reason: sanitizedReason,
      added_by: session.user.id
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: status === 'black' ? SecurityActions.BLACKLIST_ADD : SecurityActions.BLACKLIST_REMOVE,
      discord_id: session.user.id,
      extra: { target_discord_id: sanitizedDiscordId, reason: sanitizedReason }
    }, request);

    return NextResponse.json({ success: true, message: 'User added/updated successfully' });
  } catch (error) {
    console.error('Error adding/updating special user:', error);
    return NextResponse.json(
      { error: 'Failed to add/update user' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error removing special user:', error);
    return NextResponse.json(
      { error: 'Failed to remove user' },
      { status: 500 }
    );
  }
}