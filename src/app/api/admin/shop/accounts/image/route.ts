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

    // Vérifier le type MIME
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json({ 
        error: 'Type de fichier non autorisé. Types acceptés: JPEG, PNG, WebP, GIF' 
      }, { status: 400 });
    }

    // Lire le fichier en buffer pour valider la signature
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Valider le type de fichier par signature
    if (!validateImageType(buffer, file.name)) {
      return NextResponse.json({ 
        error: 'Le fichier ne correspond pas à un type d\'image valide' 
      }, { status: 400 });
    }

    // Sanitizer le nom de fichier
    const sanitizedFileName = basename(file.name)
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .toLowerCase();

    // Générer un nom de fichier unique dans le dossier shop-accounts
    const timestamp = Date.now();
    const fileName = `shop-accounts/${timestamp}-${sanitizedFileName}`;

    // Upload vers Supabase Storage
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error('Error uploading image:', error);
      return NextResponse.json({ 
        error: 'Erreur lors de l\'upload de l\'image' 
      }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      imagePath: data.path 
    });
  } catch (error: any) {
    console.error('Error in image upload:', error);
    return NextResponse.json({ 
      error: error.message || 'Erreur lors de l\'upload de l\'image' 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authError = await requireAdminOrPartner(request);
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const imagePath = searchParams.get('path');

    if (!imagePath) {
      return NextResponse.json({ error: 'Chemin de l\'image requis' }, { status: 400 });
    }

    // Vérifier que le chemin est dans le dossier shop-accounts
    if (!imagePath.startsWith('shop-accounts/')) {
      return NextResponse.json({ error: 'Chemin d\'image invalide' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { error } = await supabase.storage
      .from(SUPABASE_FILES_BUCKET)
      .remove([imagePath]);

    if (error) {
      console.error('Error deleting image:', error);
      return NextResponse.json({ 
        error: 'Erreur lors de la suppression de l\'image' 
      }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in image deletion:', error);
    return NextResponse.json({ 
      error: error.message || 'Erreur lors de la suppression de l\'image' 
    }, { status: 500 });
  }
}

