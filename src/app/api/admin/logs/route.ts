import { NextRequest, NextResponse } from 'next/server';
import { getSecurityLogs } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const discord_id = searchParams.get('discord_id') || undefined;
    const action_type = searchParams.get('action_type') || undefined;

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
