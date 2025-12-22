import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { getSupabaseClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    // Seuls les admins peuvent voir la liste complète des utilisateurs
    const isAdmin = await hasRole('1182229673405599744');
    
    if (!isAdmin) {
      return NextResponse.json({ error: "Seuls les administrateurs peuvent accéder à cette ressource" }, { status: 403 });
    }

    // Récupérer les utilisateurs disponibles depuis la table customer
    // Note: La table "members" n'existe pas dans la nouvelle structure
    // On utilise "customer" qui contient les utilisateurs avec discord
    const supabase = getSupabaseClient();
    const { data: customers, error } = await supabase
      .from('customer')
      .select('discord, user_id')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Erreur lors de la récupération des utilisateurs" },
        { status: 500 }
      );
    }

    // Pour l'instant, on retourne les customers avec leur discord_id
    // TODO: Si vous avez une table users avec plus d'infos, les joindre ici
    const availableUsers = (customers || []).map(customer => ({
      id: customer.discord || customer.user_id,
      name: customer.discord || 'Unknown',
      discord_info: {
        id: customer.discord || customer.user_id,
        username: customer.discord || 'Unknown',
        global_name: customer.discord || 'Unknown',
        avatar: undefined,
        discriminator: "0000",
        created_at: new Date().toISOString(),
        badges: [],
        raw: {}
      }
    }));

    return NextResponse.json(availableUsers);
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
