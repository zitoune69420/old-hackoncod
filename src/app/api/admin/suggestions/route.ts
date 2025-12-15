import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { getAllSuggestions, getArchivedSuggestions, archiveSuggestion } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get('archived') === 'true';
    
    const suggestions = includeArchived 
      ? await getArchivedSuggestions()
      : await getAllSuggestions(false);

    return NextResponse.json({ 
      success: true,
      suggestions 
    });

  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch suggestions:', error.message);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const body = await request.json();
    const { id, action } = body;

    if (!id || !action) {
      return NextResponse.json(
        { error: 'ID and action are required' },
        { status: 400 }
      );
    }

    const suggestionId = parseInt(String(id), 10);
    if (isNaN(suggestionId) || suggestionId <= 0) {
      return NextResponse.json(
        { error: 'Invalid suggestion ID' },
        { status: 400 }
      );
    }

    if (action === 'archive') {
      await archiveSuggestion(suggestionId);
      return NextResponse.json({ 
        success: true,
        message: 'Suggestion archived successfully'
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );

  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to archive suggestion:', error.message);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

