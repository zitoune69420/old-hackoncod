import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { getOrderById, updateOrderStatus } from '@/lib/database-shop';
import { requireCsrfToken } from '@/lib/csrf';

const SECOND_GUILD_ID = '1253266265200529458';
const CLIENT_ROLE_ID = '1257355407907885126';

/**
 * Ajoute un rôle Discord à un utilisateur sur un serveur spécifique
 * @returns Un objet avec success (booléen) et memberNotInGuild (booléen) indiquant si le membre n'est pas sur le serveur
 */
async function addDiscordRoleToUser(
  userId: string, 
  guildId: string, 
  roleId: string
): Promise<{ success: boolean; memberNotInGuild: boolean }> {
  try {
    if (!process.env.DISCORD_BOT_TOKEN) {
      console.error('DISCORD_BOT_TOKEN is not configured');
      return { success: false, memberNotInGuild: false };
    }

    // Ajouter le rôle via l'API Discord
    const response = await fetch(
      `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${roleId}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }
      
      // Vérifier si c'est une erreur "membre pas présent sur le serveur" (code 10007)
      if (response.status === 404 || errorData.code === 10007) {
        return { success: false, memberNotInGuild: true };
      }
      
      console.error(`Failed to add Discord role: ${response.status} - ${errorText}`);
      return { success: false, memberNotInGuild: false };
    }

    return { success: true, memberNotInGuild: false };
  } catch (error) {
    console.error('Error adding Discord role:', error);
    return { success: false, memberNotInGuild: false };
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authError = await requireAdminOrPartner(request);
  if (authError) return authError;

  // Vérifier le token CSRF
  const csrfCheck = await requireCsrfToken(request);
  if (!csrfCheck.valid) {
    return NextResponse.json(
      { error: csrfCheck.error || 'Token CSRF invalide' },
      { status: 403 }
    );
  }

  try {
    const { orderId } = await params;
    const order = await getOrderById(orderId);
    
    if (!order) {
      return NextResponse.json(
        { error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    // Vérifier que la commande n'est pas déjà terminée
    if (order.status === 'completed') {
      return NextResponse.json(
        { error: 'Cette commande est déjà terminée' },
        { status: 400 }
      );
    }

    // Ajouter le rôle client sur le deuxième serveur Discord
    const roleResult = await addDiscordRoleToUser(
      order.user_id,
      SECOND_GUILD_ID,
      CLIENT_ROLE_ID
    );

    // Mettre à jour le statut de la commande en "completed" (toujours, même si le rôle n'a pas pu être ajouté)
    await updateOrderStatus(orderId, 'completed');

    // Retourner le résultat avec l'information si le membre n'est pas sur le serveur
    return NextResponse.json({ 
      success: true,
      roleAdded: roleResult.success,
      memberNotInGuild: roleResult.memberNotInGuild || false
    });
  } catch (error: any) {
    console.error('Erreur lors de la confirmation de la vente:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la confirmation de la vente' },
      { status: 500 }
    );
  }
}

