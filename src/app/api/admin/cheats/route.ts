import { NextRequest, NextResponse } from 'next/server';
import { getAllCheats, addCheat, updateCheat, deleteCheat } from '@/lib/database';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

export async function GET(request: NextRequest) {
  try {
    console.log('📖 [API Admin Cheats] GET - Récupération de tous les cheats');
    
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const cheats = await getAllCheats();
    return NextResponse.json({ cheats });
  } catch (error) {
    console.error("Error");
    return NextResponse.json(
      { error: 'Failed to fetch cheats' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('📝 [API Admin Cheats] POST - Ajout d\'un cheat');
    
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
    const { name, mode, extension, platform, call_of_duty, crack, client, vip, link, statut } = body;

    if (!name || !mode || !extension || !platform || !call_of_duty || !link) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validation de l'URL
    try {
      new URL(link);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format for link' },
        { status: 400 }
      );
    }

    await addCheat({
      name,
      mode,
      extension,
      platform,
      call_of_duty,
      crack: crack || false,
      client: client || false,
      vip: vip || false,
      link,
      statut: statut || 'Working'
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_ADD,
      discord_id: session.user.id,
      extra: { cheat_name: name, game: call_of_duty }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat added successfully' });
  } catch (error) {
    console.error("Error");
    return NextResponse.json(
      { error: 'Failed to add cheat' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('✏️ [API Admin Cheats] PUT - Mise à jour d\'un cheat');
    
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
    const { id, name, mode, extension, platform, call_of_duty, crack, client, vip, link, statut } = body;

    if (!id || !name || !mode || !extension || !platform || !call_of_duty || !link) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const cheatId = parseInt(String(id), 10);
    if (isNaN(cheatId) || cheatId <= 0) {
      return NextResponse.json(
        { error: 'Invalid cheat ID' },
        { status: 400 }
      );
    }

    // Validation de l'URL
    try {
      new URL(link);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format for link' },
        { status: 400 }
      );
    }

    await updateCheat(cheatId, {
      name,
      mode,
      extension,
      platform,
      call_of_duty,
      crack: crack || false,
      client: client || false,
      vip: vip || false,
      link,
      statut: statut || 'Working'
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_EDIT,
      discord_id: session.user.id,
      extra: { cheat_id: id, cheat_name: name, game: call_of_duty }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat updated successfully' });
  } catch (error) {
    console.error("Error");
    return NextResponse.json(
      { error: 'Failed to update cheat' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log('🗑️ [API Admin Cheats] DELETE - Suppression d\'un cheat');
    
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
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Missing cheat ID' },
        { status: 400 }
      );
    }

    const cheatId = parseInt(id, 10);
    if (isNaN(cheatId) || cheatId <= 0) {
      return NextResponse.json(
        { error: 'Invalid cheat ID' },
        { status: 400 }
      );
    }

    await deleteCheat(cheatId);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_DELETE,
      discord_id: session.user.id,
      extra: { cheat_id: id }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat deleted successfully' });
  } catch (error) {
    console.error("Error");
    return NextResponse.json(
      { error: 'Failed to delete cheat' },
      { status: 500 }
    );
  }
}
