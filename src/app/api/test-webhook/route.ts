import { NextRequest, NextResponse } from "next/server";
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    // Seuls les admins peuvent tester le webhook
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!process.env.DISCORD_WEBHOOK_DATA) {
      return NextResponse.json({ 
        error: 'Variable d\'environnement DISCORD_WEBHOOK_DATA non définie' 
      }, { status: 500 });
    }

    console.log('🧪 Test du webhook Discord...');
    console.log('📋 URL:', process.env.DISCORD_WEBHOOK_DATA);

    const testData = {
      content: `🧪 **Test du webhook Discord**`,
      embeds: [
        {
          title: `🔧 Test de connexion`,
          description: `**Test effectué le ${new Date().toLocaleString('fr-FR')}**`,
          color: 0x00FF00,
          fields: [
            {
              name: "📋 **Informations de test**",
              value: `**Status:** ✅ Fonctionnel\n**Timestamp:** ${new Date().toISOString()}\n**Source:** API Test`,
              inline: false
            }
          ],
          footer: {
            text: `HackOnCod Test System • ${new Date().toISOString()}`,
          },
          timestamp: new Date().toISOString()
        }
      ]
    };

    const response = await fetch(process.env.DISCORD_WEBHOOK_DATA, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    if (response.ok) {
      const responseText = await response.text();
      console.log('✅ Test webhook réussi!');
      return NextResponse.json({ 
        success: true, 
        message: 'Webhook testé avec succès',
        response: responseText
      });
    } else {
      const errorText = await response.text();
      console.error('❌ Erreur test webhook:', response.status, errorText);
      return NextResponse.json({ 
        error: 'Erreur lors du test du webhook',
        status: response.status,
        details: errorText
      }, { status: 500 });
    }
  } catch (error) {
    console.error('💥 Erreur test webhook:', error);
    return NextResponse.json({ 
      error: 'Erreur lors du test du webhook',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    }, { status: 500 });
  }
}
