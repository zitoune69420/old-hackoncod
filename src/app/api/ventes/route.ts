import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { requireAdmin } from "@/lib/auth-utils";
import { validateAndSanitizeEmail, sanitizeString } from "@/lib/validation";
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
      if (process.env.NODE_ENV === 'development') {
        console.error('Database not configured');
      }
      return NextResponse.json({ error: "Erreur de configuration de la base de données" }, { status: 500 });
    }

    // Récupérer les ventes avec restrictions pour VIP/Partners
    let ventes: any[];
    if (isAdmin) {
      // Les admins voient toutes les ventes
      const [ventesResult] = await db.execute(`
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
      ventes = ventesResult;
    } else {
      // Les VIP/Partners ne voient que les ventes où ils sont impliqués
      const userId = session.user.id;
      const [ventesResult] = await db.execute(`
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
        WHERE v.selled_by = ? OR v.buy_by = ?
        ORDER BY v.date DESC
      `, [userId, userId]) as [any[], any];
      ventes = ventesResult;
    }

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
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch ventes:', error.message);
    }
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

    // Seuls les admins peuvent créer des ventes
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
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
      email: emailInput,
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
    
    // Variable mutable pour l'email validé
    let email = emailInput;

    // Validation des champs requis
    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    if (!type || (type !== 'compte' && type !== 'cheat')) {
      return NextResponse.json({ error: "Type must be 'compte' or 'cheat'" }, { status: 400 });
    }

    // Validation des prix
    const priceNum = typeof price === 'number' ? price : parseFloat(price);
    const priceWithoutBenefitNum = typeof price_without_benefit === 'number' ? price_without_benefit : parseFloat(price_without_benefit);
    
    if (isNaN(priceNum) || priceNum < 0) {
      return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    }

    if (price_without_benefit !== null && price_without_benefit !== undefined) {
      if (isNaN(priceWithoutBenefitNum) || priceWithoutBenefitNum < 0) {
        return NextResponse.json({ error: "Invalid price_without_benefit" }, { status: 400 });
      }
    }

    // Sanitization et validation des champs
    const sanitizedTitle = sanitizeString(title, 255);
    if (!sanitizedTitle || sanitizedTitle.length === 0) {
      return NextResponse.json({ error: "Title is required and cannot be empty" }, { status: 400 });
    }

    const sanitizedNotes = notes ? sanitizeString(notes, 1000) : null;
    
    // Validation de l'email si type compte
    if (type === 'compte' && email) {
      const emailValidation = validateAndSanitizeEmail(email);
      if (!emailValidation.valid) {
        return NextResponse.json({ error: emailValidation.error || "Invalid email format" }, { status: 400 });
      }
      email = emailValidation.email!;
    }
    
    // Sanitization des autres champs texte
    const sanitizedLogin = login ? sanitizeString(login, 255) : null;
    const sanitizedSecret = secret ? sanitizeString(secret, 500) : null;
    const sanitizedCheatKey = cheat_key ? sanitizeString(cheat_key, 255) : null;

    // Insérer la vente principale
    const [result] = await db.execute(`
      INSERT INTO ventes (title, price, price_without_benefit, selled_by, buy_by, notes, type)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [sanitizedTitle, price, price_without_benefit, selled_by, buy_by, sanitizedNotes, type]) as [any, any];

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
        venteId, email, sanitizedLogin, old_mdp, new_mdp, sanitizedSecret, last_activity,
        balance, register_date, level, country, origin, two_fa ? 1 : 0,
        friends, total_games, total_skins, region
      ]);
    } else if (type === 'cheat') {
      await db.execute(`
        INSERT INTO vente_cheat (ventes_id, cheat_key, link, help, review)
        VALUES (?, ?, ?, ?, ?)
      `, [venteId, sanitizedCheatKey, link, help, review ? 1 : 0]);
    }

    return NextResponse.json({ success: true, id: venteId });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to create vente:', error.message);
    }
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
