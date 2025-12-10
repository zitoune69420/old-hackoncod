import { NextRequest, NextResponse } from 'next/server';
import { getAllReviews, updateReview, deleteReview } from '@/lib/database';
import { Review } from '@/types/review';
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

    const reviews = await getAllReviews();
    return NextResponse.json({ reviews });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id, ...reviewData }: { id: number } & Omit<Review, 'id' | 'date_created'> = await request.json();
    
    if (!id || isNaN(Number(id)) || Number(id) <= 0) {
      return NextResponse.json({ error: 'Valid review ID is required' }, { status: 400 });
    }

    // Validation des champs
    if (!reviewData.user_name || !reviewData.user_name.trim()) {
      return NextResponse.json({ error: 'User name is required' }, { status: 400 });
    }

    if (!reviewData.message || !reviewData.message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (typeof reviewData.note !== 'number' || reviewData.note < 1 || reviewData.note > 5) {
      return NextResponse.json({ error: 'Note must be between 1 and 5' }, { status: 400 });
    }

    await updateReview(Number(id), reviewData);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.REVIEW_EDIT,
      discord_id: session.user.id,
      extra: { review_id: id }
    }, request);

    return NextResponse.json({ message: 'Review updated successfully' });
  } catch (error) {
    console.error('Error updating review:', error);
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 });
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
    const id = searchParams.get('id');

    if (!id || isNaN(Number(id)) || Number(id) <= 0) {
      return NextResponse.json({ error: 'Valid review ID is required' }, { status: 400 });
    }

    await deleteReview(Number(id));

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.REVIEW_DELETE,
      discord_id: session.user.id,
      extra: { review_id: id }
    }, request);

    return NextResponse.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Error deleting review:', error);
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
