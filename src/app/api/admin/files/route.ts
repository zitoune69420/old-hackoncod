import { NextRequest, NextResponse } from 'next/server';
import { getAllFiles, deleteFile, getFileById } from '@/lib/database';
import { FileRecord } from '@/types/file';
import { writeFile, mkdir } from 'fs/promises';
import { join, extname, basename } from 'path';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

const ADMIN_ROLE_ID = '1182229673405599744';

// Types de fichiers autorisés
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/x-rar-compressed'
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.txt', '.doc', '.docx', '.zip', '.rar'];

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

// Fonction pour valider le type MIME réel du fichier
function validateFileType(buffer: Buffer, fileName: string): boolean {
  // Vérifier l'extension
  const ext = extname(fileName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return false;
  }

  // Vérifier la signature magique du fichier (premiers bytes)
  const fileSignature = buffer.slice(0, 4);
  
  // JPEG: FF D8 FF E0 ou FF D8 FF E1
  if (fileSignature[0] === 0xFF && fileSignature[1] === 0xD8 && fileSignature[2] === 0xFF) {
    return ext === '.jpg' || ext === '.jpeg';
  }
  
  // PNG: 89 50 4E 47
  if (fileSignature[0] === 0x89 && fileSignature[1] === 0x50 && fileSignature[2] === 0x4E && fileSignature[3] === 0x47) {
    return ext === '.png';
  }
  
  // GIF: 47 49 46 38
  if (fileSignature[0] === 0x47 && fileSignature[1] === 0x49 && fileSignature[2] === 0x46 && fileSignature[3] === 0x38) {
    return ext === '.gif';
  }
  
  // PDF: 25 50 44 46
  if (fileSignature[0] === 0x25 && fileSignature[1] === 0x50 && fileSignature[2] === 0x44 && fileSignature[3] === 0x46) {
    return ext === '.pdf';
  }
  
  // ZIP: 50 4B 03 04 ou 50 4B 05 06
  if (fileSignature[0] === 0x50 && fileSignature[1] === 0x4B) {
    return ext === '.zip';
  }
  
  // RAR: 52 61 72 21
  if (fileSignature[0] === 0x52 && fileSignature[1] === 0x61 && fileSignature[2] === 0x72 && fileSignature[3] === 0x21) {
    return ext === '.rar';
  }
  
  // Pour les fichiers texte et doc, on accepte si l'extension est bonne
  if (ext === '.txt' || ext === '.doc' || ext === '.docx') {
    return true;
  }
  
  return false;
}

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const files = await getAllFiles();
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json({ error: 'Failed to fetch files' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Vérifier la taille du fichier
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB` }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: 'File is empty' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitizer le nom du fichier
    const originalFileName = file.name || 'unnamed';
    const sanitizedFileName = basename(originalFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    
    if (!sanitizedFileName || sanitizedFileName.length === 0) {
      return NextResponse.json({ error: 'Invalid file name' }, { status: 400 });
    }

    // Valider le type de fichier
    if (!validateFileType(buffer, sanitizedFileName)) {
      return NextResponse.json({ error: 'File type not allowed' }, { status: 400 });
    }

    // Créer le dossier uploads s'il n'existe pas
    const uploadsDir = join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const fileName = `${timestamp}-${sanitizedFileName}`;
    const filePath = join(uploadsDir, fileName);

    // Vérifier que le chemin est bien dans le dossier uploads (protection path traversal)
    const resolvedPath = join(uploadsDir, fileName);
    if (!resolvedPath.startsWith(uploadsDir)) {
      return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
    }

    // Sauvegarder le fichier
    await writeFile(filePath, buffer);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.FILE_UPLOAD,
      discord_id: session.user.id,
      extra: { file_name: sanitizedFileName, file_size: file.size }
    }, request);

    return NextResponse.json({ message: 'File uploaded successfully' }, { status: 201 });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || !id.trim()) {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
    }

    // Sanitizer l'ID pour éviter path traversal
    const sanitizedId = basename(id).replace(/[^a-zA-Z0-9._-]/g, '');
    if (sanitizedId !== id) {
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    await deleteFile(sanitizedId);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.FILE_DELETE,
      discord_id: session.user.id,
      extra: { file_id: sanitizedId }
    }, request);

    return NextResponse.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 });
  }
}
