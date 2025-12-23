import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { requireAdmin } from "@/lib/auth-utils";
import { hasRole } from "@/lib/roles";
import { validateAndSanitizeEmail, sanitizeString } from "@/lib/validation";
import { getSupabaseClient } from "@/lib/supabase";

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
    
    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return NextResponse.json({ error: "Invalid vente ID (must be UUID)" }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // Récupérer la vente avec restrictions pour VIP/Partners
    let query = supabase
      .from('sale')
      .select('*')
      .eq('id', id);

    if (!isAdmin) {
      // Les VIP/Partners ne voient que les ventes où ils sont impliqués
      // Valider que userId est un UUID valide pour éviter les injections
      const userId = session.user.id;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (userId && uuidRegex.test(userId)) {
        query = query.or(`selled_by.eq.${userId},buy_by.eq.${userId}`);
      } else {
        return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
      }
    }

    const { data: ventes, error: venteError } = await query;

    if (venteError || !ventes || ventes.length === 0) {
      return NextResponse.json({ error: "Vente non trouvée" }, { status: 404 });
    }

    const vente = ventes[0];
    let compte = null;
    let cheat = null;

    // Récupérer les détails spécifiques
    if (vente.type === 'compte') {
      const { data: compteData, error: compteError } = await supabase
        .from('sale_account')
        .select('*')
        .eq('sale_id', id)
        .maybeSingle();
      
      if (!compteError && compteData) {
        compte = compteData;
      }
    } else if (vente.type === 'cheat') {
      const { data: cheatData, error: cheatError } = await supabase
        .from('sale_cheat')
        .select('*')
        .eq('sale_id', id)
        .maybeSingle();
      
      if (!cheatError && cheatData) {
        cheat = cheatData;
      }
    }

    return NextResponse.json({
      ...vente,
      price_without_benefit: vente.og_price, // Compatibilité avec l'ancien format
      compte,
      cheat
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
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

    // Seuls les admins peuvent modifier des ventes
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const { id } = await params;
    
    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return NextResponse.json({ error: "Invalid vente ID (must be UUID)" }, { status: 400 });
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
      date,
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

    const supabase = getSupabaseClient();

    // Mettre à jour la vente principale
    const { error: updateError } = await supabase
      .from('sale')
      .update({
        title: sanitizedTitle,
        price: priceNum,
        og_price: price_without_benefit !== null && price_without_benefit !== undefined ? priceWithoutBenefitNum : null,
        selled_by: selled_by || null,
        buy_by: buy_by || null,
        notes: sanitizedNotes,
        type: type,
        date: date || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (updateError) {
      return NextResponse.json(
        { error: "Erreur lors de la mise à jour de la vente" },
        { status: 500 }
      );
    }

    // Supprimer les anciens détails
    await supabase.from('sale_account').delete().eq('sale_id', id);
    await supabase.from('sale_cheat').delete().eq('sale_id', id);

    // Insérer les nouveaux détails selon le type
    if (type === 'compte') {
      const { error: accountError } = await supabase
        .from('sale_account')
        .insert({
          sale_id: id,
          email: email || null,
          login: sanitizedLogin,
          old_password: old_mdp || null,
          new_password: new_mdp || null,
          last_activity: last_activity || null,
          balance: balance || null,
          register: register_date || null,
          level: level || null,
          country: country || null,
          origin: origin || null,
          zla: two_fa || false,
          friends: friends || null,
          games: total_games || null,
          skins: total_skins || null,
          region: region || null
        });

      if (accountError) {
        return NextResponse.json(
          { error: "Erreur lors de la création des détails du compte" },
          { status: 500 }
        );
      }
    } else if (type === 'cheat') {
      const { error: cheatError } = await supabase
        .from('sale_cheat')
        .insert({
          sale_id: id,
          key: sanitizedCheatKey,
          link: link || null,
          notes: help || null
        });

      if (cheatError) {
        return NextResponse.json(
          { error: "Erreur lors de la création des détails du cheat" },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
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

    // Seuls les admins peuvent supprimer des ventes
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const { id } = await params;
    
    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return NextResponse.json({ error: "Invalid vente ID (must be UUID)" }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // Supprimer les détails d'abord (CASCADE devrait le faire automatiquement, mais on le fait manuellement pour être sûr)
    await supabase.from('sale_account').delete().eq('sale_id', id);
    await supabase.from('sale_cheat').delete().eq('sale_id', id);

    // Supprimer la vente principale
    const { error: deleteError } = await supabase
      .from('sale')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return NextResponse.json(
        { error: "Erreur lors de la suppression de la vente" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
