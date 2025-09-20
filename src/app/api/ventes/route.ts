import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import db from "@/lib/database";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole('1182229673405599744'),
      hasRole('1410028698136084571'),
      hasRole('1315002620036775957')
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    // Vérifier que la base de données est accessible
    if (!db) {
      console.error("Base de données non initialisée");
      return NextResponse.json({ error: "Erreur de configuration de la base de données" }, { status: 500 });
    }

    // Récupérer toutes les ventes avec les détails
    const [ventes] = await db.execute(`
      SELECT 
        v.id,
        v.title,
        v.price,
        v.price_without_benefit,
        v.selled_by,
        v.date,
        v.buy_by,
        v.notes,
        v.type
      FROM ventes v
      ORDER BY v.date DESC
    `) as [any[], any];

    // Pour chaque vente, récupérer les détails spécifiques
    const ventesWithDetails = await Promise.all(
      (ventes as any[]).map(async (vente) => {
        let compte = null;
        let cheat = null;

        if (vente.type === 'compte') {
          const [compteData] = await db.execute(`
            SELECT * FROM vente_compte 
            WHERE ventes_id = ?
          `, [vente.id]) as [any[], any];
          
          if (compteData.length > 0) {
            compte = compteData[0];
          }
        } else if (vente.type === 'cheat') {
          const [cheatData] = await db.execute(`
            SELECT * FROM vente_cheat 
            WHERE ventes_id = ?
          `, [vente.id]) as [any[], any];
          
          if (cheatData.length > 0) {
            cheat = cheatData[0];
          }
        }

        return {
          ...vente,
          compte,
          cheat
        };
      })
    );

    return NextResponse.json(ventesWithDetails);
  } catch (error) {
    console.error("Erreur lors de la récupération des ventes:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const [isAdmin, isVip, isPartner] = await Promise.all([
      hasRole('1182229673405599744'),
      hasRole('1410028698136084571'),
      hasRole('1315002620036775957')
    ]);

    if (!isAdmin && !isVip && !isPartner) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const body = await request.json();
    const {
      title,
      price,
      price_without_benefit,
      type,
      notes,
      selled_by,
      buy_by,
      // Détails compte
      email,
      login,
      old_mdp,
      new_mdp,
      secret,
      balance,
      level,
      country,
      region,
      origin,
      last_activity,
      register_date,
      two_fa,
      friends,
      total_games,
      total_skins,
      // Détails cheat
      cheat_key,
      link,
      help,
      review
    } = body;

    // Insérer la vente principale
    const [result] = await db.execute(`
      INSERT INTO ventes (title, price, price_without_benefit, selled_by, buy_by, notes, type)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [title, price, price_without_benefit, selled_by, buy_by, notes, type]) as [any, any];

    const venteId = result.insertId;

    // Insérer les détails spécifiques selon le type
    if (type === 'compte') {
      await db.execute(`
        INSERT INTO vente_compte (
          ventes_id, email, login, old_mdp, new_mdp, secret, last_activity,
          balance, register_date, level, country, origin, two_fa, friends,
          total_games, total_skins, region
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        venteId, email, login, old_mdp, new_mdp, secret, last_activity,
        balance, register_date, level, country, origin, two_fa ? 1 : 0,
        friends, total_games, total_skins, region
      ]);
    } else if (type === 'cheat') {
      await db.execute(`
        INSERT INTO vente_cheat (ventes_id, cheat_key, link, help, review)
        VALUES (?, ?, ?, ?, ?)
      `, [venteId, cheat_key, link, help, review ? 1 : 0]);
    }

    return NextResponse.json({ success: true, id: venteId });
  } catch (error) {
    console.error("Erreur lors de la création de la vente:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
