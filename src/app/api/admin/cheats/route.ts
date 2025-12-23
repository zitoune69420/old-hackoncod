import { NextRequest, NextResponse } from 'next/server';
import { getAllCheats, addCheat, updateCheat, deleteCheat } from '@/lib/database';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';
import { basename, extname } from 'path';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const cheats = await getAllCheats();
    return NextResponse.json({ cheats });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to fetch cheats' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    
    // Extraire les valeurs du FormData en gérant correctement les types
    const nameValue = formData.get('name');
    const modeValue = formData.get('mode');
    const extensionValue = formData.get('extension');
    const platformValue = formData.get('platform');
    const game_idValue = formData.get('game_id');
    const call_of_dutyValue = formData.get('call_of_duty');
    const clientValue = formData.get('client');
    const statutValue = formData.get('statut');
    
    // Convertir en string et trim - FormData.get() peut retourner null, File, ou string
    const name = nameValue && typeof nameValue === 'string' ? nameValue.trim() : (nameValue ? String(nameValue).trim() : '');
    const mode = modeValue && typeof modeValue === 'string' ? modeValue.trim() : (modeValue ? String(modeValue).trim() : '');
    const extension = extensionValue && typeof extensionValue === 'string' ? extensionValue.trim() : (extensionValue ? String(extensionValue).trim() : '');
    const platform = platformValue && typeof platformValue === 'string' ? platformValue.trim() : (platformValue ? String(platformValue).trim() : 'PC');
    const game_id = game_idValue && typeof game_idValue === 'string' ? game_idValue.trim() : (game_idValue ? String(game_idValue).trim() : '');
    const call_of_duty = call_of_dutyValue && typeof call_of_dutyValue === 'string' ? call_of_dutyValue.trim() : (call_of_dutyValue ? String(call_of_dutyValue).trim() : '');
    const client = clientValue && typeof clientValue === 'string' ? clientValue.trim() : (clientValue ? String(clientValue).trim() : null);
    const statut = statutValue && typeof statutValue === 'string' ? statutValue.trim() : (statutValue ? String(statutValue).trim() : 'Undetected');
    const crack = formData.get('crack') === 'true';
    const vip = formData.get('vip') === 'true';
    const semi_vip = formData.get('semi_vip') === 'true';

    // Vérifier les champs requis (non vides après trim)
    if (!name || name.length === 0) {
      return NextResponse.json(
        { 
          error: 'Missing required field: name',
          debug: { nameValue, nameType: typeof nameValue, name }
        },
        { status: 400 }
      );
    }
    if (!mode || mode.length === 0) {
      return NextResponse.json(
        { 
          error: 'Missing required field: mode',
          debug: { modeValue, modeType: typeof modeValue, mode }
        },
        { status: 400 }
      );
    }
    if (!extension || extension.length === 0) {
      return NextResponse.json(
        { 
          error: 'Missing required field: extension',
          debug: { extensionValue, extensionType: typeof extensionValue, extension }
        },
        { status: 400 }
      );
    }

    // Si game_id n'est pas fourni mais call_of_duty l'est, convertir le titre en game_id
    let finalGameId: string | null = (game_id && game_id.length > 0) ? game_id : null;
    if (!finalGameId && call_of_duty && call_of_duty.length > 0) {
      const supabase = getSupabaseClient();
      const { data: gameData, error: gameError } = await supabase
        .from('game')
        .select('id')
        .ilike('title', call_of_duty)
        .maybeSingle();
      
      if (gameError || !gameData) {
        return NextResponse.json(
          { error: `Game "${call_of_duty}" not found. Please create the game first.` },
          { status: 400 }
        );
      }
      
      finalGameId = gameData.id;
    }

    if (!finalGameId || finalGameId.trim().length === 0) {
      return NextResponse.json(
        { error: 'Game ID or game title is required' },
        { status: 400 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Vérifier la taille du fichier (50 MB max)
    const MAX_FILE_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: 'File is empty' }, { status: 400 });
    }

    // Upload du fichier dans Supabase Storage
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitizer le nom du fichier
    const originalFileName = file.name || 'unnamed';
    const sanitizedFileName = basename(originalFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    
    if (!sanitizedFileName || sanitizedFileName.length === 0) {
      return NextResponse.json({ error: 'Invalid file name' }, { status: 400 });
    }

    // Générer un nom de fichier unique (à la racine du bucket)
    const timestamp = Date.now();
    const fileName = `${timestamp}-${sanitizedFileName}`;
    
    const supabase = getSupabaseClient();
    const { error: uploadError, data: uploadData } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .upload(fileName, buffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });
    
    if (uploadError) {
      if (process.env.NODE_ENV === 'development') {
      }
      return NextResponse.json(
        { error: 'Failed to upload file to storage' },
        { status: 500 }
      );
    }

    if (!uploadData) {
      return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500 }
      );
    }

    // Utiliser le chemin du fichier uploadé comme lien
    const fileLink = uploadData.path;

    await addCheat({
      name,
      game_id: finalGameId,
      mode,
      extension,
      platform,
      crack: crack || false,
      client: client || null,
      vip: vip || false,
      semi_vip: semi_vip || false,
      link: fileLink,
      statut: statut || 'Undetected'
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_ADD,
      discord_id: session.user.id,
      extra: { cheat_name: name, game_id: finalGameId, file_name: sanitizedFileName }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat added successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to add cheat' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { id, name, mode, extension, platform, game_id, call_of_duty, crack, client, vip, semi_vip, link, statut } = body;

    // Extraire et valider les champs requis
    const nameStr = name ? String(name).trim() : '';
    const modeStr = mode ? String(mode).trim() : '';
    const extensionStr = extension ? String(extension).trim() : '';
    const platformStr = platform ? String(platform).trim() : 'PC';
    const idStr = id ? String(id).trim() : '';

    if (!idStr || idStr.length === 0) {
      return NextResponse.json(
        { error: 'Missing required field: id' },
        { status: 400 }
      );
    }
    if (!nameStr || nameStr.length === 0) {
      return NextResponse.json(
        { error: 'Missing required field: name' },
        { status: 400 }
      );
    }
    if (!modeStr || modeStr.length === 0) {
      return NextResponse.json(
        { error: 'Missing required field: mode' },
        { status: 400 }
      );
    }
    if (!extensionStr || extensionStr.length === 0) {
      return NextResponse.json(
        { error: 'Missing required field: extension' },
        { status: 400 }
      );
    }

    // Si game_id n'est pas fourni mais call_of_duty l'est, convertir le titre en game_id
    let finalGameId: string | null = (game_id && game_id.length > 0) ? game_id : null;
    if (!finalGameId && call_of_duty && call_of_duty.length > 0) {
      const supabase = getSupabaseClient();
      const { data: gameData, error: gameError } = await supabase
        .from('game')
        .select('id')
        .ilike('title', call_of_duty)
        .maybeSingle();
      
      if (gameError || !gameData) {
        return NextResponse.json(
          { error: `Game "${call_of_duty}" not found. Please create the game first.` },
          { status: 400 }
        );
      }
      
      finalGameId = gameData.id;
    }

    if (!finalGameId || finalGameId.trim().length === 0) {
      return NextResponse.json(
        { error: 'Game ID or game title is required' },
        { status: 400 }
      );
    }

    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(idStr)) {
      return NextResponse.json(
        { error: 'Invalid cheat ID format (must be UUID)' },
        { status: 400 }
      );
    }

    await updateCheat(idStr, {
      name: nameStr,
      game_id: finalGameId,
      mode: modeStr,
      extension: extensionStr,
      platform: platformStr,
      crack: crack || false,
      client: client || null,
      vip: vip || false,
      semi_vip: semi_vip || false,
      link: link || null,
      statut: statut || 'Undetected'
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_EDIT,
      discord_id: session.user.id,
      extra: { cheat_id: idStr, cheat_name: nameStr, game_id: finalGameId }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat updated successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to update cheat' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Missing cheat ID' },
        { status: 400 }
      );
    }

    // Validation UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        { error: 'Invalid cheat ID format (must be UUID)' },
        { status: 400 }
      );
    }

    // Récupérer le cheat avant de le supprimer pour obtenir le lien du fichier
    const supabase = getSupabaseClient();
    const { data: cheatData, error: fetchError } = await supabase
      .from('cheat')
      .select('link, name')
      .eq('id', id)
      .single();

    if (cheatData && cheatData.link) {
      // Vérifier si c'est un fichier uploadé (commence par un timestamp ou ne contient pas http/https)
      // Les fichiers uploadés ont un format comme "1234567890-filename.ext"
      const isUploadedFile = !cheatData.link.startsWith('http://') && !cheatData.link.startsWith('https://');
      
      if (isUploadedFile) {
        const { error: deleteFileError } = await supabase.storage
          .from(SUPABASE_FILES_BUCKET)
          .remove([cheatData.link]);

        if (deleteFileError && process.env.NODE_ENV === 'development') {
        }
        // On continue quand même la suppression du cheat en base
      }
    }

    // Supprimer le cheat de la base de données
    await deleteCheat(id);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_DELETE,
      discord_id: session.user.id,
      extra: { cheat_id: id, cheat_name: cheatData?.name || 'unknown' }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat deleted successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    }
    return NextResponse.json(
      { error: 'Failed to delete cheat' },
      { status: 500 }
    );
  }
}
