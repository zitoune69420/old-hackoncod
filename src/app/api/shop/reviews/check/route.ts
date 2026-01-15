import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const productType = searchParams.get('product_type');
    const productId = searchParams.get('product_id');
    const userId = searchParams.get('user_id');

    if (!productType || !productId || !userId) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    // Vérifier que l'utilisateur demande pour lui-même
    if (userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('shop_reviews')
      .select('id')
      .eq('product_type', productType)
      .eq('product_id', productId)
      .eq('user_id', userId)
      .maybeSingle();
    
    if (error) {
      console.error('Error checking review:', error);
      return NextResponse.json({ hasReview: false });
    }

    return NextResponse.json({ hasReview: !!data });
  } catch (error: any) {
    console.error('Error checking review:', error);
    return NextResponse.json({ hasReview: false });
  }
}
