import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getUserFromBlacklist, isFingerprintBanned, isIPBanned, addUserToBlacklist } from '@/lib/database';
import { isUserBannedInMemory, isUserBannedOnDiscord } from '@/lib/roles';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fingerprint, ip } = body;

    if (!fingerprint || !ip) {
      return NextResponse.json(
        { error: 'Missing fingerprint or IP' },
        { status: 400 }
      );
    }

    // Vérifier le fingerprint (PRIORITÉ 1 - fonctionne même sans session)
    const isFingerprintBlocked = await isFingerprintBanned(fingerprint);
    if (isFingerprintBlocked) {
      return NextResponse.json({ banned: true, reason: 'fingerprint' });
    }

    // Vérifier l'IP (PRIORITÉ 2 - fonctionne même sans session)
    if (ip !== 'unknown') {
      const isIPBlocked = await isIPBanned(ip);
      if (isIPBlocked) {
        return NextResponse.json({ banned: true, reason: 'ip' });
      }
    }

    // Vérifier la session et la blacklist Discord ID si connecté
    const session = await auth();
    if (session?.user?.id) {
      const userId = session.user.id;
      
      // Sauvegarder le fingerprint/IP de l'utilisateur pour tracking (pour ban futur)
      try {
        const { saveUserFingerprint, saveUserIP } = await import('@/lib/database');
        await saveUserFingerprint(userId, fingerprint);
        await saveUserIP(userId, ip);
      } catch (error) {
        // Ignorer les erreurs silencieusement
      }

      // Vérification ultra-rapide en mémoire
      if (isUserBannedInMemory(userId)) {
        return NextResponse.json({ banned: true, reason: 'memory' });
      }

      // Vérifier la blacklist en base de données
      const isBlacklisted = await getUserFromBlacklist(userId);
      if (isBlacklisted) {
        return NextResponse.json({ banned: true, reason: 'database' });
      }

      // Vérifier le ban Discord
      const isBannedOnDiscord = await isUserBannedOnDiscord(userId);
      if (isBannedOnDiscord) {
        // Ajouter à la blacklist automatiquement (avec fingerprint et IP)
        try {
          await addUserToBlacklist(
            userId,
            "User is banned on the main Discord guild",
            "discord-ban-check",
            fingerprint,
            ip
          );
        } catch (error) {
          // Si l'ajout échoue, bloquer quand même l'accès
          console.error('Failed to add Discord banned user to blacklist:', error);
        }
        return NextResponse.json({ banned: true, reason: 'discord' });
      }
    }

    return NextResponse.json({ banned: false });
  } catch (error) {
    console.error('Error checking ban status:', error);
    // En cas d'erreur, ne pas bloquer (mieux vaut laisser passer que bloquer par erreur)
    return NextResponse.json({ banned: false });
  }
}
