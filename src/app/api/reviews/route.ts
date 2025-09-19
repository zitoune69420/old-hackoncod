import { NextRequest, NextResponse } from 'next/server';
import { addReview } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    const { user_name, message, note, date_created } = await request.json();

    if (!user_name || !message || !note || !date_created) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await addReview({
      user_name,
      message,
      note,
      date_created: new Date(date_created)
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error adding review:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
