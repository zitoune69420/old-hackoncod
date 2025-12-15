import { NextRequest, NextResponse } from 'next/server';
import { getSecurityLogs } from '@/lib/database';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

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
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch logs:', error.message);
    }
    return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
  }
}
