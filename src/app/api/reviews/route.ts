import { NextRequest, NextResponse } from 'next/server';
import { addReview } from '@/lib/database';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { user_name, message, note, date_created } = await request.json();

    if (!user_name || !user_name.trim()) {
      return NextResponse.json({ error: 'User name is required' }, { status: 400 });
    }

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (typeof note !== 'number' || note < 1 || note > 5) {
      return NextResponse.json({ error: 'Note must be between 1 and 5' }, { status: 400 });
    }

    if (!date_created) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }

    // Valider que la date est valide
    const reviewDate = new Date(date_created);
    if (isNaN(reviewDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    // Limiter la longueur des champs
    if (user_name.length > 100) {
      return NextResponse.json({ error: 'User name is too long (max 100 characters)' }, { status: 400 });
    }

    if (message.length > 1000) {
      return NextResponse.json({ error: 'Message is too long (max 1000 characters)' }, { status: 400 });
    }

    await addReview({
      user_name: user_name.trim(),
      message: message.trim(),
      note: Math.round(note), // S'assurer que c'est un entier
      date_created: reviewDate
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error adding review:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
