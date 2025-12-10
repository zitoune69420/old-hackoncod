import { NextRequest, NextResponse } from 'next/server';
import { getSecurityLogs } from '@/lib/database';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET(request: NextRequest) {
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
    const pageParam = searchParams.get('page');
    const pageSizeParam = searchParams.get('pageSize');
    const discord_id = searchParams.get('discord_id') || undefined;
    const action_type = searchParams.get('action_type') || undefined;

    // Validation et sanitization
    const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1;
    const pageSize = pageSizeParam ? Math.min(Math.max(1, parseInt(pageSizeParam, 10)), 100) : 20;

    if (isNaN(page) || isNaN(pageSize)) {
      return NextResponse.json({ error: 'Invalid pagination parameters' }, { status: 400 });
    }

    // Validation Discord ID si fourni
    if (discord_id && !/^\d{17,19}$/.test(discord_id)) {
      return NextResponse.json({ error: 'Invalid discord_id format' }, { status: 400 });
    }

    const filters = {
      ...(discord_id && { discord_id }),
      ...(action_type && { action_type })
    };

    const result = await getSecurityLogs(page, pageSize, filters);
    
    return NextResponse.json({
      logs: result.logs,
      total: result.total,
      page,
      pageSize
    });
  } catch (error) {
    console.error('Error fetching logs:', error);
    return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
  }
}
