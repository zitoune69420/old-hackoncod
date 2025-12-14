import { NextRequest, NextResponse } from 'next/server';
import { getAllCheats, addCheat, updateCheat, deleteCheat } from '@/lib/database';
import db from '@/lib/database';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';
import { basename, extname } from 'path';

export async function GET(request: NextRequest) {
  try {
    console.log('📖 [API Admin Cheats] GET - Récupération de tous les cheats');
    
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const cheats = await getAllCheats();
    return NextResponse.json({ cheats });
  } catch (error) {
    console.error("Error");
    return NextResponse.json(
      { error: 'Failed to fetch cheats' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('📝 [API Admin Cheats] POST - Ajout d\'un cheat');
    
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
    const name = formData.get('name') as string;
    const mode = formData.get('mode') as string;
    const extension = formData.get('extension') as string;
    const platform = formData.get('platform') as string || 'PC';
    const call_of_duty = formData.get('call_of_duty') as string;
    const crack = formData.get('crack') === 'true';
    const client = formData.get('client') === 'true';
    const vip = formData.get('vip') === 'true';
    const statut = formData.get('statut') as string || 'Working';

    if (!name || !mode || !extension || !call_of_duty) {
      return NextResponse.json(
        { error: 'Missing required fields' },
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

    console.log('📤 [API Admin Cheats] Upload du fichier vers Supabase Storage');
    console.log('📦 [API Admin Cheats] Bucket:', SUPABASE_FILES_BUCKET);
    
    const supabase = getSupabaseClient();
    const { error: uploadError, data: uploadData } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .upload(fileName, buffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });
    
    if (uploadError) {
      console.error('❌ [API Admin Cheats] Erreur upload:', uploadError);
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

    console.log('✅ [API Admin Cheats] Fichier uploadé avec succès:', uploadData.path);

    // Utiliser le chemin du fichier uploadé comme lien
    const fileLink = uploadData.path;

    await addCheat({
      name,
      mode,
      extension,
      platform,
      call_of_duty,
      crack: crack || false,
      client: client || false,
      vip: vip || false,
      link: fileLink,
      statut: statut || 'Working'
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_ADD,
      discord_id: session.user.id,
      extra: { cheat_name: name, game: call_of_duty, file_name: sanitizedFileName }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat added successfully' });
  } catch (error) {
    console.error('💥 [API Admin Cheats] Erreur:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Failed to add cheat' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log('✏️ [API Admin Cheats] PUT - Mise à jour d\'un cheat');
    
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
    const { id, name, mode, extension, platform, call_of_duty, crack, client, vip, link, statut } = body;

    if (!id || !name || !mode || !extension || !platform || !call_of_duty || !link) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const cheatId = parseInt(String(id), 10);
    if (isNaN(cheatId) || cheatId <= 0) {
      return NextResponse.json(
        { error: 'Invalid cheat ID' },
        { status: 400 }
      );
    }

    // Validation de l'URL
    try {
      new URL(link);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format for link' },
        { status: 400 }
      );
    }

    await updateCheat(cheatId, {
      name,
      mode,
      extension,
      platform,
      call_of_duty,
      crack: crack || false,
      client: client || false,
      vip: vip || false,
      link,
      statut: statut || 'Working'
    });

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_EDIT,
      discord_id: session.user.id,
      extra: { cheat_id: id, cheat_name: name, game: call_of_duty }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat updated successfully' });
  } catch (error) {
    console.error("Error");
    return NextResponse.json(
      { error: 'Failed to update cheat' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log('🗑️ [API Admin Cheats] DELETE - Suppression d\'un cheat');
    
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

    const cheatId = parseInt(id, 10);
    if (isNaN(cheatId) || cheatId <= 0) {
      return NextResponse.json(
        { error: 'Invalid cheat ID' },
        { status: 400 }
      );
    }

    // Récupérer le cheat avant de le supprimer pour obtenir le lien du fichier
    const [cheats] = await db.execute(
      'SELECT link, name FROM cheats WHERE id = ?',
      [cheatId]
    ) as [any[], any];

    const cheatData = Array.isArray(cheats) && cheats.length > 0 ? cheats[0] : null;

    if (cheatData && cheatData.link) {
      // Vérifier si c'est un fichier uploadé (commence par un timestamp ou ne contient pas http/https)
      // Les fichiers uploadés ont un format comme "1234567890-filename.ext"
      const isUploadedFile = !cheatData.link.startsWith('http://') && !cheatData.link.startsWith('https://');
      
      if (isUploadedFile) {
        console.log('🗑️ [API Admin Cheats] Suppression du fichier associé:', cheatData.link);
        const supabase = getSupabaseClient();
        const { error: deleteFileError } = await supabase.storage
          .from(SUPABASE_FILES_BUCKET)
          .remove([cheatData.link]);

        if (deleteFileError) {
          console.error('⚠️ [API Admin Cheats] Erreur lors de la suppression du fichier:', deleteFileError.message || 'Unknown error');
          // On continue quand même la suppression du cheat en base
        } else {
          console.log('✅ [API Admin Cheats] Fichier supprimé avec succès:', cheatData.link);
        }
      } else {
        console.log('ℹ️ [API Admin Cheats] Le lien est une URL externe, pas de suppression de fichier');
      }
    }

    // Supprimer le cheat de la base de données
    await deleteCheat(cheatId);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.CHEAT_DELETE,
      discord_id: session.user.id,
      extra: { cheat_id: id, cheat_name: cheatData?.name || 'unknown' }
    }, request);

    return NextResponse.json({ success: true, message: 'Cheat deleted successfully' });
  } catch (error) {
    console.error('💥 [API Admin Cheats] Erreur:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Failed to delete cheat' },
      { status: 500 }
    );
  }
}
