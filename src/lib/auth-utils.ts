import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { DISCORD_ROLES } from '@/lib/config/roles';
import { NextRequest, NextResponse } from 'next/server';
import { requireCsrfToken } from '@/lib/csrf';

/**
 * Vérifie que l'utilisateur est authentifié et a les droits admin
 * Retourne null si l'utilisateur est admin, sinon retourne une réponse d'erreur
 */
export async function requireAdmin(request: NextRequest): Promise<NextResponse | null> {
  try {
    // Vérifier le token CSRF pour les méthodes mutantes
    const method = request.method;
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
      const csrfCheck = await requireCsrfToken(request);
      if (!csrfCheck.valid) {
        console.log('❌ [Auth Utils] Token CSRF invalide');
        return NextResponse.json(
          { error: csrfCheck.error || 'CSRF token validation failed' },
          { status: 403 }
        );
      }
    }
    
    const session = await auth();
    
    if (!session?.user?.id) {
      console.log('❌ [Auth Utils] Utilisateur non authentifié');
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const isAdmin = await hasRole(DISCORD_ROLES.ADMIN);
    
    if (!isAdmin) {
      console.log(`❌ [Auth Utils] Accès refusé - Utilisateur ${session.user.id} n'est pas admin`);
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    console.log(`✅ [Auth Utils] Accès admin autorisé pour ${session.user.id}`);
    return null; // null signifie que l'utilisateur est admin
  } catch (error) {
    console.error('💥 [Auth Utils] Erreur lors de la vérification admin:', error);
    return NextResponse.json(
      { error: 'Failed to verify admin access' },
      { status: 500 }
    );
  }
}

/**
 * Vérifie que l'utilisateur est authentifié
 * Retourne null si l'utilisateur est authentifié, sinon retourne une réponse d'erreur
 */
export async function requireAuth(request: NextRequest): Promise<NextResponse | null> {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      console.log('❌ [Auth Utils] Utilisateur non authentifié');
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    return null; // null signifie que l'utilisateur est authentifié
  } catch (error) {
    console.error('💥 [Auth Utils] Erreur lors de la vérification auth:', error);
    return NextResponse.json(
      { error: 'Failed to verify authentication' },
      { status: 500 }
    );
  }
}

