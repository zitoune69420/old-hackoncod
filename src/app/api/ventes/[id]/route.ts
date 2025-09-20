import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import db from "@/lib/database";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const venteId = parseInt(id);

    // Récupérer la vente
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
      WHERE v.id = ?
    `, [venteId]) as [any[], any];

    if (ventes.length === 0) {
      return NextResponse.json({ error: "Vente non trouvée" }, { status: 404 });
    }

    const vente = ventes[0];
    let compte = null;
    let cheat = null;

    // Récupérer les détails spécifiques
    if (vente.type === 'compte') {
      const [compteData] = await db.execute(`
        SELECT * FROM vente_compte 
        WHERE ventes_id = ?
      `, [venteId]) as [any[], any];
      
      if (compteData.length > 0) {
        compte = compteData[0];
      }
    } else if (vente.type === 'cheat') {
      const [cheatData] = await db.execute(`
        SELECT * FROM vente_cheat 
        WHERE ventes_id = ?
      `, [venteId]) as [any[], any];
      
      if (cheatData.length > 0) {
        cheat = cheatData[0];
      }
    }

    return NextResponse.json({
      ...vente,
      compte,
      cheat
    });
  } catch (error) {
    console.error("Erreur lors de la récupération de la vente:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const venteId = parseInt(id);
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

    // Mettre à jour la vente principale
    await db.execute(`
      UPDATE ventes 
      SET title = ?, price = ?, price_without_benefit = ?, selled_by = ?, 
          buy_by = ?, notes = ?, type = ?
      WHERE id = ?
    `, [title, price, price_without_benefit, selled_by, buy_by, notes, type, venteId]);

    // Supprimer les anciens détails
    await db.execute(`DELETE FROM vente_compte WHERE ventes_id = ?`, [venteId]);
    await db.execute(`DELETE FROM vente_cheat WHERE ventes_id = ?`, [venteId]);

    // Insérer les nouveaux détails selon le type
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

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la vente:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const venteId = parseInt(id);

    // Supprimer les détails d'abord
    await db.execute(`DELETE FROM vente_compte WHERE ventes_id = ?`, [venteId]);
    await db.execute(`DELETE FROM vente_cheat WHERE ventes_id = ?`, [venteId]);

    // Supprimer la vente principale
    await db.execute(`DELETE FROM ventes WHERE id = ?`, [venteId]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur lors de la suppression de la vente:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
