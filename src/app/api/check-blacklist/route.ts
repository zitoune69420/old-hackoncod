import { NextRequest, NextResponse } from 'next/server';
import { getUserFromBlacklist } from '@/lib/database';
import { auth } from '@/auth';

// Fonction pour valider un Discord ID
function isValidDiscordId(id: string): boolean {
  // Discord IDs sont des strings de 17-19 chiffres
  return /^\d{17,19}$/.test(id);
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Seuls les utilisateurs authentifiés peuvent vérifier la blacklist
    // Et seulement pour leur propre ID ou si admin
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 });
    }

    // Valider le format du Discord ID
    if (!isValidDiscordId(userId)) {
      return NextResponse.json({ error: 'Invalid userId format' }, { status: 400 });
    }

    // Les utilisateurs ne peuvent vérifier que leur propre statut
    // Les admins peuvent vérifier n'importe quel ID (géré côté serveur si nécessaire)
    if (userId !== session.user.id) {
      // Pour l'instant, on permet seulement de vérifier son propre ID
      // Si besoin d'admin, ajouter hasRole check ici
      return NextResponse.json({ error: 'You can only check your own blacklist status' }, { status: 403 });
    }

    const isBlacklisted = await getUserFromBlacklist(userId);
    
    return NextResponse.json({ 
      isBlacklisted,
      userId
    });

  } catch (error) {
    console.error('Blacklist check API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
