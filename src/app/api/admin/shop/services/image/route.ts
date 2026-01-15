import { NextRequest, NextResponse } from 'next/server';
import { requireAdminOrPartner } from '@/lib/auth-utils';
import { getSupabaseClient, SUPABASE_FILES_BUCKET } from '@/lib/supabase';
import { basename } from 'path';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB max pour les images
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

function validateImageType(buffer: Buffer, fileName: string): boolean {
  const ext = fileName.toLowerCase().split('.').pop();
  const allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  
  if (!ext || !allowedExts.includes(ext)) {
    return false;
  }

  // Vérifier les signatures magiques
  const signatures: { [key: string]: number[][] } = {
    jpg: [[0xFF, 0xD8, 0xFF]],
    jpeg: [[0xFF, 0xD8, 0xFF]],
    png: [[0x89, 0x50, 0x4E, 0x47]],
    webp: [[0x52, 0x49, 0x46, 0x46]],
    gif: [[0x47, 0x49, 0x46, 0x38]],
  };

  const signature = signatures[ext];
  if (!signature) return false;

  return signature.some(sig => {
    return sig.every((byte, index) => buffer[index] === byte);
  });
}

export async function POST(request: NextRequest) {
  try {
    const authError = await requireAdminOrPartner(request);
    if (authError) return authError;

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Vérifier la taille du fichier
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ 
        error: `La taille du fichier dépasse la limite autorisée de ${MAX_FILE_SIZE / 1024 / 1024}MB` 
      }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: 'Le fichier est vide' }, { status: 400 });
    }

    // Vérifier le type MIME
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json({ error: 'Type de fichier non autorisé. Formats acceptés: JPEG, PNG, WebP, GIF' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitizer le nom du fichier
    const originalFileName = file.name || 'unnamed';
    const sanitizedFileName = basename(originalFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    
    if (!sanitizedFileName || sanitizedFileName.length === 0) {
      return NextResponse.json({ error: 'Nom de fichier invalide' }, { status: 400 });
    }

    // Valider le type de fichier (extension + signature magique)
    if (!validateImageType(buffer, sanitizedFileName)) {
      return NextResponse.json({ error: 'Type de fichier non autorisé' }, { status: 400 });
    }

    // Générer un nom de fichier unique dans le dossier shop-services
    const timestamp = Date.now();
    const fileName = `shop-services/${timestamp}-${sanitizedFileName}`;

    // Upload dans Supabase Storage
    const supabase = getSupabaseClient();
    const { error: uploadError, data: uploadData } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .upload(fileName, buffer, {
        contentType: file.type || 'image/jpeg',
        upsert: false,
      });
    
    if (uploadError) {
      console.error('Upload error:', uploadError);
      return NextResponse.json({ error: 'Échec de l\'upload du fichier' }, { status: 500 });
    }

    if (!uploadData) {
      return NextResponse.json({ error: 'Échec de l\'upload' }, { status: 500 });
    }

    // Retourner le chemin du fichier
    return NextResponse.json({ 
      success: true, 
      imagePath: uploadData.path 
    }, { status: 201 });
  } catch (error) {
    console.error('Error uploading image:', error);
    return NextResponse.json({ error: 'Échec de l\'upload de l\'image' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authError = await requireAdminOrPartner(request);
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const imagePath = searchParams.get('path');

    if (!imagePath || !imagePath.trim()) {
      return NextResponse.json({ error: 'Chemin de l\'image requis' }, { status: 400 });
    }

    // Vérifier que le chemin est dans le dossier shop-services
    if (!imagePath.startsWith('shop-services/')) {
      return NextResponse.json({ error: 'Chemin d\'image invalide' }, { status: 400 });
    }

    // Supprimer le fichier du bucket
    const supabase = getSupabaseClient();
    const { error: deleteError } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .remove([imagePath]);

    if (deleteError) {
      console.error('Delete error:', deleteError);
      return NextResponse.json({ error: 'Échec de la suppression du fichier' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Image supprimée avec succès' });
  } catch (error) {
    console.error('Error deleting image:', error);
    return NextResponse.json({ error: 'Échec de la suppression de l\'image' }, { status: 500 });
  }
}

