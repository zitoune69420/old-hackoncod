import { NextRequest, NextResponse } from 'next/server';
import { getAllReviews, updateReview, deleteReview } from '@/lib/database';
import { Review } from '@/types/review';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const reviews = await getAllReviews();
    return NextResponse.json({ reviews });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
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

    const { id, ...reviewData }: { id: string } & Omit<Review, 'id' | 'created_at' | 'updated_at'> = await request.json();
    
    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return NextResponse.json({ error: 'Valid review ID (UUID) is required' }, { status: 400 });
    }

    // Validation des champs
    if (!reviewData.message || !reviewData.message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (typeof reviewData.note !== 'number' || reviewData.note < 1 || reviewData.note > 5) {
      return NextResponse.json({ error: 'Note must be between 1 and 5' }, { status: 400 });
    }

    // Validation optionnelle de l'image
    if (reviewData.image !== undefined && reviewData.image !== null && typeof reviewData.image !== 'string') {
      return NextResponse.json({ error: 'Invalid image path' }, { status: 400 });
    }

    await updateReview(id, reviewData);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.REVIEW_EDIT,
      discord_id: session.user.id,
      extra: { review_id: id }
    }, request);

    return NextResponse.json({ message: 'Review updated successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 });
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
    const id = searchParams.get('id');

    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return NextResponse.json({ error: 'Valid review ID (UUID) is required' }, { status: 400 });
    }

    await deleteReview(id);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.REVIEW_DELETE,
      discord_id: session.user.id,
      extra: { review_id: id }
    }, request);

    return NextResponse.json({ message: 'Review deleted successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
