import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { addUserToBlacklist, removeUserFromBlacklist, getUserFromBlacklist, getUserSpecialStatus } from '@/lib/database';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    // Vérifier que l'utilisateur est admin
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { action, userId, reason } = await request.json();

    if (!action || !userId) {
      return NextResponse.json({ error: 'Missing required fields: action, userId' }, { status: 400 });
    }

    const adminId = session.user.id;

    switch (action) {
      case 'add':
        await addUserToBlacklist(userId, reason, adminId);
        return NextResponse.json({ 
          success: true, 
          message: `User ${userId} added to blacklist`,
          reason: reason || 'No reason provided',
          addedBy: adminId
        });

      case 'remove':
        await removeUserFromBlacklist(userId);
        return NextResponse.json({ 
          success: true, 
          message: `User ${userId} removed from blacklist`
        });

      case 'check':
        const isBlacklisted = await getUserFromBlacklist(userId);
        const userStatus = await getUserSpecialStatus(userId);
        return NextResponse.json({ 
          success: true, 
          userId,
          isBlacklisted,
          status: userStatus
        });

      default:
        return NextResponse.json({ error: 'Invalid action. Use: add, remove, or check' }, { status: 400 });
    }

  } catch (error) {
    console.error('Blacklist API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Vérifier que l'utilisateur est admin
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 });
    }

    const isBlacklisted = await getUserFromBlacklist(userId);
    const userStatus = await getUserSpecialStatus(userId);
    return NextResponse.json({ 
      success: true, 
      userId,
      isBlacklisted,
      status: userStatus
    });

  } catch (error) {
    console.error('Blacklist API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
