import { NextRequest, NextResponse } from 'next/server';
import { getCsrfToken } from '@/lib/csrf';
import { auth } from '@/auth';

/**
 * Route pour obtenir le token CSRF
 * Accessible uniquement aux utilisateurs authentifiés
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    const token = await getCsrfToken();
    
    return NextResponse.json({ 
      csrfToken: token 
    });
  } catch (error) {
    console.error('💥 [API CSRF Token] Erreur:', error);
    return NextResponse.json(
      { error: 'Failed to generate CSRF token' },
      { status: 500 }
    );
  }
}

